import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';

vi.stubGlobal('window', { location: { search: '', hostname: 'relok8.online', pathname: '/' } });

vi.mock('@clerk/react', () => ({
  useClerk: () => ({ signOut: vi.fn(), openUserProfile: vi.fn() }),
  useUser: () => ({ user: null, isLoaded: true }),
  useAuth: () => ({ isSignedIn: false, isLoaded: true }),
}));

vi.mock('../src/lib/api', () => ({
  getNotifications: vi.fn(async () => []),
  getRewards: vi.fn(async () => null),
  getThreads: vi.fn(async () => []),
}));

import { Navbar } from '../src/components/Navbar';
import { Footer } from '../src/components/Footer';
import { MobileBottomNav } from '../src/components/MobileBottomNav';
import { CompanySite } from '../src/pages/company/CompanySite';
import { CompanyOnloPage } from '../src/pages/company/CompanyOnloPage';
import { COMPANY_SEO } from '../src/data/companyContent';
import { RouteType } from '../src/utils/router';
import { RELOK8_TECH_CONNECTED } from '../src/utils/domains';

describe('relok8.online navigation cleanup', () => {
  test('Navbar removes Relok8 OS and Developers while keeping marketplace navigation', () => {
    const html = renderToStaticMarkup(
      createElement(Navbar, {
        onOpenListPlace: vi.fn(),
        savedCount: 2,
        locale: 'en',
        onSelectLocale: vi.fn(),
        onOpenHelp: vi.fn(),
        onOpenLogin: vi.fn(),
        onNavigateSaved: vi.fn(),
        searchState: {
          city: 'Anywhere in Poland',
          moveInDate: '',
          roomType: 'All room types',
          minRent: 0,
          maxRent: 5000,
        },
        onSearchChange: vi.fn(),
        currentPath: 'home',
      }),
    );

    expect(html).toContain('Explore');
    expect(html).toContain('My Place');
    expect(html).toContain('Services');
    expect(html).not.toContain('Relok8 OS');
    expect(html).not.toContain('>Developers<');
  });

  test('MobileBottomNav does not contain Relok8 OS or Developers', () => {
    const html = renderToStaticMarkup(
      createElement(MobileBottomNav, {
        currentPath: 'home',
        locale: 'en',
      }),
    );

    expect(html).not.toContain('Relok8 OS');
    expect(html).not.toContain('Developers');
    expect(html).toContain('Explore');
    expect(html).toContain('My Place');
    expect(html).toContain('Services');
  });

  test('Footer removes OS/API links and includes centralized Company & vision link', () => {
    const enHtml = renderToStaticMarkup(createElement(Footer, { locale: 'en' }));
    expect(enHtml).toContain('Company &amp; vision');
    expect(enHtml).toContain(RELOK8_TECH_CONNECTED ? 'href="https://relok8.tech"' : 'href="/company"');
    expect(enHtml).not.toContain('Relok8 OS (relok8.io)');
    expect(enHtml).not.toContain('Developer APIs (relok8.tech)');

    const plHtml = renderToStaticMarkup(createElement(Footer, { locale: 'pl' }));
    expect(plHtml).toContain('Firma i wizja');
    expect(plHtml).toContain(RELOK8_TECH_CONNECTED ? 'href="https://relok8.tech/pl"' : 'href="/pl/company"');
  });
});

