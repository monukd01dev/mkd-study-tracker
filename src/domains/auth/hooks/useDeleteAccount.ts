/**
 * Hook encapsulating permanent Delete Account confirmation state, dynamic Firebase
 * import, re-authentication prompt, and Local Only reset on success.
 */

import { useState } from 'react';
import { useCloudSyncStore } from '../../cloud/state/useCloudSyncStore';
import { useTrackerStore } from '../../tracker/state/store';
import { DELETE_ACCOUNT_COPY } from '../config/deleteAccountCopy';
import { useAuthStore } from '../state/useAuthStore';

export function useDeleteAccount() {
  const user = useAuthStore((s) => s.user);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [password, setPassword] = useState('');
  const [needsPassword, setNeedsPassword] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const isGoogle = user?.providerId === 'google.com';

  const reset = () => {
    setConfirmOpen(false);
    setPassword('');
    setNeedsPassword(false);
    setError(null);
  };

  const confirmDelete = async () => {
    if (!user || isDeleting) return;
    if (!isGoogle && needsPassword && !password.trim()) {
      setError(DELETE_ACCOUNT_COPY.passwordRequired);
      return;
    }
    setIsDeleting(true);
    setError(null);
    const { deleteCurrentAccount } = await import('../services/deleteAccountService');
    const res = await deleteCurrentAccount(isGoogle ? undefined : password);
    setIsDeleting(false);

    if (!res.ok) {
      if (res.needsPassword) setNeedsPassword(true);
      setError(res.error);
      return;
    }

    try { window.localStorage.removeItem('kd-cloud-last-synced'); } catch { /* ignore */ }
    useCloudSyncStore.getState().setSyncMode('local');
    useCloudSyncStore.getState().setMeta({ lastSyncedAt: null, cloudBytes: null });
    useTrackerStore.getState().showToast(DELETE_ACCOUNT_COPY.successToast, { tone: 'success' });
    reset();
  };

  return {
    user, isGoogle, confirmOpen, password, needsPassword, isDeleting, error,
    openConfirm: () => { setConfirmOpen(true); setError(null); },
    cancelConfirm: reset,
    setPassword: (v: string) => { setPassword(v); setError(null); },
    confirmDelete,
  };
}
