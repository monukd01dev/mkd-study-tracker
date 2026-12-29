/**
 * Centralized frozen copy for Firebase Auth flows, Account card, and Sync Modes.
 * Zero hardcoded user-facing strings should live inside auth logic or schemas.
 */

export const SYNC_MODE_COPY = Object.freeze({
  local: Object.freeze({
    id: 'local', label: 'Local Only',
    description: 'Store everything privately in this browser with zero network calls.',
  }),
  gist: Object.freeze({
    id: 'gist', label: 'GitHub Gist (BYOK)',
    description: 'Sync manually using your own private GitHub Gist and personal token.',
  }),
  firebase: Object.freeze({
    id: 'firebase', label: 'Cloud Account (Firebase)',
    description: 'Sign in with email or Google for on-click cloud backup across devices.',
  }),
});

export const AUTH_FIELD_COPY = Object.freeze({
  displayName: Object.freeze({ label: 'Display Name', placeholder: 'e.g. Aarav Sharma' }),
  email: Object.freeze({ label: 'Email Address', placeholder: 'you@example.com' }),
  password: Object.freeze({ label: 'Password', placeholder: 'Minimum 8 characters' }),
  confirmPassword: Object.freeze({ label: 'Confirm Password', placeholder: 'Re-enter your password' }),
});

export const AUTH_VIEW_COPY = Object.freeze({
  login: Object.freeze({
    tabLabel: 'Sign In',
    title: 'Sign In',
    subtitle: 'Access your Cloud Account for manual cross-device sync.',
    submitLabel: 'Sign In',
    submittingLabel: 'Signing in...',
    switchPrompt: 'New here?',
    switchAction: 'Create an account',
    forgotAction: 'Forgot password?',
    successMessage: 'Signed in successfully.',
  }),
  signup: Object.freeze({
    tabLabel: 'Sign Up',
    title: 'Create Account',
    subtitle: 'Set up a Cloud Account to back up your tracker on demand.',
    submitLabel: 'Create Account',
    submittingLabel: 'Creating account...',
    switchPrompt: 'Already have an account?',
    switchAction: 'Sign in',
    successMessage: 'Account created successfully.',
  }),
  forgot: Object.freeze({
    tabLabel: 'Reset',
    title: 'Reset Password',
    subtitle: 'Enter your email address and we will send you a password reset link.',
    submitLabel: 'Send Reset Link',
    submittingLabel: 'Sending link...',
    switchPrompt: 'Remembered your password?',
    switchAction: 'Back to sign in',
    successMessage: 'Password reset link sent. Check your inbox and spam folder.',
  }),
});

export const AUTH_ACTIONS_COPY = Object.freeze({
  continueWithGoogle: 'Continue with Google',
  signingInWithGoogle: 'Opening Google sign-in...',
  sendResetLink: 'Send Reset Link',
  signOut: 'Sign Out',
  signingOut: 'Signing out...',
  signInOrCreate: 'Sign In / Create Account',
  dividerOr: 'or',
  cancel: 'Cancel',
  close: 'Close',
  retry: 'Try Again',
  openAccount: 'Manage Account',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
  modalAriaLabel: 'Cloud Account authentication',
  tabsAriaLabel: 'Authentication mode',
});

export const AUTH_ACCOUNT_COPY = Object.freeze({
  title: 'Cloud Account',
  subtitle: 'Firebase Authentication with manual on-click Firestore sync.',
  signedInAs: 'Signed in as',
  guestStatus: 'Not signed in',
  guestSubtitle: 'Sign in with email or Google to unlock manual cloud sync.',
  syncReady: 'Cloud Account ready for manual sync.',
  providerGoogle: 'Google',
  providerEmail: 'Email',
  headerSignInLabel: 'Sign in to Cloud Account',
  headerAccountLabel: 'Open Cloud Account settings',
  avatarFallback: 'U',
  signOutConfirm: 'Sign out of your Cloud Account on this device?',
  signOutSuccess: 'Signed out successfully.',
  notConfiguredTitle: 'Firebase Not Configured',
  notConfiguredBody: 'Add VITE_FIREBASE_* keys to .env.local to enable Cloud Account sync. Local Only and GitHub Gist modes remain active.',
});

export const AUTH_COPY = Object.freeze({
  syncModes: SYNC_MODE_COPY,
  fields: AUTH_FIELD_COPY,
  views: AUTH_VIEW_COPY,
  actions: AUTH_ACTIONS_COPY,
  account: AUTH_ACCOUNT_COPY,
});
