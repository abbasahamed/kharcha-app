export const CODE_LENGTH = 6;

/** Typed input → uppercase, alphanumeric only, max 6. */
export const cleanCode = (s: string) => s.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH);

/** QR codes and share links open the web app, so friends can join from any phone, with or without the Android app. */
export const JOIN_LINK_BASE = typeof document === 'undefined' ? 'https://kharcha-topaz.vercel.app/j/' : `${window.location.origin}/j/`;
export const joinLink = (code: string) => JOIN_LINK_BASE + code;

/** Accepts `kharcha://j/CODE`, `https://any.host/j/CODE`, or a bare code. */
export function codeFromScan(data: string): string | null {
  const m = data.trim().match(/\/j\/([A-Za-z0-9]{6})(?:[/?#].*)?$/);
  if (m) return m[1].toUpperCase();
  const bare = data.trim().toUpperCase();
  if (/^[A-Z0-9]{6}$/.test(bare)) return bare;
  return null;
}
