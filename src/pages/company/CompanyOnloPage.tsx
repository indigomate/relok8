import React from 'react';
import { ArrowRight, BookOpenCheck, CheckCircle2, Languages, ShieldCheck, Sparkles } from 'lucide-react';
import { companyPath } from '../../utils/domains';
import { navigateTo } from '../../utils/router';
import { CompanySubpageHero } from '../../components/company/CompanyLayout';
import { ProductSurfacePreview } from '../../components/company/CompanyVisuals';

export const CompanyOnloPage: React.FC<{ locale: 'en' | 'pl' }> = ({ locale }) => {
  const pl = locale === 'pl';
  const helpUrl = locale === 'pl' ? '/pl/help' : '/help';

  return (
    <div className="text-left">
      <CompanySubpageHero
        route="company-onlo"
        locale={locale}
        status="partial"
        kicker="Onlo AI"
        title={
          pl
            ? 'Kontekstowa inteligencja mieszkaniowa oparta na faktach — nie zgadywaniu.'
            : 'Context-aware housing intelligence built on verified records, not hallucinations.'
        }
        subtitle={
          pl
            ? 'Onlo tłumaczy zawiłości najmu w Polsce, weryfikuje niespójności w ogłoszeniach i przygotowuje szkice odpowiedzi — zawsze pod kontrolą człowieka.'
            : 'Onlo explains Polish renting mechanics, surfaces contradictions in listing facts, and prepares supervised reply drafts—without fabricating consent or legal outcomes.'
        }
        actions={
          <a
            href={helpUrl}
            onClick={(e) => {
              e.preventDefault();
              navigateTo(helpUrl);
            }}
            className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 text-sm font-semibold"
          >
            <span>{pl ? 'Wypróbuj Onlo w Centrum Pomocy' : 'See Onlo in Help Center'}</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </a>
        }
      />

      <section className="bg-white py-16 sm:py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          {/* Answer-First GEO Definition */}
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-6 text-slate-800 space-y-2">
            <h2 className="text-xs font-mono font-bold text-indigo-900 uppercase tracking-wide">
              {pl ? 'Czym jest Onlo AI?' : 'What is Onlo AI?'}
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              {pl
                ? 'Onlo to inteligentny asystent kontekstowy zintegrowany z platformą Relok8. Zamiast generować ogólnikowe odpowiedzi, Onlo bazuje na parametrach konkretnego lokalu, terminach umowy oraz polskich przepisach meldunkowych i procedurze cesji (art. 680 K.c.).'
                : 'Onlo is a context-aware AI assistant embedded directly within Relok8. Grounded in verified property attributes, lease timelines, and Polish municipal regulations, Onlo guides tenants and landlords through compliant rental operations without legal hallucinations.'}
            </p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-5">
              <h2 className="font-[var(--font-display)] text-2xl sm:text-3xl font-semibold text-slate-900">
                {pl ? 'Zaprojektowany do ścisłej weryfikacji faktów' : 'Engineered with strict grounding guardrails'}
              </h2>
              <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
                {pl
                  ? 'W nieruchomościach zmyślona odpowiedź AI kosztuje czas i pieniądze. Dlatego Onlo korzysta z mechanizmu wyszukiwania zweryfikowanej wiedzy prawnej i faktycznych pól ogłoszenia, cytując źródła `[0]`, `[1]` oraz oznaczając sytuacje wymagające potwierdzenia u człowieka.'
                  : 'In housing, plausible-sounding AI guesses create real financial risk. Onlo retrieves from a curated bilingual housing knowledge base and live listing records, attaches explicit source citations and confidence levels, and refuses to assert unverified landlord consent or payment guarantees.'}
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                {[
                  {
                    icon: BookOpenCheck,
                    title: pl ? 'Cytowania ze źródeł' : 'Source-grounded answers',
                    desc: pl ? 'Każda odpowiedź odwołuje się do zweryfikowanych artykułów i danych lokalu.' : 'Matches curated official guidance and listing records.',
                  },
                  {
                    icon: Languages,
                    title: pl ? 'Dwujęzyczne wsparcie' : 'EN / PL fluency',
                    desc: pl ? 'Wyjaśnia czynsz, kaucję, cesję i meldunek po polsku oraz po angielsku.' : 'Explains czynsz, kaucja, cesja, and meldunek clearly.',
                  },
                  {
                    icon: Sparkles,
                    title: pl ? 'Szkice odpowiedzi w skrzynce' : 'Supervised thread drafts',
                    desc: pl ? 'Przygotowuje wersję roboczą do zatwierdzenia i edycji przez użytkownika.' : 'Generates editable draft replies rather than sending autonomously.',
                  },
                  {
                    icon: ShieldCheck,
                    title: pl ? 'Kontrola bezpieczeństwa' : 'Strict scope boundaries',
                    desc: pl ? 'Onlo nie zmienia automatycznie rekordów i nie zastępuje porady prawnej.' : 'Never silently mutates records or substitutes for legal counsel.',
                  },
                ].map((f) => {
                  const Icon = f.icon;
                  return (
                    <div key={f.title} className="rounded-xl border border-slate-200 bg-[#FAFAFB] p-4 space-y-1.5">
                      <Icon className="w-4 h-4 text-indigo-600" aria-hidden="true" />
                      <h3 className="text-sm font-bold text-slate-900">{f.title}</h3>
                      <p className="text-xs text-slate-600 leading-relaxed">{f.desc}</p>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="lg:col-span-6">
              <ProductSurfacePreview variant="onlo" locale={locale} />
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 bg-[#FAFAFB] p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-6">
            <div className="space-y-1.5 max-w-2xl">
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-700">
                <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                <span>{pl ? 'Status realizacji Onlo AI' : 'Implementation status'}</span>
              </div>
              <p className="text-sm text-slate-700 leading-relaxed">
                {pl
                  ? 'Częściowo dostępne: globalny asystent Onlo, analiza konkretnych ofert oraz szkice odpowiedzi w wiadomościach działają dziś z wykorzystaniem Gemini i bazy wiedzy Relok8. Głębsza automatyzacja cyklu życia w Tenant OS i Landlord OS jest w trakcie budowy.'
                  : 'Partially available: Global Q&A, listing-scoped analysis, and supervised inbox reply drafts are live today via Gemini and Relok8 knowledge retrieval. Deeper operational workflows inside Tenant OS and Landlord OS are in development.'}
              </p>
            </div>
            <a
              href={companyPath('/platform/payments', locale)}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(companyPath('/platform/payments', locale));
              }}
              className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 text-sm font-semibold shrink-0"
            >
              <span>{pl ? 'Dalej: Relok8 Pay' : 'Next: Relok8 Pay'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
