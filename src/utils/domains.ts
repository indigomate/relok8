export type Relok8Domain = 'online' | 'io' | 'tech';
export type Relok8SiteScope = 'marketplace' | 'company' | 'os';

export type CompanySubpath =
  | ''
  | '/vision'
  | '/platform'
  | '/platform/property-dna'
  | '/platform/tenant-os'
  | '/platform/landlord-os'
  | '/platform/onlo'
  | '/platform/payments'
  | '/about'
  | '/contact'
  | '/tenancy'
  | '/legal/terms'
  | '/legal/privacy'
  | '/legal/cookies';

/**
 * Flip via VITE_RELOK8_TECH_CONNECTED=true once relok8.tech DNS/SSL is connected
 * and served as an independent production host. While false, marketplace links
 * to the corporate site resolve cleanly under /company within the active origin.
 */
export const RELOK8_TECH_CONNECTED =
  String((import.meta as any).env?.VITE_RELOK8_TECH_CONNECTED ?? '').toLowerCase() === 'true';

export const RELOK8_DOMAINS: Record<Relok8Domain, {
  host: string;
  label: string;
  titleEn: string;
  titlePl: string;
  defaultPath: string;
}> = {
  online: {
    host: 'relok8.online',
    label: 'relok8.online',
    titleEn: 'Marketplace & Discovery',
    titlePl: 'Marketplace i oferty',
    defaultPath: '/',
  },
  io: {
    host: 'relok8.io',
    label: 'relok8.io',
    titleEn: 'Relok8 Operating System',
    titlePl: 'System operacyjny Relok8',
    defaultPath: '/os',
  },
  tech: {
    host: 'relok8.tech',
    label: 'relok8.tech',
    titleEn: 'Relok8 Platform, Vision & Infrastructure',
    titlePl: 'Platforma, wizja i infrastruktura Relok8',
    defaultPath: '/company',
  },
};

function normalizeHost(hostname: string): string {
  return hostname.toLowerCase().split(':')[0].trim();
}

export function resolveDomainFromHost(hostname: string = ''): Relok8Domain | null {
  const host = normalizeHost(hostname);
  if (!host) return null;
  if (host === 'relok8.io' || host.endsWith('.relok8.io') || host.startsWith('io.relok8.')) {
    return 'io';
  }
  if (host === 'relok8.tech' || host.endsWith('.relok8.tech') || host.startsWith('tech.relok8.')) {
    return 'tech';
  }
  if (host === 'relok8.online' || host.endsWith('.relok8.online')) {
    return 'online';
  }
  return null;
}

export function resolveDomain(
  hostname: string = typeof window !== 'undefined' ? window.location.hostname : '',
  pathname: string = typeof window !== 'undefined' ? window.location.pathname : '/',
): Relok8Domain {
  const segments = pathname.replace(/^\/+|\/+$/g, '').split('/').filter(Boolean);
  if (segments[0] === 'pl') segments.shift();
  const first = (segments[0] || '').toLowerCase();

  if (['company', 'developers', 'developer', 'tech', 'api-docs'].includes(first)) {
    return 'tech';
  }
  if (['os', 'io', 'landlord', 'dashboard', 'approvals', 'place', 'my-place', 'messages', 'account', 'notifications'].includes(first)) {
    return 'io';
  }

  const hostDomain = resolveDomainFromHost(hostname);
  if (hostDomain === 'tech' && ['vision', 'platform', 'technology', 'about', 'contact'].includes(first)) {
    return 'tech';
  }

  return hostDomain ?? 'online';
}

/**
 * Resolve the product scope without reading application state. This is the
 * boundary used by legal pages, footers, analytics and links so each hostname
 * owns its own navigation and copy.
 */
export function resolveSiteScope(
  hostname: string = typeof window !== 'undefined' ? window.location.hostname : '',
  pathname: string = typeof window !== 'undefined' ? window.location.pathname : '/',
): Relok8SiteScope {
  const domain = resolveDomain(hostname, pathname);
  if (domain === 'tech') return 'company';
  if (domain === 'io') return 'os';

  // Local/unified-host fallbacks still keep company routes isolated from the
  // marketplace. This also covers /company/legal/* in development.
  const first = pathname.replace(/^\/+/, '').split('/').filter(Boolean)[0]?.toLowerCase();
  if (first === 'pl') {
    const second = pathname.replace(/^\/+/, '').split('/').filter(Boolean)[1]?.toLowerCase();
    if (second === 'company' || second === 'tech') return 'company';
    if (second === 'os' || second === 'io') return 'os';
  }
  if (first === 'company' || first === 'tech' || first === 'developers' || first === 'developer' || first === 'api-docs') return 'company';
  if (first === 'os' || first === 'io') return 'os';
  return 'marketplace';
}

export function domainBaseOrigin(domain: Relok8Domain): string {
  return `https://${RELOK8_DOMAINS[domain].host}`;
}

export function marketplaceHomeUrl(locale: 'en' | 'pl'): string {
  return domainBaseOrigin('online') + (locale === 'pl' ? '/pl' : '/');
}

export function convexHttpApiOrigin(): string {
  const rawUrl = (import.meta as any).env?.VITE_CONVEX_URL as string | undefined;
  if (rawUrl && rawUrl.includes('.convex.cloud')) {
    return rawUrl.replace(/\/+$/, '').replace('.convex.cloud', '.convex.site');
  }
  if (rawUrl && rawUrl.startsWith('https://')) {
    return rawUrl.replace(/\/+$/, '');
  }
  return 'https://relok8.tech';
}

export function domainPath(target: Relok8Domain, locale: 'en' | 'pl' = 'en'): string {
  const prefix = locale === 'pl' ? '/pl' : '';
  return prefix + RELOK8_DOMAINS[target].defaultPath;
}

/**
 * Internal SPA route for relok8.tech corporate pages.
 * Automatically uses root-relative paths (/vision, /platform, ...) when running directly
 * on relok8.tech, and /company/... when running on localhost or relok8.online.
 */
export function companyPath(
  subpath: CompanySubpath = '',
  locale: 'en' | 'pl' = 'en',
  hostname: string = typeof window !== 'undefined' ? window.location.hostname : '',
): string {
  const prefix = locale === 'pl' ? '/pl' : '';
  const isTechHost = resolveDomainFromHost(hostname) === 'tech';
  if (isTechHost) {
    const clean = subpath || '/';
    return `${prefix}${clean}` || '/';
  }
  return `${prefix}/company${subpath}`;
}

/**
 * Target href for links from relok8.online or relok8.io to the corporate site.
 * Uses https://relok8.tech/... when RELOK8_TECH_CONNECTED is enabled, otherwise /company/...
 */
export function corporateDestination(subpath: CompanySubpath = '', locale: 'en' | 'pl' = 'en'): {
  href: string;
  external: boolean;
} {
  const prefix = locale === 'pl' ? '/pl' : '';
  if (RELOK8_TECH_CONNECTED) {
    return {
      href: `https://relok8.tech${prefix}${subpath || ''}` || 'https://relok8.tech',
      external: true,
    };
  }
  return {
    href: `${prefix}/company${subpath}`,
    external: false,
  };
}

/**
 * Canonical URL on https://relok8.tech for every corporate page.
 */
export function companyCanonicalUrl(subpath: CompanySubpath = '', locale: 'en' | 'pl' = 'en'): string {
  const prefix = locale === 'pl' ? '/pl' : '';
  const tail = `${prefix}${subpath}`;
  return `https://relok8.tech${tail || '/'}`;
}
