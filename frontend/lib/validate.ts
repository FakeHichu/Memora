/** Each returns a message to show, or null when the value is fine. */
export const emailError = (value: string) =>
  /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) ? null : 'Enter a valid email address';

export const passwordError = (value: string, min: number) =>
  value.length >= min ? null : `Use at least ${min} characters`;

export const nameError = (value: string) => (value.trim().length >= 2 ? null : 'Enter your name');

/** Turns sign-in errors into something a person can act on. */
export function authErrorMessage(message: string): string {
  if (/invalid login credentials/i.test(message)) return 'That email and password do not match.';
  if (/email not confirmed/i.test(message)) return 'Confirm your email first. The link is in your inbox.';
  if (/already registered/i.test(message)) return 'This email already has an account. Sign in instead.';
  if (/fetch|network|resolve host|UnknownHost|hostname/i.test(message)) {
    return 'Could not reach the sign-in service. Check your connection and try again.';
  }
  return message;
}
