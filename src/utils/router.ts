import { getCityBySlug } from '../data/cities';
import { resolveDomainFromHost } from './domains';

export type RouteType =
  | 'home'
  | 'os'
  | 'company'
  | 'developers'
  | 'company-technology'
  | 'company-vision'
  | 'company-platform'
  | 'company-property-dna'
  | 'company-tenant-os'
  | 'company-landlord-os'
  | 'company-onlo'
  | 'company-payments'
  | 'company-about'
  | 'company-contact'
  | 'city'
  | 'listing-detail'
  | 'leave-your-lease'
  | 'list'
  | 'saved'
  | 'messages'
  | 'account'
  | 'place'
  | 'approvals'
  | 'notifications'
  | 'email-preferences'
  | 'rewards'
  | 'services'
  | 'sign-in'
  | 'sign-up'
  | 'help'
  | 'how-it-works'
  | 'savings-calculator'
  | 'meldunek-guide'
  | 'safety-guide'
  | 'cesja-template'
  | 'terms'
  | 'privacy'
  | 'cookies'
  | 'company-terms'
  | 'company-privacy'
  | 'company-cookies';

export function isCompanyRouteType(type: RouteType | string): boolean {
  return type === 'company' || type === 'developers' || type.startsWith('company-');
}

export interface ParsedRoute {
  type: RouteType;
  locale: 'en' | 'pl';
  citySlug?: string;
  cityName?: string;
  listingId?: string;
  listingSlug?: string;
  helpArticle?: string;
  path: string;
  searchParams: URLSearchParams;
}

function slugify(text: string): string {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 50);
}

/**
 * Parses real pathname and search query, handling hash redirects seamlessly
 */
