import * as WebBrowser from 'expo-web-browser';
import { Platform } from 'react-native';
import { useApp } from '../store';
import { accountsReady, alone, googleReady, guest, supabase } from './client';
import { CODE_DIGITS, CODE_MINUTES, emailOk, explain, MIN_PASSWORD, MSG, RESEND_SECONDS } from './rules';
import { useAccount } from './store';
import { attach, syncNow } from './sync';

/** undefined = it worked; otherwise the message to show. */
type Problem = string | undefined;
type Next = { error: string } | { to: '/home' | '/setup' } | { cancelled: true };

const SITE = Platform.OS === 'web' ? window.location.origin : 'https://kharcha-topaz.vercel.app';

/** Runs a request, turning anything unexpected into a readable message. */
async function safely<T>(f: () => Promise<T>): Promise<T | { error: string }> {
  if (!accountsReady) return { error: MSG.other };
  try {
    return await alone(f);
  } catch (e) {
    return { error: explain(e as Error) };
  }
}

const ready = (): { to: '/home' | '/setup' } => ({ to: useApp.getState().onboarded ? '/home' : '/setup' });

async function enter(userId: string, how: 'signup' | 'login'): Promise<Next> {
  let ok = false;
  try {
    ok = await attach(userId, how);
  } finally {
    // Backed out, or the account's data couldn't be read: nothing on this phone changes.
    if (!ok) await supabase.auth.signOut({ scope: 'local' });
  }
  return ok ? ready() : { cancelled: true };
}

/** Adds an email to this phone's guest user, which keeps its ID. Sends the 6-digit code. */
async function sendCode(email: string): Promise<{ error: string } | { taken: boolean }> {
  const { data } = await supabase.auth.getSession();
  if (!data.session?.user.is_anonymous) await guest();
  const { error } = await supabase.auth.updateUser({ email });
  if (!error) return { taken: false };
  if (error.code !== 'email_exists') return { error: explain(error) };
  // Tell the owner by email, and show the usual screen so nobody can check who uses Kharcha.
  supabase.auth.signInWithOtp({ email, options: { shouldCreateUser: false } }).catch(() => {});
  return { taken: true };
}

export async function startSignUp(rawEmail: string, password: string): Promise<Problem> {
  const email = rawEmail.trim();
  if (!emailOk(email)) return MSG.email;
  if (password.length < MIN_PASSWORD) return MSG.short;
  const p = useAccount.getState().pending;
  // Coming back within 30 seconds with the same email: the code already sent still works.
  if (p?.email === email && Date.now() - p.sentAt < RESEND_SECONDS * 1000) {
    useAccount.setState({ pending: { ...p, password } });
    return;
  }
  const r = await safely(() => sendCode(email));
  if ('error' in r) return r.error;
  useAccount.setState({ pending: { email, password, sentAt: Date.now(), taken: r.taken } });
}

export async function resendCode(): Promise<Problem> {
  const p = useAccount.getState().pending;
  if (!p) return MSG.other;
  const r = await safely(() => sendCode(p.email));
  if ('error' in r) return r.error;
  useAccount.setState({ pending: { ...p, sentAt: Date.now(), taken: r.taken } });
}

export function confirmCode(code: string): Promise<Next> {
  return safely<Next>(async () => {
    const p = useAccount.getState().pending;
    if (!p) return { error: MSG.oldCode };
    if (code.length < CODE_DIGITS) return { error: MSG.fewDigits };
    if (Date.now() - p.sentAt > CODE_MINUTES * 60_000) return { error: MSG.oldCode };
    if (p.taken) return { error: MSG.wrongCode };
    const { data, error } = await supabase.auth.verifyOtp({ email: p.email, token: code, type: 'email_change' });
    // Already confirmed, but saving the password failed last time: just save it now.
    const current = error ? (await supabase.auth.getSession()).data.session?.user : data.user;
    if (error && !(current?.email === p.email && !current.is_anonymous)) return { error: explain(error) };
    if (!current) return { error: MSG.other };
    const saved = await supabase.auth.updateUser({ password: p.password });
    if (saved.error && saved.error.code !== 'same_password') return { error: explain(saved.error) };
    const next = await enter(current.id, 'signup');
    if ('to' in next) useAccount.setState({ pending: undefined });
    return next;
  });
}

export function logIn(rawEmail: string, password: string): Promise<Next> {
  return safely<Next>(async () => {
    const email = rawEmail.trim();
    if (!emailOk(email)) return { error: MSG.email };
    if (!password) return { error: MSG.login };
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) return { error: explain(error) };
    return enter(data.user.id, 'login');
  });
}

export async function sendReset(rawEmail: string): Promise<Problem> {
  const email = rawEmail.trim();
  if (!emailOk(email)) return MSG.email;
  const r = await safely(() => supabase.auth.resetPasswordForEmail(email, { redirectTo: `${SITE}/new-password` }));
  // Whether or not the account exists, the answer is the same.
  return r.error ? (typeof r.error === 'string' ? r.error : explain(r.error)) : undefined;
}

/** The link that has already been checked, in case saving the password needs a second try. */
let openedLink: string | undefined;

/** The link is only used up when a password is saved, so just opening it (or an email scanner doing so) is harmless. */
export function saveNewPassword(tokenHash: string, password: string): Promise<Next | { dead: true }> {
  return safely<Next | { dead: true }>(async () => {
    if (password.length < MIN_PASSWORD) return { error: MSG.short };
    if (openedLink !== tokenHash) {
      const link = await supabase.auth.verifyOtp({ token_hash: tokenHash, type: 'recovery' });
      if (link.error) {
        const msg = explain(link.error);
        return msg === MSG.offline || msg === MSG.tooMany ? { error: msg } : { dead: true };
      }
      openedLink = tokenHash;
    }
    const { data, error } = await supabase.auth.updateUser({ password });
    if (error) return { error: explain(error) };
    openedLink = undefined;
    await supabase.auth.signOut({ scope: 'others' });
    return enter(data.user.id, 'login');
  });
}

/** Google. In a browser this leaves the page and comes back to /auth. */
export function withGoogle(): Promise<Next> {
  return safely<Next>(async () => {
    if (!(await googleReady())) return { error: MSG.google };
    const web = Platform.OS === 'web';
    const redirectTo = web ? `${SITE}/auth` : 'kharcha://auth';
    const { data, error } = await supabase.auth.signInWithOAuth({ provider: 'google', options: { redirectTo, skipBrowserRedirect: !web } });
    if (error) return { error: explain(error) };
    if (web) return { cancelled: true };
    const r = await WebBrowser.openAuthSessionAsync(data.url!, redirectTo);
    if (r.type !== 'success') return { cancelled: true };
    return finishGoogle(new URL(r.url).searchParams.get('code'));
  });
}

export function finishGoogle(code: string | null): Promise<Next> {
  return safely<Next>(async () => {
    if (!code) return { error: MSG.other };
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (error) return { error: explain(error) };
    const u = data.user;
    // First time with Google: a new account, so there is nothing to choose between.
    const isNew = Math.abs(Date.parse(u.last_sign_in_at ?? '') - Date.parse(u.created_at)) < 10_000;
    return enter(u.id, isNew ? 'signup' : 'login');
  });
}

/** This phone keeps its data; it just stops backing up. Anything not sent yet goes first. */
export async function logOut(): Promise<Problem> {
  const r = await safely(async () => {
    await syncNow();
    const { error } = await supabase.auth.signOut({ scope: 'local' });
    return { error: error ? explain(error) : undefined };
  });
  return r.error;
}
