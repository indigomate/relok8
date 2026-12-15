import React from 'react';
import { ArrowRight, Building2, CheckCircle2, ClipboardCheck, ShieldAlert, Users } from 'lucide-react';
import { companyPath } from '../../utils/domains';
import { navigateTo } from '../../utils/router';
import { CompanySubpageHero } from '../../components/company/CompanyLayout';
import { ProductSurfacePreview } from '../../components/company/CompanyVisuals';

export const CompanyLandlordOsPage: React.FC<{ locale: 'en' | 'pl' }> = ({ locale }) => {
  const pl = locale === 'pl';
  const landlordUrl = locale === 'pl' ? '/pl/landlord' : '/landlord';

  return (
    <div className="text-left">
      <CompanySubpageHero
        route="company-landlord-os"
        locale={locale}
        status="partial"
        kicker="Landlord OS · relok8.io"
        title={
          pl
            ? 'Pełna kontrola właściciela bez chaosu w wiadomościach.'
            : 'Structured control for landlords—from turnover approvals to unit continuity.'
        }
        subtitle={
          pl
            ? 'Landlord OS daje właścicielom jedno miejsce do weryfikacji kandydatów na cesję, zatwierdzania publikacji ogłoszeń, nadzoru usterek i utrzymania historii lokalu w Property DNA.'
            : 'Landlord OS connects owners to the same Property DNA graph—organizing takeover candidate review, listing permissions, maintenance logs, and unit records.'
        }
        actions={
          <a
            href={landlordUrl}
            onClick={(e) => {
              e.preventDefault();
              navigateTo(landlordUrl);
            }}
            className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 text-sm font-semibold"
          >
            <span>{pl ? 'Otwórz panel właściciela' : 'Open Landlord workspace'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        }
      />

      <section className="bg-white py-16 sm:py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          {/* Answer-First GEO Definition */}
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-6 text-slate-800 space-y-2">
            <h2 className="text-xs font-mono font-bold text-indigo-900 uppercase tracking-wide">
              {pl ? 'Czym jest Landlord OS?' : 'What is Landlord OS?'}
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              {pl
                ? 'Landlord OS to przejrzyste środowisko operacyjne dla właścicieli lokali w Polsce. Zapewnia cyfrowe rozpatrywanie wniosków o cesję, formalne zgody na publikację i przekazanie oraz bezbłędny protokół zdawczo-odbiorczy — eliminując pustostany i wysokie prowizje pośredników.'
                : 'Landlord OS is a lightweight rental operations environment for residential property owners. It enables landlords to review takeover candidates, grant explicit advertising and lease permissions, and coordinate digital handover protocols without relying on expensive agency brokers.'}
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-5 space-y-5">
              <h2 className="font-[var(--font-display)] text-2xl sm:text-3xl font-semibold text-slate-900">
                {pl ? 'Zmiana najemcy bez utraty kontroli i pustostanu' : 'Smooth tenant transitions without surrendering oversight'}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {pl
                  ? 'Gdy najemca wyprowadza się przed końcem umowy, tradycyjny proces oznacza pośpiech i niesprawdzone ogłoszenia. Landlord OS rozdziela zgodę na poszukiwanie kandydata od formalnej akceptacji osoby przejmującej lokal.'
                  : 'When a resident needs to leave early, owners often only hear about it after informal posts are already live. Relok8 separates advertising consent from candidate approval and preserves the underlying property record across every handover.'}
              </p>
              <ul className="space-y-3 text-sm text-slate-700">
                {[
                  {
                    icon: ClipboardCheck,
                    text: pl ? 'Jawna skrzynka decyzji i zatwierdzania kandydatów' : 'Dedicated approval inbox for takeover & candidate review',
                  },
                  {
                    icon: ShieldAlert,
                    text: pl ? 'Wyraźne rozróżnienie zgody na ogłoszenie od akceptacji najemcy' : 'Separate permission flags for listing publication vs. handover approval',
                  },
                  {
                    icon: Building2,
                    text: pl ? 'Trwała dokumentacja techniczna w Property DNA' : 'Persistent unit records & structural maintenance timeline',
                  },
                  {
                    icon: Users,
                    text: pl ? 'Bezproblemowe przejście między najemcami z pełną ścieżką audytu' : 'Audited tenancy transitions with clear participant attribution',
                  },
                ].map((row) => {
                  const Icon = row.icon;
                  return (
                    <li key={row.text} className="flex items-start gap-2.5">
                      <Icon className="w-4 h-4 text-indigo-600 mt-1 shrink-0" aria-hidden="true" />
                      <span>{row.text}</span>
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="lg:col-span-7">
              <ProductSurfacePreview variant="landlord-os" locale={locale} />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-[#FAFAFB] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>{pl ? 'Status realizacji Landlord OS' : 'Implementation status'}</span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                {pl
                  ? 'Częściowo dostępne: zaproszenia właścicieli powiązane z adresem e-mail, skrzynka akceptacji (`/approvals`) i panel właściciela (`/landlord`) działają dziś w aplikacji. Rozbudowana analityka portfela oraz automatyczne rozliczenia znajdują się w trakcie budowy.'
                  : 'Partially available: email-bound landlord invitations, the approval inbox (/approvals), and landlord workspace (/landlord) run live today. Multi-building portfolio analytics and automated billing suites are in development.'}
              </p>
            </div>
            <a
              href={companyPath('/platform/onlo', locale)}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(companyPath('/platform/onlo', locale));
              }}
              className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 text-sm font-semibold shrink-0"
            >
              <span>{pl ? 'Dalej: Onlo AI' : 'Next: Onlo AI'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
