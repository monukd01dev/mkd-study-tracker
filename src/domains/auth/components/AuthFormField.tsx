/**
 * Accessible auth form field with optional password visibility toggle
 * and inline validation message (zero hardcoded copy).
 */

import { AnimatePresence, m, useReducedMotion } from 'framer-motion';
import { Eye, EyeOff } from 'lucide-react';
import { AUTH_ACTIONS_COPY } from '../config/authCopy';
import { getErrorMotion } from '../config/authMotion';

interface AuthFormFieldProps {
  readonly id: string;
  readonly label: string;
  readonly type: 'text' | 'email' | 'password';
  readonly value: string;
  readonly placeholder: string;
  readonly autoComplete?: string;
  readonly error?: string;
  readonly disabled?: boolean;
  readonly showPasswordToggle?: boolean;
  readonly isPasswordVisible?: boolean;
  readonly onTogglePassword?: () => void;
  readonly onChange: (value: string) => void;
}

export function AuthFormField({
  id, label, type, value, placeholder, autoComplete, error, disabled = false,
  showPasswordToggle = false, isPasswordVisible = false, onTogglePassword, onChange,
}: AuthFormFieldProps) {
  const reduceMotion = useReducedMotion();
  const inputType = showPasswordToggle ? (isPasswordVisible ? 'text' : 'password') : type;
  const errId = `${id}-error`;

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="heading-ink block text-xs font-semibold">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          type={inputType}
          value={value}
          placeholder={placeholder}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errId : undefined}
          onChange={(e) => onChange(e.target.value)}
          className={`input min-h-10 text-sm disabled:opacity-55 ${showPasswordToggle ? 'pr-11' : ''}`}
          style={error ? { borderColor: 'var(--oled-danger)' } : undefined}
        />
        {showPasswordToggle && onTogglePassword && (
          <button
            type="button"
            disabled={disabled}
            onClick={onTogglePassword}
            aria-label={isPasswordVisible ? AUTH_ACTIONS_COPY.hidePassword : AUTH_ACTIONS_COPY.showPassword}
            className="absolute right-1.5 top-1/2 flex h-8 w-8 -translate-y-1/2 cursor-pointer items-center justify-center rounded-md text-shy hover:bg-[var(--bg-mist-hover)] hover:text-[var(--text-primary)] disabled:opacity-50"
          >
            {isPasswordVisible ? <EyeOff className="h-4 w-4" aria-hidden="true" /> : <Eye className="h-4 w-4" aria-hidden="true" />}
          </button>
        )}
      </div>
      <AnimatePresence initial={false}>
        {error && (
          <m.p id={errId} role="alert" {...getErrorMotion(reduceMotion)} className="text-xs font-medium" style={{ color: 'var(--oled-danger)' }}>
            {error}
          </m.p>
        )}
      </AnimatePresence>
    </div>
  );
}