describe('relok8.tech corporate site pages', () => {
  const routes = Object.keys(COMPANY_SEO) as RouteType[];

  test.each([
    ['en', 'https://relok8.online/', 'Explore homes', 'Explore marketplace'],
    ['pl', 'https://relok8.online/pl', 'Znajdź mieszkanie', 'Marketplace'],
  ] as const)('links the %s company homepage to the marketplace', (locale, destination, homes, marketplace) => {
    const html = renderToStaticMarkup(
      createElement(CompanySite, { route: 'company', locale, onSelectLocale: vi.fn() }),
    );
    const links = Array.from(html.matchAll(/<a\b[^>]*href="([^"]+)"[^>]*>(.*?)<\/a>/gs));
    for (const label of [homes, marketplace]) {
      const link = links.find(([, , content]) => content.includes(`<span>${label}</span>`));
      expect(link?.[1]).toBe(destination);
    }
  });

  test('all 11 corporate routes render cleanly in English and Polish with semantic structure', () => {
    for (const route of routes) {
      const enHtml = renderToStaticMarkup(
        createElement(CompanySite, { route, locale: 'en', onSelectLocale: vi.fn() }),
      );
      expect(enHtml).toContain('<header');
      expect(enHtml).toContain('<main');
      expect(enHtml).toContain('<footer');
      expect(enHtml).toContain('<h1');
      expect(enHtml).toContain('relok8.tech');

      const plHtml = renderToStaticMarkup(
        createElement(CompanySite, { route, locale: 'pl', onSelectLocale: vi.fn() }),
      );
      expect(plHtml).toContain('<h1');
      expect(plHtml).toContain('Marketplace');
    }
  });

  test('Company homepage explains the property lifecycle without representing the visual as a live record', () => {
    const html = renderToStaticMarkup(createElement(CompanySite, { route: 'company', locale: 'en', onSelectLocale: vi.fn() }));
    expect(html).toContain('Concept preview');
    expect(html).toContain('Persistent property record');
    expect(html).toContain('Tenancy stage');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('Explore the platform');
    expect(html).toContain('Property DNA · conceptual model');
    const polish = renderToStaticMarkup(createElement(CompanySite, { route: 'company', locale: 'pl', onSelectLocale: vi.fn() }));
    expect(polish).toContain('Model koncepcyjny');
    expect(polish).toContain('Etap najmu');
  });

  test('Homepage marketplace link leads out of the corporate host', () => {
    const prior = window.location.hostname;
    try {
      Object.assign(window.location, { hostname: 'relok8.tech' });
      const html = renderToStaticMarkup(createElement(CompanySite, { route: 'company', locale: 'en', onSelectLocale: vi.fn() }));
      expect(html).toContain('href="https://relok8.online/"');
      expect(html).toContain('href="/platform"');
      const pl = renderToStaticMarkup(createElement(CompanySite, { route: 'company', locale: 'pl', onSelectLocale: vi.fn() }));
      expect(pl).toContain('href="https://relok8.online/pl"');
    } finally {
      Object.assign(window.location, { hostname: prior });
    }
  });

  test('Relok8 Pay page explicitly discloses that live payment checkout is planned and not enabled', () => {
    const html = renderToStaticMarkup(
      createElement(CompanySite, {
        route: 'company-payments',
        locale: 'en',
        onSelectLocale: vi.fn(),
      }),
    );
    expect(html).toContain('Planned');
    expect(html).toContain('not yet enabled');
    expect(html).toContain('does not currently collect, hold, or escrow');
  });

  test('Contact page surfaces verified Relok8 emails without fake form states', () => {
    const html = renderToStaticMarkup(
      createElement(CompanySite, {
        route: 'company-contact',
        locale: 'en',
        onSelectLocale: vi.fn(),
      }),
    );
    expect(html).toContain('info@relok8.online');
    expect(html).toContain('privacy@relok8.online');
    expect(html).not.toContain('<form');
  });

  test('company Onlo opens the guest chat entry point', () => {
    const html = renderToStaticMarkup(
      createElement(CompanyOnloPage, { locale: 'en', onOpenOnlo: vi.fn() }),
    );
    expect(html).toContain('Chat with Onlo');
    expect(html).toContain('aria-haspopup="dialog"');
    expect(html).not.toContain('See Onlo in Help Center');
  });
});

