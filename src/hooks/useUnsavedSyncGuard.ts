/**
 * Triggers the browser's native leave-site confirmation prompt when GitHub Gist
 * sync is enabled and local edits have not yet been pushed.
 */

import { useEffect } from 'react';

export function useUnsavedSyncGuard(syncEnabled: boolean, hasUnsyncedChanges: boolean): void {
  useEffect(() => {
    if (!syncEnabled || !hasUnsyncedChanges) return;

    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = '';
    };

    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [syncEnabled, hasUnsyncedChanges]);
}
