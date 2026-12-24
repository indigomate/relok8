import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';

const session = vi.hoisted(() => ({ isLoaded: true, isSignedIn: false, userId: 'owner' }));
vi.mock('@clerk/react', () => ({
  useAuth: () => session,
}));

import { ListPage } from '../src/pages/ListPage';

describe('listing access gate', () => {
  test('requires an account before mounting the listing form', () => {
    session.isSignedIn = false;
    const html = renderToStaticMarkup(
      createElement(ListPage, {
        onBack: vi.fn(),
        onSubmitListing: vi.fn(),
        onRequireLogin: vi.fn(),
        locale: 'en',
        currentUser: null,
      }),
    );

    expect(html).toContain('List your place');
    expect(html).toContain('Create an account to start your listing');
    expect(html).toContain('>Sign up<');
    expect(html).toContain('>Sign in<');
    expect(html).not.toContain('Publishing');
  });
  test('does not open a second draft when a home exists or is still loading', () => {
    session.isSignedIn = true;
    const props = {
      onBack: vi.fn(),
      onSubmitListing: vi.fn(),
      onRequireLogin: vi.fn(),
      currentUser: { id: 'owner' },
    };
    expect(renderToStaticMarkup(createElement(ListPage, props))).toContain('Checking your home');
    const page = renderToStaticMarkup(createElement(ListPage, { ...props, hasHome: true }));
    expect(page).toContain('Manage my home');
    expect(page).not.toContain('<form');
  });
});