export function parseRoute(
  pathname: string = window.location.pathname,
  hash: string = window.location.hash,
  search: string = window.location.search,
  hostname: string = typeof window !== 'undefined' ? window.location.hostname : '',
): ParsedRoute {
  // If an old hash route is present (e.g. #/krakow/rooms, #/saved, #/listing/rel-01), redirect to clean path
  // CRITICAL: NEVER intercept or rewrite Clerk internal auth hashes (#/factor-one, #/factor-two, #/sso-callback, #/verify)
  if (hash && hash.startsWith('#/')) {
    const rawHash = hash.replace(/^#\/?/, '').trim();
    const isClerkAuth = rawHash.startsWith('factor-') || 
                        rawHash.startsWith('sso-callback') || 
                        rawHash.startsWith('verify') || 
                        rawHash.startsWith('sign-in') || 
                        rawHash.startsWith('sign-up') ||
                        rawHash.startsWith('sign_in') || 
                        rawHash.startsWith('sign_up') || 
                        rawHash.startsWith('create') ||
                        rawHash.startsWith('step') ||
                        rawHash.startsWith('reset-password') ||
                        rawHash.includes('strategy') ||
                        rawHash.includes('clerk');
    if (rawHash && !isClerkAuth) {
      const targetPath = '/' + rawHash;
      try {
        window.history.replaceState({}, '', targetPath + search);
        pathname = targetPath;
      } catch (e) {
        pathname = targetPath;
      }
    }
  }

  const searchParams = new URLSearchParams(search);
  const segments = pathname.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);

  let locale: 'en' | 'pl' = 'en';
  if (segments[0] === 'pl') {
    locale = 'pl';
    segments.shift();
  }

  const first = (segments[0] || '').toLowerCase();
  const second = (segments[1] || '').toLowerCase();

  // If browser got stuck on an orphaned Clerk factor path (/factor-one, /factor-two) from previous redirects:
  if (first.startsWith('factor-') || first === 'sso-callback') {
    try {
      window.history.replaceState({}, '', (locale === 'pl' ? '/pl' : '/') + (search || ''));
      pathname = locale === 'pl' ? '/pl' : '/';
    } catch (e) {}
    return { type: 'home', locale, path: pathname, searchParams };
  }

  const hostDomain = resolveDomainFromHost(hostname);

  // Root / or /pl (supports dedicated hostnames relok8.io and relok8.tech)
  if (!first) {
    if (hostDomain === 'io') return { type: 'os', locale, path: pathname, searchParams };
    if (hostDomain === 'tech') return { type: 'company', locale, path: pathname, searchParams };
    return { type: 'home', locale, path: pathname, searchParams };
  }

  // Corporate site (relok8.tech): works under /company/* in unified dev/online host AND at root paths on relok8.tech
  const matchCompanySubroute = (sub1: string, sub2: string): RouteType | null => {
    if (!sub1) return 'company';
    if (sub1 === 'vision') return 'company-vision';
    if (sub1 === 'platform') {
      if (!sub2) return 'company-platform';
      if (sub2 === 'property-dna') return 'company-property-dna';
      if (sub2 === 'tenant-os') return 'company-tenant-os';
      if (sub2 === 'landlord-os') return 'company-landlord-os';
      if (sub2 === 'onlo') return 'company-onlo';
      if (sub2 === 'payments') return 'company-payments';
      return 'company-platform';
    }
    // Keep old links working: Technology now lives in the platform overview.
    if (sub1 === 'technology') return 'company-technology';
    if (sub1 === 'about') return 'company-about';
    if (sub1 === 'contact') return 'company-contact';
    if (sub1 === 'tenancy') return 'company-tenant-os';
    if (sub1 === 'legal') {
      if (sub2 === 'terms') return 'company-terms';
      if (sub2 === 'privacy') return 'company-privacy';
      if (sub2 === 'cookies') return 'company-cookies';
    }
    return null;
  };

  if (first === 'company') {
    const matched = matchCompanySubroute(second, (segments[2] || '').toLowerCase());
    return { type: matched || 'company', locale, path: pathname, searchParams };
  }

  if (hostDomain === 'tech' && ['vision', 'platform', 'technology', 'about', 'contact', 'tenancy', 'legal'].includes(first)) {
    const matched = matchCompanySubroute(first, second);
    if (matched) return { type: matched, locale, path: pathname, searchParams };
  }

  // Relok8 OS (relok8.io) routes
  if (first === 'os' || first === 'io') {
    return { type: 'os', locale, path: pathname, searchParams };
  }
  if (first === 'developers' || first === 'developer' || first === 'tech' || first === 'api-docs') {
    return { type: 'developers', locale, path: pathname, searchParams };
  }

  if (first === 'landlord' && (second === 'sign-in' || second === 'sign-up')) {
    return { type: second, locale, path: pathname, searchParams };
  }

  // Authentication deep links (/sign-up, /sign-in, /login, /register)
  if (first === 'sign-up' || first === 'signup' || first === 'register') {
    return { type: 'sign-up', locale, path: pathname, searchParams };
  }
  if (first === 'sign-in' || first === 'signin' || first === 'login' || first === 'log-in') {
    return { type: 'sign-in', locale, path: pathname, searchParams };
  }

  // Saved
  if (first === 'saved' || first === 'saved-apartments' || first === 'favorites') {
    return { type: 'saved', locale, path: pathname, searchParams };
  }

  // Listing detail: /listing/{id} or /listing/{id}-{slug}
  if (first === 'listing' || first === 'room') {
    const rawIdSegment = segments[1] || '';
    // Format could be rel-waw-01 or rel-waw-01-studio-in-upper-mokotow
    // Look for standard ID pattern or split by first 3 parts (rel-city-num)
    const match = rawIdSegment.match(/^(rel-[a-z]{3}-\d+)(?:-(.*))?$/i);
    const listingId = match ? match[1] : rawIdSegment.split('-')[0];
    const listingSlug = match && match[2] ? match[2] : '';

    return {
      type: 'listing-detail',
      locale,
      listingId: listingId || rawIdSegment,
      listingSlug,
      path: pathname,
      searchParams
    };
  }

  // List your place
  if (first === 'list' || first === 'list-your-place' || first === 'list-a-room' || first === 'list-room') {
    return { type: 'list', locale, path: pathname, searchParams };
  }

  // Leave your lease
  if (first === 'leave-your-lease' || first === 'leave-lease') {
    return { type: 'leave-your-lease', locale, path: pathname, searchParams };
  }

  // Preserve old bookmarks.
  if (first === 'dashboard' || first === 'landlord' || first === 'landlord-dashboard') {
    return { type: 'place', locale, path: pathname, searchParams };
  }

  // User Account
  if (first === 'account' || first === 'my-account' || first === 'profile') {
    return { type: 'account', locale, path: pathname, searchParams };
  }

  // Tenant / Landlord Place Page
  if (first === 'place' || first === 'my-place' || first === 'my-listings') {
    return { type: 'place', locale, path: pathname, searchParams };
  }

  if (first === 'approvals' || first === 'landlord-approvals' || first === 'approval-inbox') {
    return { type: 'approvals', locale, path: pathname, searchParams };
  }

  // Messages Inbox
  if (first === 'messages' || first === 'inbox' || first === 'my-applications') {
    return { type: 'messages', locale, path: pathname, searchParams };
  }

  // Notifications Page
  if (first === 'notifications') {
    return { type: 'notifications', locale, path: pathname, searchParams };
  }

  if (first === 'email-preferences' || first === 'email-settings') {
    return { type: 'email-preferences', locale, path: pathname, searchParams };
  }

  // Rewards & Insurance
  if (first === 'rewards' || first === 'insurance') {
    return { type: 'rewards', locale, path: pathname, searchParams };
  }

  // Enrollments & Study Arrival
  if (first === 'services' || first === 'enrollments' || first === 'universities') {
    return { type: 'services', locale, path: pathname, searchParams };
  }

  // How it works / About
  if (first === 'how-it-works' || first === 'about' || first === 'about-us') {
    return { type: 'how-it-works', locale, path: pathname, searchParams };
  }

  // Savings calculator
  if (first === 'savings-calculator' || first === 'calculator') {
    return { type: 'savings-calculator', locale, path: pathname, searchParams };
  }

  // Help & articles: /help or /help/{article}
  if (first === 'help' || first === 'faq') {
    return {
      type: 'help',
      locale,
      helpArticle: segments[1],
      path: pathname,
      searchParams
    };
  }

  // Meldunek guide
  if (first === 'meldunek-guide' || first === 'meldunek' || first === 'address-registration') {
    return { type: 'meldunek-guide', locale, path: pathname, searchParams };
  }

  // Safety guide
  if (first === 'safety' || first === 'safety-tips' || first === 'safety-guide') {
    return { type: 'safety-guide', locale, path: pathname, searchParams };
  }

  // Cesja template
  if (first === 'cesja-template' || first === 'contract-template' || first === 'lease-takeover-template') {
    return { type: 'cesja-template', locale, path: pathname, searchParams };
  }

  // Legal
  if (first === 'legal') {
    if (second === 'terms') return { type: hostDomain === 'tech' ? 'company-terms' : 'terms', locale, path: pathname, searchParams };
    if (second === 'privacy') return { type: hostDomain === 'tech' ? 'company-privacy' : 'privacy', locale, path: pathname, searchParams };
    if (second === 'cookies') return { type: hostDomain === 'tech' ? 'company-cookies' : 'cookies', locale, path: pathname, searchParams };
  }
  if (first === 'terms') return { type: 'terms', locale, path: pathname, searchParams };
  if (first === 'privacy') return { type: 'privacy', locale, path: pathname, searchParams };
  if (first === 'cookies') return { type: 'cookies', locale, path: pathname, searchParams };

  // City pages: /{city}/rooms or /{city}
  const cityMatch = getCityBySlug(first);
  if (cityMatch) {
    return {
      type: 'city',
      locale,
      citySlug: cityMatch.slug,
      cityName: cityMatch.name,
      path: pathname,
      searchParams
    };
  }

  return { type: 'home', locale, path: pathname, searchParams };
}

