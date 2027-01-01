import { describe, expect, test } from 'vitest';
import {
  resolveDomain,
  resolveDomainFromHost,
  domainPath,
  companyPath,
  companyCanonicalUrl,
  corporateDestination,
  RELOK8_TECH_CONNECTED,
  resolveSiteScope,
} from '../src/utils/domains';
import { parseRoute, isCompanyRouteType } from '../src/utils/router';

describe('Three-domain routing across relok8.online, relok8.io, and relok8.tech', () => {
  test('resolves hostnames cleanly to their domain context', () => {
    expect(resolveDomainFromHost('relok8.online')).toBe('online');
    expect(resolveDomainFromHost('relok8.io')).toBe('io');
    expect(resolveDomainFromHost('relok8.tech')).toBe('tech');
    expect(resolveDomainFromHost('localhost:3000')).toBeNull();
  });

  test('routes root paths by domain host and supports single-origin path fallbacks', () => {
    expect(parseRoute('/', '', '', 'relok8.online').type).toBe('home');
    expect(parseRoute('/', '', '', 'relok8.io').type).toBe('os');
    expect(parseRoute('/', '', '', 'relok8.tech').type).toBe('company');

    expect(parseRoute('/os', '', '', 'localhost').type).toBe('os');
    expect(parseRoute('/pl/io', '', '', 'localhost')).toMatchObject({ type: 'os', locale: 'pl' });
    expect(parseRoute('/developers', '', '', 'localhost').type).toBe('developers');
    expect(parseRoute('/pl/tech', '', '', 'localhost')).toMatchObject({ type: 'developers', locale: 'pl' });
    expect(parseRoute('/api-docs', '', '', 'localhost').type).toBe('developers');
  });

  test('routes all 11 relok8.tech corporate pages under /company/* and root relok8.tech paths', () => {
    const cases: Array<[string, string]> = [
      ['/company', 'company'],
      ['/company/vision', 'company-vision'],
      ['/company/platform', 'company-platform'],
      ['/company/platform/property-dna', 'company-property-dna'],
      ['/company/platform/tenant-os', 'company-tenant-os'],
      ['/company/platform/landlord-os', 'company-landlord-os'],
      ['/company/platform/onlo', 'company-onlo'],
      ['/company/platform/payments', 'company-payments'],
      ['/company/technology', 'company-technology'],
      ['/company/about', 'company-about'],
      ['/company/contact', 'company-contact'],
    ];

    for (const [path, expected] of cases) {
      expect(parseRoute(path, '', '', 'localhost').type).toBe(expected);
      expect(parseRoute(`/pl${path}`, '', '', 'localhost')).toMatchObject({ type: expected, locale: 'pl' });
      expect(isCompanyRouteType(expected)).toBe(true);

      const techRootPath = path === '/company' ? '/' : path.replace(/^\/company/, '');
      expect(parseRoute(techRootPath, '', '', 'relok8.tech').type).toBe(expected);
    }

    // Preserve /about on relok8.online as marketplace 'how-it-works'
    expect(parseRoute('/about', '', '', 'relok8.online').type).toBe('how-it-works');
    expect(parseRoute('/about', '', '', 'relok8.tech').type).toBe('company-about');
  });

  test('resolves active domain context and builds localized domain & corporate paths', () => {
    expect(resolveDomain('localhost', '/')).toBe('online');
    expect(resolveDomain('localhost', '/os')).toBe('io');
    expect(resolveDomain('localhost', '/pl/place')).toBe('io');
    expect(resolveDomain('localhost', '/developers')).toBe('tech');
    expect(resolveDomain('localhost', '/company/platform')).toBe('tech');

    expect(domainPath('online', 'en')).toBe('/');
    expect(domainPath('io', 'pl')).toBe('/pl/os');
    expect(domainPath('tech', 'en')).toBe('/company');

    expect(companyPath('/vision', 'en', 'localhost')).toBe('/company/vision');
    expect(companyPath('/vision', 'pl', 'localhost')).toBe('/pl/company/vision');
    expect(companyPath('/vision', 'en', 'relok8.tech')).toBe('/vision');
    expect(companyCanonicalUrl('/platform/onlo', 'en')).toBe('https://relok8.tech/platform/onlo');
    expect(corporateDestination('', 'en')).toEqual(RELOK8_TECH_CONNECTED
      ? { href: 'https://relok8.tech', external: true }
      : { href: '/company', external: false });
  });

  test('keeps legal and footer scope tied to the URL', () => {
    expect(resolveSiteScope('relok8.online', '/legal/terms')).toBe('marketplace');
    expect(resolveSiteScope('relok8.tech', '/legal/terms')).toBe('company');
    expect(resolveSiteScope('relok8.io', '/legal/terms')).toBe('os');
    expect(resolveSiteScope('localhost', '/company/legal/privacy')).toBe('company');
    expect(resolveSiteScope('localhost', '/pl/os')).toBe('os');

    expect(parseRoute('/legal/terms', '', '', 'relok8.online').type).toBe('terms');
    expect(parseRoute('/legal/terms', '', '', 'relok8.tech').type).toBe('company-terms');
    expect(parseRoute('/legal/privacy', '', '', 'relok8.tech').type).toBe('company-privacy');
    expect(parseRoute('/company/legal/cookies', '', '', 'localhost').type).toBe('company-cookies');
  });
});
