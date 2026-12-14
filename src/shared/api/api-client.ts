import axios, { type AxiosError, type InternalAxiosRequestConfig } from 'axios';

import { API_BASE_URL } from '@/shared/config';

import { toApiError } from './api-error';
import { isApiSuccessResponse } from './api-response';
import { useAuthSession } from './auth-session';
import { refreshAccessToken } from './token-refresh';

type RetriableRequestConfig = InternalAxiosRequestConfig & {
  // 이 요청에 실어 보낸 AT. 401이 왔을 때 그사이 이미 재발급됐는지 비교한다.
  sentAccessToken?: string | null;
  retried?: boolean;
};

/**
 * 모든 화면이 쓰는 axios 인스턴스.
 * 응답의 공통 형식 `{ success, data, meta }`에서 `data`만 꺼내 `response.data`로 돌려준다.
 * 실패는 서버 오류 형식이면 `ApiError`로 바꿔 던진다.
 */
export const apiClient = axios.create({
  baseURL: `${API_BASE_URL}/api/v1`,
});

apiClient.interceptors.request.use((config: RetriableRequestConfig) => {
  const { accessToken } = useAuthSession.getState();
  // 가입 토큰처럼 호출하는 쪽이 직접 넣은 Authorization은 건드리지 않는다.
  if (accessToken && !config.headers.has('Authorization')) {
    config.headers.set('Authorization', `Bearer ${accessToken}`);
    config.sentAccessToken = accessToken;
  }
  return config;
});

apiClient.interceptors.response.use(
  (response) => {
    if (isApiSuccessResponse(response.data)) response.data = response.data.data;
    return response;
  },
  async (error: AxiosError) => {
    const apiError = toApiError(error);
    const config = error.config as RetriableRequestConfig | undefined;

    const canRetryWithNewToken =
      apiError?.code === 'INVALID_ACCESS_TOKEN' &&
      config !== undefined &&
      !config.retried &&
      config.sentAccessToken != null;
    if (!canRetryWithNewToken) throw apiError ?? error;

    config.retried = true;
    const { accessToken } = useAuthSession.getState();
    // 늦게 도착한 401: 다른 요청이 이미 재발급했으면 새 AT로 다시 보내기만 한다.
    const nextAccessToken =
      accessToken && accessToken !== config.sentAccessToken
        ? accessToken
        : await refreshAccessToken();

    config.headers.set('Authorization', `Bearer ${nextAccessToken}`);
    return apiClient(config);
  },
);
