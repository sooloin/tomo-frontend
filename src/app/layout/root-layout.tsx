import { Outlet, useMatches, useNavigate } from 'react-router';

import { useAuthSession } from '@/shared/api';
import { Footer } from '@/shared/ui';

import { isAuthFlowHandle } from '../routes/route-handle';
import { HeaderGuest } from './header-guest';
import { MemberHeader } from './member-header';

export function RootLayout() {
  const status = useAuthSession((state) => state.status);
  const matches = useMatches();
  const navigate = useNavigate();
  const inAuthFlow = matches.some((match) => isAuthFlowHandle(match.handle));

  return (
    <>
      {status === 'authenticated' ? (
        <MemberHeader />
      ) : (
        <HeaderGuest
          homeHref="/"
          // 로그인 복구 중에는 버튼을 숨겨 로그인 사용자에게 로그인 버튼이 깜빡이지 않게 한다.
          showActions={status === 'guest' && !inAuthFlow}
          onLogin={() => navigate('/login')}
          onStart={() => navigate('/login')}
        />
      )}
      <main id="main" className="flex flex-1 flex-col">
        <Outlet />
      </main>
      <Footer termsHref="/terms" privacyHref="/privacy" />
    </>
  );
}
