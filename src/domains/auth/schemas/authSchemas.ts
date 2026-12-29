/**
 * Strict Zod validation schemas for Firebase Auth flows.
 * Zero hardcoded user-facing strings — every message references VALIDATION_ERRORS.
 */

import { z } from 'zod';
import { VALIDATION_ERRORS } from '../config/authErrors';

export type ValidationResult<T> =
  | { readonly ok: true; readonly data: T }
  | { readonly ok: false; readonly fieldErrors: Record<string, string>; readonly formError?: string };

/** Trimmed display name between 2 and 40 characters. */
export const displayNameRule = z
  .string({ error: VALIDATION_ERRORS.displayNameRequired })
  .trim()
  .min(1, VALIDATION_ERRORS.displayNameRequired)
  .min(2, VALIDATION_ERRORS.displayNameMin)
  .max(40, VALIDATION_ERRORS.displayNameMax);

/** Trimmed lowercase valid email address. */
export const emailRule = z
  .string({ error: VALIDATION_ERRORS.emailRequired })
  .trim()
  .toLowerCase()
  .min(1, VALIDATION_ERRORS.emailRequired)
  .pipe(z.email(VALIDATION_ERRORS.emailInvalid));

/** Password between 8 and 72 characters. */
export const passwordRule = z
  .string({ error: VALIDATION_ERRORS.passwordRequired })
  .min(1, VALIDATION_ERRORS.passwordRequired)
  .min(8, VALIDATION_ERRORS.passwordMin)
  .max(72, VALIDATION_ERRORS.passwordMax);

/** Sign-in form schema. */
export const loginSchema = z.object({
  email: emailRule,
  password: passwordRule,
});

/** Registration form schema verifying password confirmation matches. */
export const signupSchema = z
  .object({
    displayName: displayNameRule,
    email: emailRule,
    password: passwordRule,
    confirmPassword: z
      .string({ error: VALIDATION_ERRORS.confirmPasswordRequired })
      .min(1, VALIDATION_ERRORS.confirmPasswordRequired),
  })
  .refine((data) => data.password === data.confirmPassword, {
    path: ['confirmPassword'],
    error: VALIDATION_ERRORS.confirmPasswordMismatch,
  });

/** Forgot-password reset form schema. */
export const forgotPasswordSchema = z.object({
  email: emailRule,
});

export type LoginInput = z.infer<typeof loginSchema>;
export type SignupInput = z.infer<typeof signupSchema>;
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

/** Run any Zod schema and return standardized fieldErrors + optional formError. */
export function runValidator<T>(schema: z.ZodType<T>, data: unknown): ValidationResult<T> {
  const result = schema.safeParse(data);
  if (result.success) return { ok: true, data: result.data };

  const fieldErrors: Record<string, string> = {};
  let formError: string | undefined;

  for (const issue of result.error.issues) {
    const key = issue.path[0];
    if (typeof key === 'string' || typeof key === 'number') {
      const fieldKey = String(key);
      if (!(fieldKey in fieldErrors)) fieldErrors[fieldKey] = issue.message;
    } else if (!formError) {
      formError = issue.message;
    }
  }

  return {
    ok: false,
    fieldErrors,
    formError: formError ?? (Object.keys(fieldErrors).length === 0 ? VALIDATION_ERRORS.formInvalid : undefined),
  };
}
