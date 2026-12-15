import React from 'react';
import { AlertCircle, ArrowRight, FileSpreadsheet, ShieldCheck, Wallet } from 'lucide-react';
import { companyPath } from '../../utils/domains';
import { navigateTo } from '../../utils/router';
import { CompanySubpageHero } from '../../components/company/CompanyLayout';
import { ProductSurfacePreview } from '../../components/company/CompanyVisuals';

export const CompanyPaymentsPage: React.FC<{ locale: 'en' | 'pl' }> = ({ locale }) => {
  const pl = locale === 'pl';

  return (
    <div className="text-left">
      <CompanySubpageHero
        route="company-payments"
        locale={locale}
        status="planned"
        kicker="Relok8 Pay · Financial Architecture"
        title={
          pl
            ? 'Przejrzysta warstwa rozliczeń najmu — zaprojektowana od podstaw dla zaufania.'
            : 'Financial ledger architecture designed for transparent renting.'
        }
        subtitle={
          pl
            ? 'Projektujemy Relok8 Pay tak, aby uporządkować harmonogramy czynszu, rozliczenia kaucji i opłaty przejęcia. Złożony schemat rejestru istnieje w bazie danych, a same płatności online są w fazie planowania.'
            : 'We are architecting Relok8 Pay to bring structure to rent schedules, deposit tracking, and handover fees. Ledger schemas are modeled in our backend; live payment processing is planned and not yet active.'
        }
      />

      <section className="bg-white py-16 sm:py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          {/* Explicit Current Reality Callout */}
          <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 flex items-start gap-4">
            <AlertCircle className="w-5 h-5 text-amber-700 mt-0.5 shrink-0" aria-hidden="true" />
            <div className="space-y-1.5 text-sm text-slate-800">
              <p className="font-bold text-slate-900">
                {pl ? 'Ważna informacja o obecnej dostępności (Stan na grudzień 2026)' : 'Clear availability disclosure'}
              </p>
              <p className="leading-relaxed text-slate-700">
                {pl
                  ? 'Przetwarzanie płatności online w Relok8 Pay nie jest jeszcze uruchomione (`Planowane`). Relok8 nie pobiera, nie przechowuje ani nie pośredniczy dziś w przekazywaniu czynszu, kaucji ani środków powierniczych. Wszelkie rozliczenia uczestnicy ustalają i realizują bezpośrednio między sobą.'
                  : 'Live online checkout and automated fund processing in Relok8 Pay are not yet enabled (Status: Planned). Relok8 does not currently collect, hold, or escrow rent, security deposits, or client funds. Participants agree and execute transfers directly.'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <h2 className="font-[var(--font-display)] text-2xl sm:text-3xl font-semibold text-slate-900">
                {pl ? 'Dlaczego budujemy dedykowany rejestr najmu' : 'Why rent needs a tenancy-scoped ledger'}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {pl
                  ? 'Gdy najemca wyjeżdża w połowie umowy lub rozlicza czynsz administracyjny i media, ręczne przelewy bez opisów często prowadzą do nieporozumień co do kaucji. Architektura Relok8 Pay rozdziela typy pozycji i wiąże je z konkretnym `tenancyId` oraz kluczem idempotentności.'
                  : 'During a mid-lease transition or monthly billing cycle, unstructured bank transfers obscure czynsz adjustments, deposit offsets, and due dates. Our ledger model ties each scheduled or recorded entry to a tenancy boundary with deterministic idempotency keys.'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  {
                    icon: FileSpreadsheet,
                    title: pl ? 'Model księgowy w bazie' : 'Structured ledger schema',
                    desc: pl
                      ? 'Tabela `paymentLedgerEntries` obsługuje stany `scheduled`, `awaiting_provider`, `recorded`, `settled` i `void`.'
                      : 'Backend ledger schema tracks scheduled, awaiting_provider, recorded, and settled states cleanly.',
                  },
                  {
                    icon: Wallet,
                    title: pl ? 'Klucze idempotentności' : 'Idempotent state transitions',
                    desc: pl
                      ? 'Każdy planowany wpis posiada unikalny `idempotencyKey`, chroniący przed duplikacją zapisów.'
                      : 'Every entry enforces idempotency keys to protect financial consistency once PSP rails connect.',
                  },
                  {
                    icon: ShieldCheck,
                    title: pl ? 'Izolacja najmu' : 'Tenancy privacy protection',
                    desc: pl
                      ? 'Nowy lokator nigdy nie zobaczy historii płatności ani kaucji poprzedniego mieszkańca.'
                      : 'Future tenants never inherit visibility into prior residents’ deposit settlements or payment histories.',
                  },
                ].map((item) => {
                  const Icon = item.icon;
                  return (
                    <div key={item.title} className="rounded-xl border border-slate-200 bg-[#FAFAFB] p-4 space-y-1.5 sm:last:col-span-2">
                      <Icon className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                      <h3 className="text-sm font-bold text-slate-900">{item.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6">
              <ProductSurfacePreview variant="payments" locale={locale} />
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href={companyPath('/technology', locale)}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(companyPath('/technology', locale));
              }}
              className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 text-sm font-semibold"
            >
              <span>{pl ? 'Zobacz technologię i architekturę' : 'Explore Technology & Trust'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
