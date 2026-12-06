import { AlertToaster } from '@/entities/notification';
import { Toaster } from '@/shared/ui';

export function App() {
  return (
    <>
      <Toaster />
      <AlertToaster />
    </>
  );
}
