/** Form rules and wording for the account screens (Design Update 03). */
export const MIN_PASSWORD = 8;
export const CODE_DIGITS = 6;
export const CODE_MINUTES = 10;
export const RESEND_SECONDS = 30;

export const MSG = {
  email: 'Check the email address.',
  short: 'Use at least 8 characters for the password.',
  login: 'That email and password don\u2019t match.',
  fewDigits: 'Enter all 6 digits.',
  wrongCode: 'That code isn\u2019t right. Try again.',
  oldCode: 'That code has expired. Send a new one.',
  tooMany: 'Too many tries. Wait a minute and try again.',
  offline: 'You\u2019re offline. Connect and try again.',
  weak: 'That password is too easy to guess. Try another.',
  samePassword: 'That\u2019s your current password. Pick a new one.',
  mail: 'We couldn\u2019t send that email. Try again in a while.',
  google: 'Google isn\u2019t available yet. Use your email for now.',
  other: 'Something went wrong. Try again.',
} as const;

export const emailOk = (s: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(s.trim());

/** 0 empty, 1 too short, 2 fine, 3 strong. Only the 8-character minimum is enforced. */
export function strength(pw: string): { bars: 0 | 1 | 2 | 3; text: string } {
  const n = pw.length;
  if (n === 0) return { bars: 0, text: 'Use at least 8 characters.' };
  if (n < MIN_PASSWORD) return { bars: 1, text: `${MIN_PASSWORD - n} more to go.` };
  if (n >= 12 || /[^a-zA-Z]/.test(pw)) return { bars: 3, text: 'Strong. Bittu approves.' };
  return { bars: 2, text: 'Good. A number makes it stronger.' };
}

/** Turns a Supabase error into something a person can act on. */
export function explain(e: { code?: string; status?: number; name?: string; message?: string } | null | undefined): string {
  if (!e) return MSG.other;
  if (e.name === 'AuthRetryableFetchError' && !e.status) return MSG.offline;
  if (/network request failed|failed to fetch|load failed/i.test(e.message ?? '')) return MSG.offline;
  switch (e.code) {
    case 'invalid_credentials':
      return MSG.login;
    case 'validation_failed':
    case 'email_address_invalid':
      return MSG.email;
    case 'weak_password':
      return MSG.weak;
    case 'same_password':
      return MSG.samePassword;
    case 'otp_expired':
      return MSG.wrongCode;
    case 'email_address_not_authorized':
      return MSG.mail;
  }
  // the whole project's hourly email limit, not this person's tries
  if (/email rate limit exceeded/i.test(e.message ?? '')) return MSG.mail;
  if (e.status === 429) return MSG.tooMany;
  if (/sending .*(email|mail)/i.test(e.message ?? '')) return MSG.mail;
  return MSG.other;
}
