/**
 * Form state, Zod validation, and async auth actions hook for AuthModal.
 * Dynamically imports authService on submit so vendor-firebase loads strictly on demand.
 */

import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { useTrackerStore } from '../../tracker/state/store';
import { AUTH_VIEW_COPY } from '../config/authCopy';
import { forgotPasswordSchema, loginSchema, runValidator, signupSchema } from '../schemas/authSchemas';
import { useAuthStore, type AuthModalMode } from '../state/useAuthStore';

export type AuthFormField = 'displayName' | 'email' | 'password' | 'confirmPassword';

export function useAuthForm() {
  const mode = useAuthStore((s) => s.authModalMode);
  const isConfigured = useAuthStore((s) => s.isConfigured);
  const closeAuthModal = useAuthStore((s) => s.closeAuthModal);
  const setAuthModalMode = useAuthStore((s) => s.setAuthModalMode);
  const setAuthenticatedUser = useAuthStore((s) => s.setAuthenticatedUser);
  const showToast = useTrackerStore((s) => s.showToast);

  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGooglePending, setIsGooglePending] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  useEffect(() => {
    setFieldErrors({});
    setFormError(null);
  }, [mode]);

  const setFieldValue = useCallback((field: AuthFormField, value: string) => {
    if (field === 'displayName') setDisplayName(value);
    else if (field === 'email') setEmail(value);
    else if (field === 'password') setPassword(value);
    else setConfirmPassword(value);
    setFieldErrors((prev) => {
      if (!(field in prev)) return prev;
      const next = { ...prev };
      delete next[field];
      return next;
    });
    setFormError(null);
  }, []);

  const switchMode = useCallback((next: AuthModalMode) => setAuthModalMode(next), [setAuthModalMode]);

  const handleSubmit = useCallback(async (e: FormEvent) => {
    e.preventDefault();
    if (!isConfigured || isSubmitting || isGooglePending) return;
    setFieldErrors({});
    setFormError(null);

    if (mode === 'login') {
      const check = runValidator(loginSchema, { email, password });
      if (!check.ok) { setFieldErrors(check.fieldErrors); setFormError(check.formError ?? null); return; }
      setIsSubmitting(true);
      const { loginWithEmail } = await import('../services/authService');
      const res = await loginWithEmail(check.data.email, check.data.password);
      setIsSubmitting(false);
      if (!res.ok) { setFormError(res.error); return; }
      setAuthenticatedUser(res.data);
      showToast(AUTH_VIEW_COPY.login.successMessage, { tone: 'success' });
      closeAuthModal();
      void import('../../cloud/hooks/usePostLoginMigration').then((m) => m.triggerPostLoginCheck(res.data));
      return;
    }

    if (mode === 'signup') {
      const check = runValidator(signupSchema, { displayName, email, password, confirmPassword });
      if (!check.ok) { setFieldErrors(check.fieldErrors); setFormError(check.formError ?? null); return; }
      setIsSubmitting(true);
      const { signupWithEmail } = await import('../services/authService');
      const res = await signupWithEmail(check.data.displayName, check.data.email, check.data.password);
      setIsSubmitting(false);
      if (!res.ok) { setFormError(res.error); return; }
      setAuthenticatedUser(res.data);
      showToast(AUTH_VIEW_COPY.signup.successMessage, { tone: 'success' });
      closeAuthModal();
      void import('../../cloud/hooks/usePostLoginMigration').then((m) => m.triggerPostLoginCheck(res.data));
      return;
    }

    const check = runValidator(forgotPasswordSchema, { email });
    if (!check.ok) { setFieldErrors(check.fieldErrors); setFormError(check.formError ?? null); return; }
    setIsSubmitting(true);
    const { requestPasswordReset } = await import('../services/authService');
    const res = await requestPasswordReset(check.data.email);
    setIsSubmitting(false);
    if (!res.ok) { setFormError(res.error); return; }
    showToast(AUTH_VIEW_COPY.forgot.successMessage, { tone: 'success' });
    closeAuthModal();
  }, [isConfigured, isSubmitting, isGooglePending, mode, displayName, email, password, confirmPassword, setAuthenticatedUser, showToast, closeAuthModal]);

  const handleGoogleSignIn = useCallback(async () => {
    if (!isConfigured || isSubmitting || isGooglePending) return;
    setFieldErrors({});
    setFormError(null);
    setIsGooglePending(true);
    const { loginWithGoogle } = await import('../services/authService');
    const res = await loginWithGoogle();
    setIsGooglePending(false);
    if (!res.ok) { setFormError(res.error); return; }
    setAuthenticatedUser(res.data);
    showToast(AUTH_VIEW_COPY.login.successMessage, { tone: 'success' });
    closeAuthModal();
    void import('../../cloud/hooks/usePostLoginMigration').then((m) => m.triggerPostLoginCheck(res.data));
  }, [isConfigured, isSubmitting, isGooglePending, setAuthenticatedUser, showToast, closeAuthModal]);

  return {
    mode, isConfigured, displayName, email, password, confirmPassword,
    fieldErrors, formError, isSubmitting, isGooglePending, showPassword,
    setFieldValue, setShowPassword: () => setShowPassword((p) => !p),
    switchMode, handleSubmit, handleGoogleSignIn, closeAuthModal,
  };
}
