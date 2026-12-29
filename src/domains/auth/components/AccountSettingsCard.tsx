/**
 * Compact Cloud Account card rendered inside SettingsView.
 * Pure JSX displaying either the Sign-In CTA or the signed-in user summary + Sign Out.
 */

import { LogIn, LogOut, ShieldAlert, User } from 'lucide-react';
import { AUTH_ACCOUNT_COPY, AUTH_ACTIONS_COPY } from '../config/authCopy';
import { useAuthStore } from '../state/useAuthStore';

export function AccountSettingsCard() {
  const user = useAuthStore((s) => s.user);
  const isConfigured = useAuthStore((s) => s.isConfigured);
  const isSigningOut = useAuthStore((s) => s.isSigningOut);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const signOut = useAuthStore((s) => s.signOut);

  const initials = (user?.displayName || user?.email || AUTH_ACCOUNT_COPY.avatarFallback).trim().charAt(0).toUpperCase();
  const providerLabel = user?.providerId === 'google.com' ? AUTH_ACCOUNT_COPY.providerGoogle : AUTH_ACCOUNT_COPY.providerEmail;

  return (
    <div className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3.5">
        {user?.photoURL ? (
          <img src={user.photoURL} alt={user.displayName ?? user.email ?? AUTH_ACCOUNT_COPY.avatarFallback} referrerPolicy="no-referrer" className="h-11 w-11 shrink-0 rounded-full border object-cover" style={{ borderColor: 'var(--border-elevated)' }} />
        ) : (
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border text-sm font-bold" style={{ borderColor: user ? 'var(--accent-border)' : 'var(--border-subtle)', backgroundColor: user ? 'var(--accent-soft)' : 'var(--bg-mist)', color: user ? 'var(--accent-text)' : 'var(--text-supporting)' }}>
            {user ? initials : <User className="h-5 w-5" aria-hidden="true" />}
          </span>
        )}

        <div className="min-w-0 space-y-0.5">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="truncate text-sm font-semibold">
              {user ? (user.displayName || user.email || AUTH_ACCOUNT_COPY.title) : AUTH_ACCOUNT_COPY.title}
            </h3>
            {user && (
              <span className="accent-pill rounded-md border px-2 py-0.5 text-[10px] font-semibold">
                {providerLabel}
              </span>
            )}
            {!isConfigured && (
              <span className="accent-gold inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold" style={{ borderColor: 'color-mix(in srgb, var(--oled-gold) 45%, var(--border-subtle))', backgroundColor: 'var(--bg-mist)' }}>
                <ShieldAlert className="h-3 w-3" aria-hidden="true" />
                {AUTH_ACCOUNT_COPY.notConfiguredTitle}
              </span>
            )}
          </div>
          <p className="truncate text-xs text-shy">
            {user ? `${AUTH_ACCOUNT_COPY.signedInAs} ${user.email ?? user.uid}` : AUTH_ACCOUNT_COPY.guestSubtitle}
          </p>
        </div>
      </div>

      <div className="flex shrink-0 items-center gap-2">
        {user ? (
          <button type="button" disabled={isSigningOut} onClick={() => void signOut()} className="button button--ghost min-h-10 text-xs disabled:opacity-50">
            <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{isSigningOut ? AUTH_ACTIONS_COPY.signingOut : AUTH_ACTIONS_COPY.signOut}</span>
          </button>
        ) : (
          <button type="button" onClick={() => openAuthModal('login')} className="button min-h-10 text-xs">
            <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{AUTH_ACTIONS_COPY.signInOrCreate}</span>
          </button>
        )}
      </div>
    </div>
  );
}
