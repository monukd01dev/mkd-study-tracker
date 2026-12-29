/**
 * Compact header account trigger (avatar/initials when signed in, icon when signed out).
 * Opens AuthModal when signed out, or jumps to Account settings when signed in.
 */

import { User } from 'lucide-react';
import { ActionTooltip } from '../../../components/ui/ActionTooltip';
import { AUTH_ACCOUNT_COPY } from '../config/authCopy';
import { useAuthStore } from '../state/useAuthStore';

interface HeaderAccountButtonProps {
  readonly onOpenSettings: () => void;
}

export function HeaderAccountButton({ onOpenSettings }: HeaderAccountButtonProps) {
  const user = useAuthStore((s) => s.user);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);

  const label = user ? AUTH_ACCOUNT_COPY.headerAccountLabel : AUTH_ACCOUNT_COPY.headerSignInLabel;
  const initials = (user?.displayName || user?.email || AUTH_ACCOUNT_COPY.avatarFallback).trim().charAt(0).toUpperCase();

  return (
    <ActionTooltip label={label}>
      <button
        type="button"
        onClick={() => (user ? onOpenSettings() : openAuthModal('login'))}
        aria-label={label}
        className="button button--ghost button--icon relative min-h-9 min-w-9 shrink-0 overflow-hidden"
        style={user ? { borderColor: 'var(--accent-border)', backgroundColor: 'var(--accent-soft)' } : undefined}
      >
        {user?.photoURL ? (
          <img src={user.photoURL} alt="" referrerPolicy="no-referrer" className="h-5 w-5 rounded-full object-cover" />
        ) : user ? (
          <span className="accent-main text-xs font-bold leading-none">{initials}</span>
        ) : (
          <User className="h-4 w-4" aria-hidden="true" />
        )}
      </button>
    </ActionTooltip>
  );
}
