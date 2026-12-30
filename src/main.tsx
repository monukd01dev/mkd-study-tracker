/**
 * Application entry point mounting React root and Dark Mode (OLED) styles.
 */

import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { AppErrorBoundary } from './components/ui/AppErrorBoundary';
import './styles/oled.css';
import './styles/poster.css';
import App from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <AppErrorBoundary>
      <App />
    </AppErrorBoundary>
  </StrictMode>,
);

