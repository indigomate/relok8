import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { expect, test, vi } from 'vitest';
import { Navbar } from '../src/components/Navbar';
import { MobileBottomNav } from '../src/components/MobileBottomNav';
import { parseRoute } from '../src/utils/router';

vi.mock('@clerk/react', () => ({ useClerk: () => ({}) }));
vi.mock('convex/react', () => ({
  useConvexAuth: () => ({ isAuthenticated: true, isLoading: false }),
  useQuery: () => [],
}));

test.each(['en', 'pl'] as const)('uses My Place as the only housing tab in %s', (locale) => {
  const pl = locale === 'pl';
  const path = pl ? '/pl/dashboard' : '/dashboard';
  const { type } = parseRoute(path, '', '', 'relok8.online');
  expect(type).toBe('place');
  const currentUser = { id: 'example', name: 'Alex', email: 'alex@example.com' };
  const props = { currentPath: type, currentUser, locale, savedCount: 0, onOpenLogin: vi.fn() };
  const desktop = renderToStaticMarkup(
    createElement(Navbar, {
      ...props,
      onOpenListPlace: vi.fn(),
      onOpenHelp: vi.fn(),
      onSelectLocale: vi.fn(),
      onNavigateSaved: vi.fn(),
      onSearchChange: vi.fn(),
      isCompactSearchVisible: false,
      searchState: { city: '', moveInDate: '', roomType: '', minRent: 0, maxRent: 0 },
    }),
  );
  const mobile = renderToStaticMarkup(createElement(MobileBottomNav, props));
  for (const html of [desktop, mobile]) {
    expect(html).not.toMatch(/Dashboard|Pulpit/);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toContain(pl ? 'Moje miejsce' : 'My Place');
  }
  expect(mobile.match(/<button/g)).toHaveLength(3);
  expect(parseRoute('/my-applications', '', '', 'relok8.online').type).toBe('messages');
  expect(parseRoute('/my-listings', '', '', 'relok8.online').type).toBe('place');
});
