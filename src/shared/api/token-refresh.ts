import axios from 'axios';

import { API_BASE_URL } from '@/shared/config';

import { isApiError, toApiError } from './api-error';
import type { ApiSuccessResponse } from './api-response';
import { clearSession, getRefreshToken, setSession, useAuthSession } from './auth-session';

type AuthRefreshResponse = {
  accessToken: string;
  refreshToken: string;
  accessTokenExpiresIn: number;
  refreshTokenExpiresIn: number;
  user: { role: 'USER' };
};

const REFRESH_LOCK_NAME = 'tomo-token-refresh';

// 이 코드가 오면 RT를 다시 써도 소용없으므로 세션을 끝낸다.
const SESSION_ENDING_CODES = new Set(['INVALID_REFRESH_TOKEN', 'TOKEN_REFRESH_FORBIDDEN']);

let refreshInFlight: Promise<string> | null = null;

/**
 * 새 AT를 받아 온다. 이미 재발급 중이면 새로 보내지 않고 진행 중인 요청을 같이 기다린다.
 * 서버는 교체된 RT를 10초 넘어 다시 쓰면 세션을 폐기하므로 재발급은 한 번에 하나만 보내야 한다.
 */
export function refreshAccessToken(): Promise<string> {
  refreshInFlight ??= withRefreshLock(requestNewTokens).finally(() => {
    refreshInFlight = null;
  });
  return refreshInFlight;
}

// 탭 사이에서도 재발급을 한 줄로 세운다. 미지원 브라우저는 탭 안 single-flight만 적용된다.
function withRefreshLock<T>(task: () => Promise<T>): Promise<T> {
  if (!('locks' in navigator)) return task();
  // 콜백이 Promise를 돌려주면 request도 그 결과로 풀리지만, DOM 타입은 이를 반영하지 못한다.
  return navigator.locks.request(REFRESH_LOCK_NAME, task) as Promise<T>;
}

async function requestNewTokens(): Promise<string> {
  // 락을 얻은 뒤에 읽어야 다른 탭이 방금 교체한 RT를 쓴다.
  const refreshToken = getRefreshToken();
  if (!refreshToken) {
    clearSession();
    throw new Error('저장된 Refresh Token이 없습니다.');
  }

  try {
    const response = await axios.post<ApiSuccessResponse<AuthRefreshResponse>>(
      `${API_BASE_URL}/api/v1/auth/refresh`,
      undefined,
      { headers: { Authorization: `Bearer ${refreshToken}` } },
    );
    const tokens = response.data.data;
    if (!tokens) throw new Error('재발급 응답에 토큰이 없습니다.');
    setSession({ accessToken: tokens.accessToken, refreshToken: tokens.refreshToken });
    return tokens.accessToken;
  } catch (error) {
    const apiError = toApiError(error);
    if (apiError && SESSION_ENDING_CODES.has(apiError.code)) clearSession();
    throw apiError ?? error;
  }
}

/**
 * 앱을 열 때 RT가 있으면 재발급해서 로그인 상태를 되살린다.
 * RT가 만료·폐기된 경우는 비로그인으로 끝낸다. 네트워크·서버 오류는 RT를 남겨 두고
 * 비로그인으로 시작한 뒤 오류를 그대로 던진다. 다음 진입 때 다시 시도한다.
 */
export async function restoreSession() {
  if (!getRefreshToken()) {
    useAuthSession.setState({ status: 'guest' });
    return;
  }
  try {
    await refreshAccessToken();
  } catch (error) {
    if (useAuthSession.getState().status === 'restoring') {
      useAuthSession.setState({ status: 'guest' });
    }
    if (isApiError(error) && SESSION_ENDING_CODES.has(error.code)) return;
    throw error;
  }
}
