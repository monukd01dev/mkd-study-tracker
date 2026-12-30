/**
 * Top-level React ErrorBoundary wrapping <App /> so crashes never show a blank screen.
 * Displays calm, theme-aware recovery copy with Reload App and Download Local Backup JSON.
 * Never exposes raw technical errors or stack traces to the user.
 */

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Download, RefreshCw, ShieldCheck } from 'lucide-react';
import { RESILIENCE_COPY } from '../../domains/cloud/config/resilienceCopy';

const STORE_KEY = 'kd-tracker-store';

interface AppErrorBoundaryProps {
  readonly children: ReactNode;
}

interface AppErrorBoundaryState {
  readonly hasError: boolean;
}

function downloadRawLocalBackup(): void {
  try {
    const raw = localStorage.getItem(STORE_KEY) ?? '{}';
    const stamp = new Date().toISOString().slice(0, 10);
    const blob = new Blob([raw], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${RESILIENCE_COPY.crashBackupFilenamePrefix}-${stamp}.json`;
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  } catch {
    // Ignore download failures gracefully — localStorage itself remains untouched.
  }
}

export class AppErrorBoundary extends Component<AppErrorBoundaryProps, AppErrorBoundaryState> {
  state: AppErrorBoundaryState = { hasError: false };

  static getDerivedStateFromError(): AppErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    // Intentionally swallow raw technical error text from user-facing UI.
  }

  render(): ReactNode {
    if (!this.state.hasError) return this.props.children;
    return (
      <main
        aria-label={RESILIENCE_COPY.crashAriaLabel}
        className="flex min-h-screen items-center justify-center p-6"
        style={{ backgroundColor: 'var(--bg-canvas)', color: 'var(--text-primary)' }}
      >
        <section className="card mx-auto flex w-full max-w-md flex-col items-center space-y-5 p-8 text-center">
          <span
            className="flex h-12 w-12 items-center justify-center rounded-full border"
            style={{ backgroundColor: 'var(--bg-mist)', borderColor: 'var(--border-subtle)' }}
          >
            <ShieldCheck className="accent-main h-6 w-6" aria-hidden="true" />
          </span>
          <div className="space-y-2">
            <h1 className="heading-ink text-xl font-semibold">{RESILIENCE_COPY.crashTitle}</h1>
            <p className="text-shy text-sm">{RESILIENCE_COPY.crashBody}</p>
          </div>
          <div className="flex w-full flex-col gap-2.5 sm:flex-row">
            <button type="button" onClick={() => window.location.reload()} className="button min-h-10 flex-1 text-xs">
              <RefreshCw className="h-4 w-4" aria-hidden="true" />
              <span>{RESILIENCE_COPY.crashReloadButton}</span>
            </button>
            <button type="button" onClick={downloadRawLocalBackup} className="button button--ghost min-h-10 flex-1 text-xs">
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{RESILIENCE_COPY.crashBackupButton}</span>
            </button>
          </div>
        </section>
      </main>
    );
  }
}
