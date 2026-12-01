/**
 * Central site identity & canonical domain configuration for GNITS Portal.
 */

export const SITE_NAME = 'GNITS Portal';
export const SITE_FULL_NAME = 'GNITS Portal – Online Examination & Learning System';

/**
 * Preferred canonical production domain (custom domain).
 * Can be overridden via VITE_SITE_URL when staging locally.
 */
export const CANONICAL_ORIGIN = (
  (import.meta.env.VITE_SITE_URL as string | undefined)?.trim() ||
  'https://gnitsquizexams.in'
).replace(/\/+$/, '');

export const VERCEL_ORIGIN = 'https://gnitsquizexams.vercel.app';

export const SUPPORT_EMAIL = 'sairohit4531@gmail.com';
export const SUPPORT_PHONE = '+91 8142445315';

export function buildCanonicalUrl(pathname: string): string {
  const cleanPath = pathname === '/' ? '/' : `/${pathname.replace(/^\/+|\/+$/g, '')}`;
  return `${CANONICAL_ORIGIN}${cleanPath}`;
}
