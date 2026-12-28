import React from 'react';
import { ENABLED_CITIES } from '../data/cities';
import { SupportedLocale } from '../utils/formatters';
import { t } from '../utils/translations';
import { navigateTo, navigateToCity } from '../utils/router';
import { corporateDestination, domainPath, resolveSiteScope, Relok8SiteScope } from '../utils/domains';

interface FooterProps {
  onOpenReportListing?: () => void;
  locale?: SupportedLocale;
  theme?: 'dark' | 'light';
  showGuestGuide?: boolean;
  /** Footer is marketplace-only; the scope guard prevents accidental reuse on .tech/.io. */
  scope?: Relok8SiteScope;
}

export const Footer: React.FC<FooterProps> = ({
  onOpenReportListing,
  locale = 'en',
  showGuestGuide = true,
  scope
}) => {
  const resolvedScope = scope ?? resolveSiteScope();
  if (resolvedScope !== 'marketplace') return null;
  const strings = t[locale === 'pl' ? 'pl' : 'en'];
  const companyDest = corporateDestination('', locale === 'pl' ? 'pl' : 'en');
  const osHref = domainPath('io', locale === 'pl' ? 'pl' : 'en');

  const handleLink = (path: string, e: React.MouseEvent) => {
    e.preventDefault();
    const prefix = locale === 'pl' ? '/pl' : '';
    navigateTo(prefix + (path.startsWith('/') ? path : '/' + path));
  };

  return (
    <footer data-site-scope="marketplace" className="mt-20 bg-slate-50 border-t border-slate-200 text-xs text-slate-600 transition-colors pb-24 md:pb-0">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        
        {/* Four Columns (§4.6) */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          
          {/* Column 1: Find a room (one link per enabled city, "Rooms in {City}") */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              {strings.footerColFindRoom}
            </h2>
            <ul className="space-y-2">
              {ENABLED_CITIES.map((city) => (
                <li key={city.slug}>
                  <a
                    href={`/${locale === 'pl' ? 'pl/' : ''}${city.slug}/rooms`}
                    onClick={(e) => {
                      e.preventDefault();
                      navigateToCity(city.slug, locale);
                    }}
                    className="text-slate-600 hover:text-indigo-600 transition-colors flex items-center min-h-11 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                  >
                    {locale === 'pl' ? `Pokoje w ${city.name === 'Warsaw' ? 'Warszawie' : city.name === 'Kraków' ? 'Krakowie' : city.name === 'Wrocław' ? 'Wrocławiu' : city.name === 'Gdańsk' ? 'Gdańsku' : 'Lublinie'}` : `Rooms in ${city.name}`}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Column 2: Leaving early? */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              {strings.footerColLeaving}
            </h2>
            <ul className="space-y-2">
              {showGuestGuide && <li>
                <a
                  href={`${locale === 'pl' ? '/pl' : ''}/how-it-works`}
                  onClick={(e) => handleLink('/how-it-works', e)}
                  className="text-slate-600 hover:text-indigo-600 transition-colors flex items-center min-h-11 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  {strings.footerHowItWorks}
                </a>
              </li>}
              <li>
                <a
                  href={`${locale === 'pl' ? '/pl' : ''}/leave-your-lease`}
                  onClick={(e) => handleLink('/leave-your-lease', e)}
                  className="text-slate-600 hover:text-indigo-600 transition-colors flex items-center min-h-11 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  {strings.footerLeaveLease}
                </a>
              </li>
              <li>
                <a
                  href={`${locale === 'pl' ? '/pl' : ''}/savings-calculator`}
                  onClick={(e) => handleLink('/savings-calculator', e)}
                  className="text-slate-600 hover:text-indigo-600 transition-colors flex items-center min-h-11 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  {strings.footerSavingsCalc}
                </a>
              </li>
            </ul>
          </div>

          {/* Column 3: Help and safety */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              {strings.footerColHelp}
            </h2>
            <ul className="space-y-2">
              <li>
                <a
                  href={`${locale === 'pl' ? '/pl' : ''}/help`}
                  onClick={(e) => handleLink('/help', e)}
                  className="text-slate-600 hover:text-indigo-600 transition-colors flex items-center min-h-11 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  {strings.footerFaq}
                </a>
              </li>
              <li>
                <a
                  href={`${locale === 'pl' ? '/pl' : ''}/safety-guide`}
                  onClick={(e) => handleLink('/safety-guide', e)}
                  className="text-slate-600 hover:text-indigo-600 transition-colors flex items-center min-h-11 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  {strings.footerSafetyTips}
                </a>
              </li>
              <li>
                <a
                  href={`${locale === 'pl' ? '/pl' : ''}/meldunek-guide`}
                  onClick={(e) => handleLink('/meldunek-guide', e)}
                  className="text-slate-600 hover:text-indigo-600 transition-colors flex items-center min-h-11 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  {locale === 'pl' ? 'Poradnik meldunku (PESEL)' : 'Meldunek Registration Guide'}
                </a>
              </li>
              <li>
                <a
                  href={`${locale === 'pl' ? '/pl' : ''}/cesja-template`}
                  onClick={(e) => handleLink('/cesja-template', e)}
                  className="text-slate-600 hover:text-indigo-600 transition-colors flex items-center min-h-11 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  {locale === 'pl' ? 'Wzór uzgodnienia przejęcia' : 'Takeover Agreement Template'}
                </a>
              </li>
              <li>
                <a
                  href="#report"
                  onClick={(e) => {
                    e.preventDefault();
                    if (onOpenReportListing) onOpenReportListing();
                  }}
                  className="text-slate-600 hover:text-indigo-600 transition-colors flex items-center min-h-11 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  {strings.footerReportListing}
                </a>
              </li>
              <li>
                <a
                  href="mailto:info@relok8.online"
                  className="text-slate-600 hover:text-indigo-600 transition-colors flex items-center min-h-11 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  {strings.footerContact}
                </a>
              </li>
            </ul>
          </div>

          {/* Column 4: Company */}
          <div className="space-y-3">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-900">
              {strings.footerColCompany}
            </h2>
            <ul className="space-y-2">
              <li><a href={`${locale === 'pl' ? '/pl' : ''}/landlord/sign-in`} onClick={(e) => handleLink('/landlord/sign-in', e)} className="text-slate-600 hover:text-indigo-600 flex items-center min-h-11">{locale === 'pl' ? 'Logowanie właściciela' : 'Landlord sign in'}</a></li>
              {showGuestGuide && <li>
                <a
                  href={`${locale === 'pl' ? '/pl' : ''}/how-it-works`}
                  onClick={(e) => handleLink('/how-it-works', e)}
                  className="text-slate-600 hover:text-indigo-600 transition-colors flex items-center min-h-11 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  {strings.footerAbout}
                </a>
              </li>}
              <li>
                <a
                  href="mailto:info@relok8.online"
                  className="text-slate-600 hover:text-indigo-600 transition-colors flex items-center min-h-11 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  {strings.footerContact}
                </a>
              </li>
              <li>
                <a
                  href={`${locale === 'pl' ? '/pl' : ''}/legal/terms`}
                  onClick={(e) => handleLink('/legal/terms', e)}
                  className="text-slate-600 hover:text-indigo-600 transition-colors flex items-center min-h-11 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  {strings.footerTerms}
                </a>
              </li>
              <li>
                <a
                  href={`${locale === 'pl' ? '/pl' : ''}/legal/privacy`}
                  onClick={(e) => handleLink('/legal/privacy', e)}
                  className="text-slate-600 hover:text-indigo-600 transition-colors flex items-center min-h-11 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  {strings.footerPrivacy}
                </a>
              </li>
              <li>
                <a
                  href={companyDest.href}
                  target={companyDest.external ? '_blank' : undefined}
                  rel={companyDest.external ? 'noopener noreferrer' : undefined}
                  onClick={(e) => {
                    if (!companyDest.external) {
                      e.preventDefault();
                      navigateTo(companyDest.href);
                    }
                  }}
                  className="text-slate-600 hover:text-indigo-600 transition-colors flex items-center min-h-11 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  {locale === 'pl' ? 'Firma i wizja' : 'Company & vision'}
                </a>
              </li>
              <li>
                <a
                  href={osHref}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTo(osHref);
                  }}
                  className="text-slate-600 hover:text-indigo-600 transition-colors flex items-center min-h-11 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  {locale === 'pl' ? 'Otwórz Relok8 OS' : 'Open Relok8 OS'}
                </a>
              </li>
              <li>
                <a
                  href={`${locale === 'pl' ? '/pl' : ''}/legal/cookies`}
                  onClick={(e) => handleLink('/legal/cookies', e)}
                  className="text-slate-600 hover:text-indigo-600 transition-colors flex items-center min-h-11 text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600"
                >
                  {strings.footerCookies}
                </a>
              </li>
            </ul>
          </div>

        </div>

        {/* Short Legal Notice (§4.6 and §9) */}
        <div className="pt-6 border-t border-slate-200/80 text-xs text-slate-600 leading-relaxed">
          <p>{strings.footerLegalNotice}</p>
          <p className="mt-1 text-slate-700">
            Relok8 · Peer-to-peer rental transitions for local and international movers in Poland · Direct tenant and landlord matching · info@relok8.online
          </p>
        </div>

        {/* Bottom Bar: Copyright, Language, Currency */}
        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-600">
          <div>
            © 2026 Relok8. {strings.allRightsReserved}
          </div>
          <div className="flex items-center gap-4">
            <span className="font-semibold text-slate-800">PLN (zł)</span>
            <span className="text-slate-400" aria-hidden="true">·</span>
            <span className="font-semibold text-slate-800">
              {locale === 'pl' ? 'Polski' : 'English'}
            </span>
          </div>
        </div>

      </div>
    </footer>
  );
};
