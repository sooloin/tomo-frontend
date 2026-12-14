import { create } from 'zustand';

const REFRESH_TOKEN_KEY = 'tomo.refreshToken';

// AT는 메모리(Zustand)에만, RT는 새로고침·재방문 뒤에도 남도록 localStorage에 둔다.
export function getRefreshToken() {
  return localStorage.getItem(REFRESH_TOKEN_KEY);
}

// restoring: 앱을 열 때 RT로 로그인 상태를 되살리는 중. 가드는 이 동안 판단을 미룬다.
export type AuthStatus = 'restoring' | 'authenticated' | 'guest';

type AuthSessionState = {
  accessToken: string | null;
  status: AuthStatus;
};

export const useAuthSession = create<AuthSessionState>()(() => ({
  accessToken: null,
  status: getRefreshToken() ? 'restoring' : 'guest',
}));

export type SessionTokens = {
  accessToken: string;
  refreshToken: string;
};

export function setSession({ accessToken, refreshToken }: SessionTokens) {
  localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
  useAuthSession.setState({ accessToken, status: 'authenticated' });
}

export function clearSession() {
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  useAuthSession.setState({ accessToken: null, status: 'guest' });
}

// 다른 탭에서 로그아웃하거나 RT가 폐기되면 이 탭도 같이 비로그인 상태로 맞춘다.
export function syncSessionAcrossTabs() {
  const handleStorage = (event: StorageEvent) => {
    if (event.key !== REFRESH_TOKEN_KEY && event.key !== null) return;
    if (getRefreshToken() === null) {
      useAuthSession.setState({ accessToken: null, status: 'guest' });
    }
  };
  window.addEventListener('storage', handleStorage);
  return () => window.removeEventListener('storage', handleStorage);
}