export function navigateTo(path: string, searchParams?: URLSearchParams | Record<string, string>) {
  let finalPath = path.startsWith('/') ? path : '/' + path;
  if (searchParams) {
    const params = searchParams instanceof URLSearchParams ? searchParams : new URLSearchParams(searchParams);
    const queryString = params.toString();
    if (queryString) {
      finalPath += (finalPath.includes('?') ? '&' : '?') + queryString;
    }
  }
  // Mark SPA entries so a listing opened directly from an external link does not
  // send the visitor back to an unrelated site when they press “Back”.
  window.history.pushState({ relok8Route: true }, '', finalPath);
  window.dispatchEvent(new PopStateEvent('popstate'));
}

export function navigateToCity(citySlug: string, locale?: string, searchParams?: Record<string, string>) {
  const prefix = locale === 'pl' ? '/pl' : '';
  const city = getCityBySlug(citySlug);
  const slug = city ? city.slug : citySlug.toLowerCase();
  navigateTo(`${prefix}/${slug}/rooms`, searchParams);
}

export function navigateToListing(listingId: string, title?: string, locale?: string, query?: Record<string, string>) {
  const prefix = locale === 'pl' ? '/pl' : '';
  const slugPart = title ? `-${slugify(title)}` : '';
  navigateTo(`${prefix}/listing/${listingId}${slugPart}`, query);
}

export function switchLocale(newLocale: 'en' | 'pl') {
  // Replace or add /pl prefix while keeping same page & query params
  const segments = window.location.pathname.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  if (segments[0] === 'pl') {
    segments.shift();
  }
  if (newLocale === 'pl') {
    segments.unshift('pl');
  }
  const newPath = '/' + segments.join('/');
  const search = window.location.search;
  window.history.pushState({}, '', newPath + search);
  window.dispatchEvent(new PopStateEvent('popstate'));
}
