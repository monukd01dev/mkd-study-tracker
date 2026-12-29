/**
 * Lazy-loaded Cloud Account authentication modal (z-50).
 * Bottom-sheet friendly on mobile, centered on desktop; pure JSX calling useAuthForm().
 */

import { useEffect } from 'react';
import { motion, useReducedMotion } from 'framer-motion';
import { AlertCircle, LogIn, ShieldAlert, X } from 'lucide-react';
import { AUTH_ACCOUNT_COPY, AUTH_ACTIONS_COPY, AUTH_FIELD_COPY, AUTH_VIEW_COPY } from '../config/authCopy';
import { useAuthForm } from '../hooks/useAuthForm';
import type { AuthModalMode } from '../state/useAuthStore';
import { AuthFormField } from './AuthFormField';

const MODES: readonly AuthModalMode[] = ['login', 'signup', 'forgot'];

export function AuthModal() {
  const form = useAuthForm();
  const reduceMotion = useReducedMotion();
  const viewCopy = AUTH_VIEW_COPY[form.mode];
  const busy = form.isSubmitting || form.isGooglePending;

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') form.closeAuthModal(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [form.closeAuthModal]);

  const anim = reduceMotion ? { duration: 0 } : { duration: 0.16, ease: [0.22, 1, 0.36, 1] as const };

  return (
    <motion.div
      initial={reduceMotion ? false : { opacity: 0 }} animate={{ opacity: 1 }} transition={anim}
      onClick={form.closeAuthModal}
      className="fixed inset-0 z-50 flex items-end justify-center p-0 backdrop-blur-xs sm:items-center sm:p-4"
      style={{ backgroundColor: 'var(--oled-backdrop)' }}
    >
      <motion.div
        role="dialog" aria-modal="true" aria-label={AUTH_ACTIONS_COPY.modalAriaLabel}
        onClick={(e) => e.stopPropagation()}
        initial={reduceMotion ? false : { opacity: 0, y: 18, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }} transition={anim}
        className="card card--flush flex max-h-[92vh] w-full max-w-md flex-col overflow-hidden rounded-b-none rounded-t-2xl sm:rounded-2xl"
      >
        <div className="flex items-start justify-between gap-3 border-b px-5 py-4" style={{ borderColor: 'var(--border-subtle)' }}>
          <div className="min-w-0">
            <h2 className="text-lg font-bold leading-snug">{viewCopy.title}</h2>
            <p className="mt-0.5 text-xs text-shy">{viewCopy.subtitle}</p>
          </div>
          <button type="button" onClick={form.closeAuthModal} aria-label={AUTH_ACTIONS_COPY.close} className="button button--ghost button--icon min-h-10 min-w-10 shrink-0">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          <div role="tablist" aria-label={AUTH_ACTIONS_COPY.tabsAriaLabel} className="grid grid-cols-3 gap-1 rounded-xl border p-1" style={{ borderColor: 'var(--border-subtle)', backgroundColor: 'var(--bg-mist)' }}>
            {MODES.map((m) => (
              <button key={m} type="button" role="tab" aria-selected={form.mode === m} onClick={() => form.switchMode(m)} className={`min-h-10 cursor-pointer rounded-lg border px-2 text-xs font-semibold transition-colors ${form.mode === m ? 'accent-pill' : 'border-transparent text-shy hover:text-[var(--text-primary)]'}`}>
                {AUTH_VIEW_COPY[m].tabLabel}
              </button>
            ))}
          </div>

          {!form.isConfigured && (
            <div role="status" className="flex items-start gap-2.5 rounded-xl border p-3 text-xs" style={{ borderColor: 'color-mix(in srgb, var(--oled-gold) 45%, var(--border-subtle))', backgroundColor: 'var(--bg-mist)' }}>
              <ShieldAlert className="accent-gold mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="space-y-0.5">
                <p className="heading-ink font-semibold">{AUTH_ACCOUNT_COPY.notConfiguredTitle}</p>
                <p className="opacity-85">{AUTH_ACCOUNT_COPY.notConfiguredBody}</p>
              </div>
            </div>
          )}

          {form.formError && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border p-2.5 text-xs font-medium" style={{ borderColor: 'color-mix(in srgb, var(--oled-danger) 45%, var(--border-subtle))', backgroundColor: 'color-mix(in srgb, var(--oled-danger) 8%, var(--bg-surface))', color: 'var(--oled-danger)' }}>
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{form.formError}</span>
            </div>
          )}

          <form onSubmit={(e) => void form.handleSubmit(e)} noValidate className="space-y-3">
            {form.mode === 'signup' && (
              <AuthFormField id="auth-name" type="text" autoComplete="name" label={AUTH_FIELD_COPY.displayName.label} placeholder={AUTH_FIELD_COPY.displayName.placeholder} value={form.displayName} error={form.fieldErrors.displayName} disabled={!form.isConfigured || busy} onChange={(v) => form.setFieldValue('displayName', v)} />
            )}
            <AuthFormField id="auth-email" type="email" autoComplete="email" label={AUTH_FIELD_COPY.email.label} placeholder={AUTH_FIELD_COPY.email.placeholder} value={form.email} error={form.fieldErrors.email} disabled={!form.isConfigured || busy} onChange={(v) => form.setFieldValue('email', v)} />
            {form.mode !== 'forgot' && (
              <AuthFormField id="auth-password" type="password" autoComplete={form.mode === 'signup' ? 'new-password' : 'current-password'} label={AUTH_FIELD_COPY.password.label} placeholder={AUTH_FIELD_COPY.password.placeholder} value={form.password} error={form.fieldErrors.password} disabled={!form.isConfigured || busy} showPasswordToggle isPasswordVisible={form.showPassword} onTogglePassword={form.setShowPassword} onChange={(v) => form.setFieldValue('password', v)} />
            )}
            {form.mode === 'signup' && (
              <AuthFormField id="auth-confirm" type="password" autoComplete="new-password" label={AUTH_FIELD_COPY.confirmPassword.label} placeholder={AUTH_FIELD_COPY.confirmPassword.placeholder} value={form.confirmPassword} error={form.fieldErrors.confirmPassword} disabled={!form.isConfigured || busy} showPasswordToggle isPasswordVisible={form.showPassword} onTogglePassword={form.setShowPassword} onChange={(v) => form.setFieldValue('confirmPassword', v)} />
            )}

            {form.mode === 'login' && (
              <div className="flex justify-end">
                <button type="button" onClick={() => form.switchMode('forgot')} className="accent-main cursor-pointer text-xs font-semibold hover:underline">
                  {AUTH_VIEW_COPY.login.forgotAction}
                </button>
              </div>
            )}

            <button type="submit" disabled={!form.isConfigured || busy} className="button min-h-11 w-full text-sm disabled:cursor-not-allowed disabled:opacity-50">
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>{form.isSubmitting ? viewCopy.submittingLabel : viewCopy.submitLabel}</span>
            </button>
          </form>

          {form.mode !== 'forgot' && (
            <>
              <div className="flex items-center gap-3 text-[11px] uppercase tracking-wider text-shy">
                <span className="h-px flex-1" style={{ backgroundColor: 'var(--border-subtle)' }} />
                <span>{AUTH_ACTIONS_COPY.dividerOr}</span>
                <span className="h-px flex-1" style={{ backgroundColor: 'var(--border-subtle)' }} />
              </div>
              <button type="button" disabled={!form.isConfigured || busy} onClick={() => void form.handleGoogleSignIn()} className="button button--ghost min-h-11 w-full text-sm disabled:cursor-not-allowed disabled:opacity-50">
                <span>{form.isGooglePending ? AUTH_ACTIONS_COPY.signingInWithGoogle : AUTH_ACTIONS_COPY.continueWithGoogle}</span>
              </button>
            </>
          )}

          <p className="pt-1 text-center text-xs text-shy">
            {viewCopy.switchPrompt}{' '}
            <button type="button" onClick={() => form.switchMode(form.mode === 'login' ? 'signup' : 'login')} className="accent-main cursor-pointer font-semibold hover:underline">
              {viewCopy.switchAction}
            </button>
          </p>
        </div>
      </motion.div>
    </motion.div>
  );
}
