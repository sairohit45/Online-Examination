/**
 * Centralized Google AdSense configuration & strict route-based ad restriction policy.
 *
 * Manual ad units are strictly gated on:
 *  1) Explicit website approval flag (VITE_ADSENSE_APPROVED === 'true')
 *  2) Non-empty ad unit slot ID (VITE_ADSENSE_BANNER_SLOT or explicit slot prop)
 *  3) Public educational route allowlist + blocklist (no ads on login, exam, coding exam,
 *     student dashboard, private account, admin, or legal pages)
 *  4) User advertising consent preference
 */

export const ADSENSE_CLIENT_ID = (
  (import.meta.env.VITE_ADSENSE_CLIENT_ID as string | undefined)?.trim() ||
  'ca-pub-5986260898884554'
);

export const ADSENSE_BANNER_SLOT = (
  (import.meta.env.VITE_ADSENSE_BANNER_SLOT as string | undefined) ?? ''
).trim();

/**
 * Must remain false until the site is approved ("Ready") in Google AdSense.
 * Prevents rendering <ins class="adsbygoogle"> elements before approval.
 */
export const IS_ADSENSE_APPROVED =
  String(import.meta.env.VITE_ADSENSE_APPROVED ?? '').toLowerCase() === 'true';

/**
 * Explicit allowlist of public educational routes eligible for future ad placements.
 * Student dashboards, private account pages, login, admin, and exam pages are excluded.
 */
export const AD_ALLOWED_ROUTES: readonly string[] = [
  '/',
  '/learn',
  '/learning',
  '/learning/subjects',
  '/learning/labs',
  '/programming',
  '/computer-science',
  '/subjects',
  '/coding-practice',
  '/resources',
  '/interview-preparation',
  '/about',
];

/**
 * Routes and route prefixes where advertisements MUST NEVER appear.
 */
export const AD_BLOCKED_PREFIXES: readonly string[] = [
  '/student',
  '/exam',
  '/direct-exam',
  '/result',
  '/admin',
  '/it-admin',
  '/faculty',
  '/events',
  '/mcq-practice',
  '/playground',
  '/daily-challenge',
  '/search',
  '/progress',
  '/learning/dashboard',
  '/learning/practice',
  '/learning/coding',
  '/learning/search',
  '/privacy-policy',
  '/terms-and-conditions',
  '/disclaimer',
  '/contact',
  '/404',
];

/**
 * Path patterns to configure in Google AdSense -> Auto Ads -> Page exclusions
 * once the site is approved and Auto Ads is enabled.
 */
export const AUTO_ADS_EXCLUDED_PATHS: readonly string[] = [
  '/student*',
  '/exam*',
  '/direct-exam*',
  '/result*',
  '/admin*',
  '/it-admin*',
  '/faculty*',
  '/events*',
  '/mcq-practice*',
  '/playground*',
  '/daily-challenge*',
  '/search*',
  '/progress*',
  '/learning/dashboard*',
  '/learning/practice*',
  '/learning/coding*',
  '/learning/search*',
  '/learning/topic/*/practice*',
  '/learning/topic/*/coding*',
  '/privacy-policy*',
  '/terms-and-conditions*',
  '/disclaimer*',
  '/contact*',
];

function normalizePath(pathname: string): string {
  if (!pathname) return '/';
  const cleaned = pathname.split('?')[0].split('#')[0].replace(/\/+$/, '');
  return cleaned || '/';
}

/**
 * Returns true only if the given route is a permitted public educational route
 * and not covered by any blocked prefix.
 */
export function isAdAllowedOnRoute(pathname: string): boolean {
  const path = normalizePath(pathname);

  const isBlocked = AD_BLOCKED_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`)
  );
  if (isBlocked) {
    return false;
  }

  if (path.startsWith('/learn/') && path.length > '/learn/'.length) {
    return true;
  }

  if (path.startsWith('/subjects/') && path.length > '/subjects/'.length) {
    return true;
  }

  if (path.startsWith('/learning/subject/') && path.length > '/learning/subject/'.length) {
    return true;
  }

  if (path.startsWith('/learning/labs/') && path.length > '/learning/labs/'.length) {
    return true;
  }

  if (
    path.startsWith('/learning/topic/') &&
    path.length > '/learning/topic/'.length &&
    !path.endsWith('/practice') &&
    !path.endsWith('/coding')
  ) {
    return true;
  }

  return AD_ALLOWED_ROUTES.includes(path);
}

/**
 * Central guard checked by AdBanner before mounting any <ins> ad unit.
 */
export function canRenderManualAds(
  pathname: string,
  slotOverride?: string,
  hasAdvertisingConsent = false
): boolean {
  if (!IS_ADSENSE_APPROVED) {
    return false;
  }
  if (!hasAdvertisingConsent) {
    return false;
  }
  const slot = (slotOverride ?? ADSENSE_BANNER_SLOT).trim();
  if (!slot) {
    return false;
  }
  return isAdAllowedOnRoute(pathname);
}
