import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';

vi.mock('@clerk/react', () => ({
  useAuth: () => ({ isLoaded: true, isSignedIn: false, userId: null }),
}));

import { ListPage } from '../src/pages/ListPage';

describe('listing access gate', () => {
  test('requires an account before mounting the listing form', () => {
    const html = renderToStaticMarkup(createElement(ListPage, {
      onBack: vi.fn(),
      onSubmitListing: vi.fn(),
      onRequireLogin: vi.fn(),
      locale: 'en',
      currentUser: null,
    }));

    expect(html).toContain('List your place');
    expect(html).toContain('Create an account to start your listing');
    expect(html).toContain('>Sign up<');
    expect(html).toContain('>Sign in<');
    expect(html).not.toContain('Publishing');
  });
});
