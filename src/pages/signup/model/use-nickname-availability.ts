import { useEffect, useState } from 'react';

import { isApiError } from '@/shared/api';

import { useCheckNickname } from '../api/signup-api';
import type { NicknameStatus } from './nickname';

// 입력을 멈춘 뒤 이만큼 지나면 확인한다. 글자마다 요청하지 않기 위해서다.
const CHECK_DELAY_MS = 500;

type CheckResult = { nickname: string; status: Exclude<NicknameStatus, 'checking'> };

/**
 * 형식이 맞는 닉네임을 입력이 멈추면 서버에 확인한다.
 * 결과는 닉네임과 같이 저장해, 늦게 도착한 이전 닉네임의 결과를 쓰지 않는다.
 * 가입 토큰이 무효면 onSignupExpired를 부른다.
 */
export function useNicknameAvailability(
  nickname: string,
  enabled: boolean,
  onSignupExpired: () => void,
): NicknameStatus | null {
  const { mutateAsync: checkNickname } = useCheckNickname();
  const [result, setResult] = useState<CheckResult | null>(null);

  useEffect(() => {
    if (!enabled) return;
    const timer = window.setTimeout(() => {
      checkNickname(nickname).then(
        (isAvailable) => setResult({ nickname, status: isAvailable ? 'available' : 'taken' }),
        (error: unknown) => {
          if (isApiError(error) && error.code === 'INVALID_SIGNUP_TOKEN') {
            onSignupExpired();
            return;
          }
          // 확인을 못 해도 가입은 막지 않는다. 최종 판단은 가입 응답으로 한다.
          const forbidden = isApiError(error) && error.code === 'INVALID_NICKNAME';
          setResult({ nickname, status: forbidden ? 'forbidden' : 'unknown' });
        },
      );
    }, CHECK_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [nickname, enabled, checkNickname, onSignupExpired]);

  if (!enabled) return null;
  return result?.nickname === nickname ? result.status : 'checking';
}
