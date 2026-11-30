/**
 * Centralized Google AdSense configuration & route-based ad restriction policy.
 *
 * Manual ad units are strictly gated on:
 *  1) Explicit website approval flag (VITE_ADSENSE_APPROVED === 'true')
 *  2) Non-empty ad unit slot ID (VITE_ADSENSE_BANNER_SLOT or explicit slot prop)
 *  3) Route-level allowlist + blocklist checks (enforced before DOM mount, not via CSS)
 */

export const ADSENSE_CLIENT_ID = 'ca-pub-5986260898884554';

export const ADSENSE_BANNER_SLOT = (
  (import.meta.env.VITE_ADSENSE_BANNER_SLOT as string | undefined) ?? ''
).trim();

/**
 * Must remain false until https://gnitsquizexams.vercel.app is approved ("Ready") in Google AdSense.
 * Prevents rendering <ins class="adsbygoogle"> elements before approval.
 */
export const IS_ADSENSE_APPROVED =
  String(import.meta.env.VITE_ADSENSE_APPROVED ?? '').toLowerCase() === 'true';

/**
 * Explicit allowlist of routes eligible for non-intrusive educational ad placements.
 */
export const AD_ALLOWED_ROUTES: readonly string[] = [
  '/',
  '/about',
  '/student/dashboard',
  '/student/question-bank',
  '/student/coding-practice',
];

/**
 * Routes and route prefixes where advertisements MUST NEVER appear:
 * - Active exams, exam launch/details, and official exam result/submission screens
 * - Coding exams and active coding workspace screens
 * - Authentication, registration, and payment/event registration screens
 * - Admin & IT Admin dashboards and management screens
 * - Legal & contact pages
 */
export const AD_BLOCKED_PREFIXES: readonly string[] = [
  '/exam',
  '/direct-exam',
  '/result',
  '/student/login',
  '/student/register',
  '/student/available-exams',
  '/student/coding-exams',
  '/student/coding-practice/active',
  '/admin',
  '/it-admin',
  '/events',
  '/privacy-policy',
  '/terms-and-conditions',
  '/contact',
];

/**
 * Path patterns to configure in Google AdSense -> Auto Ads -> Page exclusions
 * once the site is approved and Auto Ads is turned on.
 */
export const AUTO_ADS_EXCLUDED_PATHS: readonly string[] = [
  '/exam*',
  '/direct-exam*',
  '/result*',
  '/student/login*',
  '/student/register*',
  '/student/available-exams*',
  '/student/coding-exams*',
  '/student/coding-practice/active*',
  '/admin*',
  '/it-admin*',
  '/events*',
];

function normalizePath(pathname: string): string {
  if (!pathname) return '/';
  const cleaned = pathname.split('?')[0].split('#')[0].replace(/\/+$/, '');
  return cleaned || '/';
}

/**
 * Returns true only if the given route is explicitly allowed and not blocked.
 */
export function isAdAllowedOnRoute(pathname: string): boolean {
  const path = normalizePath(pathname);

  const isBlocked = AD_BLOCKED_PREFIXES.some(
    (prefix) => path === prefix || path.startsWith(`${prefix}/`)
  );
  if (isBlocked) {
    return false;
  }

  return AD_ALLOWED_ROUTES.includes(path);
}

/**
 * Central guard checked by AdBanner before mounting any <ins> ad unit.
 */
export function canRenderManualAds(pathname: string, slotOverride?: string): boolean {
  if (!IS_ADSENSE_APPROVED) {
    return false;
  }
  const slot = (slotOverride ?? ADSENSE_BANNER_SLOT).trim();
  if (!slot) {
    return false;
  }
  return isAdAllowedOnRoute(pathname);
}
