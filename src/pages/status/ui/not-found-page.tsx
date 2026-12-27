import { Link, useLocation, useNavigate } from 'react-router';

import { Button } from '@/shared/ui';

import { StatusTray } from './status-tray';

export function NotFoundPage() {
  const navigate = useNavigate();
  // 주소를 바로 열면 key가 default다. 새 탭 화면도 브라우저 기록에 남아 history.length로는 구분할 수 없다.
  const openedDirectly = useLocation().key === 'default';

  return (
    <StatusTray
      code="404"
      title="페이지를 찾을 수 없어요"
      description="요청하신 페이지가 없거나 주소가 바뀌었을 수 있어요."
      actions={
        <>
          <Button variant="primary" size="lg" asChild>
            <Link to="/">홈으로</Link>
          </Button>
          <Button
            size="lg"
            icon="chevron-left"
            onClick={() => (openedDirectly ? navigate('/', { replace: true }) : navigate(-1))}
          >
            이전 페이지
          </Button>
        </>
      }
    />
  );
}
