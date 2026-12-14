import './globals.css';

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import { restoreSession, syncSessionAcrossTabs } from '@/shared/api';

import { App } from './app';

syncSessionAcrossTabs();
restoreSession();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