describe('corporate redesign contract', () => {
  const pages = {
    'company-vision':'vision',
    'company-platform':'platform',
    'company-property-dna':'property-dna',
    'company-tenant-os':'tenant-os',
    'company-landlord-os':'landlord-os',
    'company-onlo':'onlo',
    'company-payments':'payments',
    'company-about':'about',
    'company-contact':'contact',
  } as const;
  const render = (route: RouteType, locale: 'en'|'pl') =>
    renderToStaticMarkup(createElement(CompanySite,{route,locale,onSelectLocale:vi.fn()}));

  test.each(Object.entries(pages))('%s uses the shared corporate page system in both languages', (route,name) => {
    for(const locale of ['en','pl'] as const){
      const html=render(route as RouteType,locale);
      expect(html).toContain('data-corporate-page="'+name+'"');
      expect(html.match(/<h1(?:\s|>)/g)).toHaveLength(1);
      expect(html).toContain('id="r8-page-title"');
      expect(html).toContain('id="company-main"');
      expect(html).toContain('aria-current="page"');
      expect(html).toContain('data-hero-scene="'+name+'"');
    }
  });

  test('contact uses the same visual hero stage as product pages', () => {
    const html = render('company-contact', 'en');
    expect(html).toContain('data-hero-scene="contact"');
    expect(html).toContain('r8-contact-hero-visual');
    expect(html).toContain('A human reply');
  });

  test('home hero participates in the shared scene contract', () => {
    const html = render('company', 'en');
    expect(html).toContain('data-hero-page="home"');
    expect(html).toContain('data-hero-scene="company"');
    expect(html).toContain('Interactive property lifecycle model');
  });

  test.each(['company-platform','company-property-dna','company-tenant-os','company-landlord-os','company-onlo','company-payments'] as const)('%s identifies sample interactions as conceptual',route=>{
    expect(render(route,'en')).toContain('Concept preview');
    expect(render(route,'pl')).toContain('Model koncepcyjny');
    expect(render(route,'en')).toContain('aria-pressed="true"');
  });

  test('corporate host directs ecosystem, help, legal and product links to the correct domains',()=>{
    const original=window.location.hostname;
    try{
      Object.assign(window.location,{hostname:'relok8.tech'});
      for(const locale of ['en','pl'] as const){
        const prefix=locale==='pl'?'/pl':'';
        const contact=render('company-contact',locale);
        expect(contact).toContain('href="https://relok8.online'+(prefix||'/')+'"');
        expect(contact).toContain('href="https://relok8.online'+prefix+'/help"');
        expect(contact).toContain('href="https://relok8.online'+prefix+'/legal/privacy"');
        expect(contact).toContain('href="https://relok8.online'+prefix+'/legal/terms"');
        expect(contact).toContain('href="https://relok8.io'+prefix+'/os"');
        expect(contact).toContain('href="https://relok8.io'+prefix+'/landlord"');
      }
    }finally{Object.assign(window.location,{hostname:original});}
  });

  test('legacy platform routes still use the same redesign',()=>{
    for(const alias of ['developers','company-technology'] as const)
      expect(render(alias,'en')).toContain('data-corporate-page="platform"');
  });
});

describe('platform layer explorer', () => {
  test.each(['en', 'pl'] as const)('maps all five layers to their %s product pages', (locale) => {
    const html = renderToStaticMarkup(createElement(CompanySite, { route: 'company-platform', locale, onSelectLocale: vi.fn() }));
    const hero = html.slice(html.indexOf('data-corporate-page="platform"'), html.indexOf('id="platform-products"'));
    const cards = html.slice(html.indexOf('id="platform-products"'), html.indexOf('id="platform-domains"'));
    const prefix = locale === 'pl' ? '/pl/company/platform/' : '/company/platform/';
    const products = ['property-dna', 'tenant-os', 'landlord-os', 'onlo', 'payments'];
    expect([...hero.matchAll(/data-layer="([^"]+)"/g)].map((match) => match[1])).toEqual(products);
    expect(hero.match(/aria-pressed="true"/g)).toHaveLength(1);
    expect(hero).toContain('aria-live="polite"');
    expect(hero).toContain('href="' + prefix + 'property-dna"');
    for (const product of products) {
      expect(cards).toContain('href="' + prefix + product + '"');
    }
    const pay = cards.slice(cards.indexOf('data-product="payments"'));
    expect(pay).toContain('r8-corp-readiness--planned');
  });
});
