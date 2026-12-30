/**
 * Offline-safe ErrorBoundary for lazy-loaded modals and secondary views.
 * Catches dynamic import() failures, closes the failed overlay, shows a z-[100]
 * toast, and resets cleanly so retrying once back online never needs a reload.
 */

import { Component, type ErrorInfo, type ReactNode } from 'react';
import { SAFETY_VAULT_COPY } from '../../domains/cloud/config/safetyVaultCopy';
import { useTrackerStore } from '../../domains/tracker/state/store';

interface LazyChunkBoundaryProps {
  readonly children: ReactNode;
  readonly onErrorReset?: () => void;
  readonly resetKey?: string | number | boolean | null;
}

interface LazyChunkBoundaryState {
  readonly hasError: boolean;
}

export class LazyChunkBoundary extends Component<LazyChunkBoundaryProps, LazyChunkBoundaryState> {
  state: LazyChunkBoundaryState = { hasError: false };

  static getDerivedStateFromError(): LazyChunkBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(_error: Error, _info: ErrorInfo): void {
    useTrackerStore.getState().showToast(SAFETY_VAULT_COPY.offlineModalToast, { tone: 'warning' });
    this.props.onErrorReset?.();
  }

  componentDidUpdate(prevProps: LazyChunkBoundaryProps): void {
    if (this.state.hasError && prevProps.resetKey !== this.props.resetKey) {
      this.setState({ hasError: false });
    }
  }

  render(): ReactNode {
    if (this.state.hasError) return null;
    return this.props.children;
  }
}
