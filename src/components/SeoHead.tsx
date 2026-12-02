import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { CANONICAL_ORIGIN, SITE_NAME, buildCanonicalUrl } from '@/config/siteConfig';

export interface SeoHeadProps {
  title: string;
  description: string;
  path?: string;
  noIndex?: boolean;
  ogType?: 'website' | 'article';
  structuredData?: Record<string, unknown> | Record<string, unknown>[];
}

function setMetaTag(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonicalLink(href: string) {
  let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!link) {
    link = document.createElement('link');
    link.setAttribute('rel', 'canonical');
    document.head.appendChild(link);
  }
  link.setAttribute('href', href);
}

/**
 * Synchronizes page title, canonical URL, Open Graph, Twitter cards, robots meta,
 * and optional JSON-LD structured data for each React Router view.
 */
export default function SeoHead({
  title,
  description,
  path,
  noIndex = false,
  ogType = 'website',
  structuredData,
}: SeoHeadProps) {
  const { pathname } = useLocation();
  const resolvedPath = path ?? pathname;
  const canonicalUrl = buildCanonicalUrl(resolvedPath);
  const fullTitle = title.includes(SITE_NAME) ? title : `${title} | ${SITE_NAME}`;

  useEffect(() => {
    document.title = fullTitle;
    setCanonicalLink(canonicalUrl);
    setMetaTag('name', 'description', description);
    setMetaTag('name', 'robots', noIndex ? 'noindex, nofollow' : 'index, follow');

    setMetaTag('property', 'og:title', fullTitle);
    setMetaTag('property', 'og:description', description);
    setMetaTag('property', 'og:type', ogType);
    setMetaTag('property', 'og:url', canonicalUrl);
    setMetaTag('property', 'og:image', `${CANONICAL_ORIGIN}/favicon.png`);

    setMetaTag('name', 'twitter:title', fullTitle);
    setMetaTag('name', 'twitter:description', description);
    setMetaTag('name', 'twitter:image', `${CANONICAL_ORIGIN}/favicon.png`);

    const scriptId = 'gnits-seo-jsonld';
    const existingScript = document.getElementById(scriptId);
    if (structuredData) {
      const script = existingScript || document.createElement('script');
      script.id = scriptId;
      script.setAttribute('type', 'application/ld+json');
      script.textContent = JSON.stringify(structuredData);
      if (!existingScript) {
        document.head.appendChild(script);
      }
    } else if (existingScript) {
      existingScript.remove();
    }
  }, [fullTitle, description, canonicalUrl, noIndex, ogType, structuredData]);

  return null;
}

const PRIVATE_NOINDEX_PREFIXES = [
  '/student',
  '/admin',
  '/it-admin',
  '/faculty',
  '/exam',
  '/direct-exam',
  '/result',
  '/events',
  '/search',
  '/progress',
  '/learning/dashboard',
  '/learning/practice',
  '/learning/coding',
  '/learning/search',
];

/**
 * Fallback robots guard mounted inside App so authenticated, exam, login,
 * and event-payment routes always enforce noindex/nofollow even if they do not render SeoHead.
 */
export function PrivateRouteSeoGuard() {
  const { pathname } = useLocation();

  useEffect(() => {
    const isPrivate =
      PRIVATE_NOINDEX_PREFIXES.some(
        (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
      ) ||
      (pathname.startsWith('/learning/topic/') &&
        (pathname.endsWith('/practice') || pathname.endsWith('/coding')));
    if (isPrivate) {
      setMetaTag('name', 'robots', 'noindex, nofollow');
    }
  }, [pathname]);

  return null;
}
