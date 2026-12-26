import { useRef } from 'react';

// Radix는 닫을 때 Trigger로만 포커스를 돌려준다. Trigger 없이 open으로 여는 대화상자는
// 돌아갈 곳이 없어 포커스가 body로 빠지므로, 열기 직전에 포커스가 있던 요소를 기억해 둔다.
// 메뉴 항목에서 열었으면 항목은 곧 사라지므로 메뉴를 연 버튼을 기억한다.
function findOpener() {
  const active = document.activeElement;
  const menuTriggerId = active?.closest('[role="menu"]')?.getAttribute('aria-labelledby');
  const opener = menuTriggerId ? document.getElementById(menuTriggerId) : active;
  return opener instanceof HTMLElement && opener !== document.body ? opener : null;
}

export function useReturnFocus() {
  const openerRef = useRef<HTMLElement | null>(null);

  const rememberOpener = () => {
    openerRef.current = findOpener();
  };

  const returnFocus = (event: Event) => {
    const opener = openerRef.current;
    if (event.defaultPrevented || !opener?.isConnected) return;
    event.preventDefault();
    opener.focus();
  };

  return { rememberOpener, returnFocus };
}
