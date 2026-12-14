import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { type ReactNode, useEffect, useState } from 'react';

import { AlertToaster } from '@/entities/notification';
import { useAuthSession } from '@/shared/api';
import { Toaster } from '@/shared/ui';

export function AppProviders({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());

  // 로그인·로그아웃·계정 전환으로 세션이 바뀌면 이전 사용자의 데이터를 모두 비운다.
  // clear()는 화면에 떠 있는 쿼리를 다시 부르지 않아 빈 화면으로 남으므로,
  // resetQueries로 데이터를 비우고 떠 있는 쿼리는 새 세션으로 다시 받는다.
  // 재발급은 세션 번호를 바꾸지 않으므로 캐시가 유지된다.
  useEffect(
    () =>
      useAuthSession.subscribe((state, previous) => {
        if (state.sessionId === previous.sessionId) return;
        queryClient.getMutationCache().clear();
        void queryClient.resetQueries();
      }),
    [queryClient],
  );

  return (
    <QueryClientProvider client={queryClient}>
      {children}
      <Toaster />
      <AlertToaster />
    </QueryClientProvider>
  );
}
