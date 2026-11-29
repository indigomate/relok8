import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test } from 'vitest';
import { parseRoute } from '../src/utils/router';
import { LegalTermsPrivacyPage } from '../src/pages/LegalTermsPrivacyPage';

describe('Legal pages', () => {
  for (const [view, en, pl] of [
    ['terms', 'Nature of the Platform', 'Charakter platformy'],
    ['privacy', 'Data Controller', 'Administrator danych osobowych'],
    ['cookies', 'Essential technologies', 'Niezbędne technologie'],
  ] as const) {
    test.each(['en', 'pl'] as const)('%s locale for ' + view, (locale) => {
      const path = (locale === 'pl' ? '/pl' : '') + '/legal/' + view;
      expect(parseRoute(path, '', '').type).toBe(view);
      const html = renderToStaticMarkup(createElement(LegalTermsPrivacyPage, { view, locale, onBack: () => {} }));
      expect(html).toContain(locale === 'pl' ? pl : en);
      expect(html).not.toContain(locale === 'pl' ? en : pl);
    });
  }
});
