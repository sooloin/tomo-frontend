import { useMutation, useQueryClient } from '@tanstack/react-query';

import { myProfileQueryKey } from '@/entities/user';
import { apiClient, clearSession, isApiError } from '@/shared/api';

import type { UpdateProfileRequest, WithdrawRequest } from '../model/account';

// 사진을 올리는 요청은 기본 15초로는 모자랄 수 있다.
const UPDATE_PROFILE_TIMEOUT_MS = 60_000;

async function updateProfile({ nickname, resetProfileImage, file }: UpdateProfileRequest) {
  const formData = new FormData();
  // 서버가 request 파트를 JSON으로 읽으므로 Content-Type이 application/json인 Blob으로 넣는다.
  // 사진만 바꿀 때는 request 파트를 빼야 한다. 빈 {}는 400 INVALID_REQUEST로 거절된다.
  if (nickname !== undefined || resetProfileImage) {
    formData.append(
      'request',
      new Blob([JSON.stringify({ nickname, resetProfileImage })], { type: 'application/json' }),
    );
  }
  if (file) formData.append('file', file);

  // 응답에 data가 없다. 바뀐 프로필은 GET /users/me로 다시 받는다.
  await apiClient.patch('/users/me/profile', formData, { timeout: UPDATE_PROFILE_TIMEOUT_MS });
}

async function logout() {
  try {
    await apiClient.post('/auth/logout');
  } finally {
    // 서버 응답과 상관없이 이 기기의 토큰은 지운다. 세션 번호가 바뀌어 쿼리 캐시도 함께 비워진다.
    clearSession();
  }
}

async function withdraw(request: WithdrawRequest) {
  const body =
    request.provider === 'google'
      ? { authorizationCode: request.authorizationCode, codeVerifier: request.codeVerifier }
      : { authorizationCode: request.authorizationCode };
  try {
    await apiClient.post('/users/me/withdrawal', body);
  } catch (error) {
    // 이미 탈퇴한 계정이면 남은 토큰도 쓸 수 없으므로 성공과 같이 정리한다.
    if (!isApiError(error) || error.code !== 'ACCOUNT_ALREADY_WITHDRAWN') throw error;
  }
  // 서버가 모든 로그인 세션을 지웠으므로 이 기기의 토큰·쿼리 캐시도 지운다.
  clearSession();
}

/**
 * 닉네임·프로필 사진 변경, 기본 이미지로 되돌리기.
 * 성공하면 GET /users/me를 다시 받아 헤더 등에 바로 반영한다.
 * - 400 INVALID_REQUEST: 닉네임 형식·금칙어 위반(가입 때의 INVALID_NICKNAME과 다르다)
 * - 409 RESOURCE_CONFLICT: 닉네임 중복 또는 동시 변경 충돌
 * - 400·413·415·500: 이미지 오류. `error.code`로 구분한다.
 */
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateProfile,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: myProfileQueryKey }),
  });
}

/**
 * 로그아웃. 실패해도 이 기기의 토큰·쿼리 캐시는 지워져 비로그인 상태가 된다.
 * 실패는 서버의 세션이 남았을 수 있다는 뜻이라, 화면은 오류로 받을 수 있다.
 */
export function useLogout() {
  return useMutation({ mutationFn: logout });
}

/**
 * 회원 탈퇴. 성공하면 토큰·쿼리 캐시가 지워져 비로그인 상태가 된다.
 * 인가 코드는 한 번만 쓸 수 있어서, 실패하면 본인 확인부터 다시 해야 한다.
 * - 403 ACCOUNT_DELETION_FORBIDDEN: 본인 확인 실패, 다른 소셜 계정 또는 탈퇴할 수 없는 계정
 * - 409 CONCURRENT_REQUEST_CONFLICT: 같은 회원의 동시 탈퇴 요청
 * - 500: 외부 연결 해제 실패 또는 서버 오류
 */
export function useWithdraw() {
  return useMutation({ mutationFn: withdraw });
}
