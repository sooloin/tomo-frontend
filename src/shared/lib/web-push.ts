import { FIREBASE_WEB_CONFIG } from '../config/env';

// 푸시를 받아 브라우저 알림을 띄우는 서비스 워커. public/push-sw.js와 이름을 맞춘다.
const SERVICE_WORKER_URL = '/push-sw.js';
const SERVICE_WORKER_READY_MS = 10_000;
// 앱을 보고 있을 때 서비스 워커가 브라우저 알림 대신 화면으로 보내는 메시지 종류. push-sw.js와 맞춘다.
const FOREGROUND_PUSH_MESSAGE = 'tomo-push';
// 푸시 해제를 시작하고 아직 끝내지 못했다는 표시. 해제가 끝나면 지운다.
const CLEANUP_PENDING_KEY = 'tomo.pushCleanupPending';

export type WebPushAvailability = 'unsupported' | NotificationPermission;

/** 알림 권한을 허용하지 않아 구독하지 못했다. permission은 'denied' 또는 'default'(창을 닫음)다. */
export class WebPushPermissionError extends Error {
  constructor(readonly permission: NotificationPermission) {
    super(`알림 권한: ${permission}`);
    this.name = 'WebPushPermissionError';
  }
}

function hasFirebaseConfig() {
  return Object.values(FIREBASE_WEB_CONFIG).every(Boolean);
}

// firebase는 푸시를 켜고 끌 때만 쓰므로 다른 화면의 번들에 넣지 않고 그때 불러온다.
async function loadMessaging() {
  const [{ getApps, initializeApp }, messaging, installations] = await Promise.all([
    import('firebase/app'),
    import('firebase/messaging'),
    import('firebase/installations'),
  ]);
  const { apiKey, projectId, messagingSenderId, appId } = FIREBASE_WEB_CONFIG;
  const app = getApps()[0] ?? initializeApp({ apiKey, projectId, messagingSenderId, appId });
  return {
    messaging,
    instance: messaging.getMessaging(app),
    deleteFid: () => installations.deleteInstallations(installations.getInstallations(app)),
  };
}

/** 이 브라우저에서 푸시를 받을 수 있는지와 현재 알림 권한. 설정값이 없거나 지원하지 않으면 'unsupported'다. */
export async function getWebPushAvailability(): Promise<WebPushAvailability> {
  if (!hasFirebaseConfig() || !('Notification' in window) || !('serviceWorker' in navigator)) {
    return 'unsupported';
  }
  const { isSupported } = await import('firebase/messaging');
  if (!(await isSupported())) return 'unsupported';
  return Notification.permission;
}

/**
 * 알림 권한을 받고 FCM에 Firebase 설치 ID(FID) 방식으로 등록한 뒤, 서버에 보낼 FID를 돌려준다.
 * 서버는 FCM 토큰이 아니라 22자 FID로 보낸다(명세 push-registration, FCM register·onRegistered).
 * 브라우저는 사용자가 누른 동작 안에서만 권한 창을 띄우므로 클릭 처리에서 바로 부른다.
 */
export async function subscribeWebPush() {
  const permission = await Notification.requestPermission();
  if (permission !== 'granted') throw new WebPushPermissionError(permission);
  // 지난 해제가 끝나기 전에 화면을 떠났으면 FCM 등록만 지워졌을 수 있다. 남은 것을 지우고 새 FID로 등록한다.
  // 표시가 없을 때도 지우면 다른 창에서 방금 켠 등록까지 지워진다.
  if (localStorage.getItem(CLEANUP_PENDING_KEY)) {
    await unsubscribeWebPush().catch(() => {
      // 지우지 못했어도 등록은 시도한다.
    });
  }

  const registration = await navigator.serviceWorker.register(SERVICE_WORKER_URL);
  await waitForServiceWorker();
  const { messaging, instance } = await loadMessaging();
  // FID는 register의 결과가 아니라 onRegistered로 온다. register는 onRegistered를 부른 뒤에 끝난다.
  let fid: string | undefined;
  const stop = messaging.onRegistered(instance, (id) => {
    fid = id;
  });
  try {
    await messaging.register(instance, {
      vapidKey: FIREBASE_WEB_CONFIG.vapidKey,
      serviceWorkerRegistration: registration,
    });
  } finally {
    stop();
  }
  if (!fid) throw new Error('FCM 등록은 끝났지만 FID를 받지 못했습니다.');
  return fid;
}

// 서비스 워커 설치가 실패하면 ready가 끝나지 않아 저장 중 상태로 멈추므로 시간을 제한한다.
function waitForServiceWorker() {
  return new Promise<void>((resolve, reject) => {
    const timer = setTimeout(
      () => reject(new Error('서비스 워커가 준비되지 않았습니다.')),
      SERVICE_WORKER_READY_MS,
    );
    void navigator.serviceWorker.ready.then(() => {
      clearTimeout(timer);
      resolve();
    });
  });
}

/**
 * 이 브라우저의 FCM 등록과 푸시 구독을 풀고 Firebase 설치 ID(FID)를 지운다. 다시 켜면 새 FID를 받는다.
 * 푸시를 켠 적이 없거나 이미 풀었으면 Firebase를 불러오지 않고 끝낸다.
 */
export async function unsubscribeWebPush() {
  if (!('serviceWorker' in navigator)) return;
  const registration = await navigator.serviceWorker.getRegistration(SERVICE_WORKER_URL);
  if (!registration) return;
  localStorage.setItem(CLEANUP_PENDING_KEY, 'true');
  const { messaging, instance, deleteFid } = await loadMessaging();
  try {
    await messaging.unregister(instance);
  } finally {
    // FCM 등록 해제가 실패해도 FID는 남기지 않는다.
    await deleteFid();
    // FCM 등록을 지워도 브라우저 구독이 남으면 같은 기기로 다시 올 수 있어 함께 푼다.
    const subscription = await registration.pushManager.getSubscription();
    await subscription?.unsubscribe();
    // 서비스 워커가 남아 있으면 다음 로그아웃 때 켠 적이 있다고 보고 FID를 새로 만들었다 지우게 된다.
    // FID 삭제가 실패하면 여기까지 오지 않으므로, 다음 해제 때 다시 지운다.
    await registration.unregister();
    localStorage.removeItem(CLEANUP_PENDING_KEY);
  }
}

/** 앱을 보고 있을 때 푸시가 오면 listener를 부른다. 그만 들을 때 부를 함수를 돌려준다. */
export function onForegroundPush(listener: () => void) {
  if (!('serviceWorker' in navigator)) return () => {};
  const handleMessage = (event: MessageEvent) => {
    if ((event.data as { type?: unknown } | null)?.type !== FOREGROUND_PUSH_MESSAGE) return;
    // 서비스 워커에 받았다고 알려야 브라우저 알림을 따로 띄우지 않는다.
    event.ports[0]?.postMessage('ack');
    listener();
  };
  navigator.serviceWorker.addEventListener('message', handleMessage);
  return () => navigator.serviceWorker.removeEventListener('message', handleMessage);
}
