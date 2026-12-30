/**
 * Compact Cloud Account card rendered inside SettingsView.
 * Pure JSX displaying Sign-In CTA or signed-in profile + Sign Out + Delete Account.
 */

import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { AlertCircle, LogIn, LogOut, ShieldAlert, Trash2, User } from 'lucide-react';
import { AUTH_ACCOUNT_COPY, AUTH_ACTIONS_COPY } from '../config/authCopy';
import { getErrorMotion } from '../config/authMotion';
import { DELETE_ACCOUNT_COPY } from '../config/deleteAccountCopy';
import { useDeleteAccount } from '../hooks/useDeleteAccount';
import { useAuthStore } from '../state/useAuthStore';

export function AccountSettingsCard() {
  const user = useAuthStore((s) => s.user);
  const isConfigured = useAuthStore((s) => s.isConfigured);
  const isSigningOut = useAuthStore((s) => s.isSigningOut);
  const openAuthModal = useAuthStore((s) => s.openAuthModal);
  const signOut = useAuthStore((s) => s.signOut);
  const del = useDeleteAccount();
  const reduceMotion = useReducedMotion();

  const initials = (user?.displayName || user?.email || AUTH_ACCOUNT_COPY.avatarFallback).trim().charAt(0).toUpperCase();
  const providerLabel = user?.providerId === 'google.com' ? AUTH_ACCOUNT_COPY.providerGoogle : AUTH_ACCOUNT_COPY.providerEmail;

  return (
    <div className="card space-y-4 p-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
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
              <h3 className="truncate text-sm font-semibold">{user ? (user.displayName || user.email || AUTH_ACCOUNT_COPY.title) : AUTH_ACCOUNT_COPY.title}</h3>
              {user && <span className="accent-pill rounded-md border px-2 py-0.5 text-[10px] font-semibold">{providerLabel}</span>}
              {!isConfigured && (
                <span className="accent-gold inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[10px] font-semibold" style={{ borderColor: 'color-mix(in srgb, var(--oled-gold) 45%, var(--border-subtle))', backgroundColor: 'var(--bg-mist)' }}>
                  <ShieldAlert className="h-3 w-3" aria-hidden="true" />{AUTH_ACCOUNT_COPY.notConfiguredTitle}
                </span>
              )}
            </div>
            <p className="truncate text-xs text-shy">{user ? `${AUTH_ACCOUNT_COPY.signedInAs} ${user.email ?? user.uid}` : AUTH_ACCOUNT_COPY.guestSubtitle}</p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          {user ? (
            <>
              <button type="button" disabled={isSigningOut || del.isDeleting} onClick={() => void signOut()} className="button button--ghost min-h-10 text-xs disabled:opacity-50">
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{isSigningOut ? AUTH_ACTIONS_COPY.signingOut : AUTH_ACTIONS_COPY.signOut}</span>
              </button>
              <button type="button" disabled={del.isDeleting} onClick={del.openConfirm} className="button button--ghost min-h-10 text-xs disabled:opacity-50" style={{ borderColor: 'color-mix(in srgb, var(--oled-danger) 40%, var(--border-subtle))', color: 'var(--oled-danger)' }}>
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{DELETE_ACCOUNT_COPY.buttonLabel}</span>
              </button>
            </>
          ) : (
            <button type="button" onClick={() => openAuthModal('login')} className="button min-h-10 text-xs">
              <LogIn className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{AUTH_ACTIONS_COPY.signInOrCreate}</span>
            </button>
          )}
        </div>
      </div>

      <AnimatePresence initial={false}>
        {user && del.confirmOpen && (
          <m.div
            role="alertdialog"
            aria-label={DELETE_ACCOUNT_COPY.confirmTitle}
            {...getErrorMotion(reduceMotion)}
            className="space-y-3 rounded-xl border p-4 text-xs"
            style={{ borderColor: 'color-mix(in srgb, var(--oled-danger) 45%, var(--border-subtle))', backgroundColor: 'color-mix(in srgb, var(--oled-danger) 6%, var(--bg-surface))' }}
          >
            <div className="space-y-1">
              <p className="font-semibold" style={{ color: 'var(--oled-danger)' }}>{DELETE_ACCOUNT_COPY.confirmTitle}</p>
              <p className="text-shy">{DELETE_ACCOUNT_COPY.confirmBody}</p>
              {del.isGoogle && <p className="text-[11px] opacity-80">{DELETE_ACCOUNT_COPY.googleReauthHint}</p>}
            </div>

            {!del.isGoogle && (
              <div className="space-y-1">
                <label htmlFor="delete-acc-pw" className="block text-[11px] font-semibold uppercase tracking-wider">{DELETE_ACCOUNT_COPY.passwordLabel}</label>
                <input
                  id="delete-acc-pw" type="password" value={del.password}
                  onChange={(e) => del.setPassword(e.target.value)}
                  placeholder={DELETE_ACCOUNT_COPY.passwordPlaceholder}
                  autoComplete="current-password" className="input py-1.5 text-xs"
                />
              </div>
            )}

            {del.error && (
              <p role="alert" className="flex items-start gap-1.5 font-medium" style={{ color: 'var(--oled-danger)' }}>
                <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{del.error}</span>
              </p>
            )}

            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" disabled={del.isDeleting} onClick={del.cancelConfirm} className="button button--ghost min-h-9 px-3 py-1 text-xs">{DELETE_ACCOUNT_COPY.cancelButton}</button>
              <button type="button" disabled={del.isDeleting} onClick={() => void del.confirmDelete()} className="button min-h-9 px-3 py-1 text-xs disabled:opacity-50" style={{ backgroundColor: 'var(--oled-danger)', color: 'var(--danger-fg)', boxShadow: 'none' }}>
                {del.isDeleting ? DELETE_ACCOUNT_COPY.deletingLabel : DELETE_ACCOUNT_COPY.confirmButton}
              </button>
            </div>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}
