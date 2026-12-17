/**
 * PATCH /users/me/profile 요청. 바꿀 항목만 넣는다.
 * 서버는 바꿀 항목이 하나도 없거나 file과 resetProfileImage를 함께 보내면 400으로 거절한다.
 */
export type UpdateProfileRequest =
  | { nickname: string; file?: File; resetProfileImage?: never }
  | { nickname?: string; file: File; resetProfileImage?: never }
  | { nickname?: string; file?: never; resetProfileImage: true };

/**
 * POST /users/me/withdrawal 요청. 탈퇴 전 소셜 본인 확인으로 새로 받은 인가 코드를 보낸다.
 * Google은 PKCE codeVerifier를 함께 보내고, Kakao는 보내지 않는다.
 */
export type WithdrawRequest =
  | { provider: 'google'; authorizationCode: string; codeVerifier: string }
  | { provider: 'kakao'; authorizationCode: string };
