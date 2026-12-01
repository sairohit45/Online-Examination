/**
 * Central site identity & canonical domain configuration for GNITS Portal.
 */

export const SITE_NAME = 'GNITS Portal';
export const SITE_FULL_NAME = 'GNITS Portal – Online Examination & Learning Platform';

/**
 * Primary production canonical domain.
 * Secondary apex domain (https://gnitsquizexams.in) and Vercel URL remain supported
 * for redirects and CORS without duplicating SEO canonicals.
 */
export const CANONICAL_ORIGIN = (
  (import.meta.env.VITE_SITE_URL as string | undefined)?.trim() ||
  'https://www.gnitsquizexams.in'
).replace(/\/+$/, '');

export const SECONDARY_ORIGIN = 'https://gnitsquizexams.in';
export const VERCEL_ORIGIN = 'https://gnitsquizexams.vercel.app';

export const SUPPORT_EMAIL = 'sairohit4531@gmail.com';
export const SUPPORT_PHONE = '+91 8142445315';

export function buildCanonicalUrl(pathname: string): string {
  const cleanPath = pathname === '/' ? '/' : `/${pathname.replace(/^\/+|\/+$/g, '')}`;
  return `${CANONICAL_ORIGIN}${cleanPath}`;
}
