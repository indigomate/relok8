import React from 'react';
import {
  ArrowRight,
  Code2,
  Database,
  FileCode2,
  KeyRound,
  Lock,
  ShieldCheck,
  Terminal,
  Webhook,
} from 'lucide-react';
import { companyPath } from '../../utils/domains';
import { navigateTo } from '../../utils/router';
import { CompanySubpageHero } from '../../components/company/CompanyLayout';
import { ReadinessBadge } from '../../components/company/CompanyVisuals';

export const CompanyTechnologyPage: React.FC<{ locale: 'en' | 'pl' }> = ({ locale }) => {
  const pl = locale === 'pl';
  const devPortalUrl = locale === 'pl' ? '/pl/developers' : '/developers';

  const pillars = [
    {
      icon: Database,
      title: pl ? 'Dane czasu rzeczywistego i relacyjny graf' : 'Real-time reactive data & relational graph',
      desc: pl
        ? 'Warstwa backendu oparta na Convex utrzymuje reaktywną synchronizację ofert, wątków wiadomości, relacji właściciel–najemca oraz kanonicznego modelu Property DNA.'
        : 'Powered by Convex reactive queries and atomic mutations synchronizing marketplace listings, threads, approvals, and canonical Property DNA records in real time.',
    },
    {
      icon: Lock,
      title: pl ? 'Izolacja najmu i ochrona prywatności' : 'Tenancy boundary & RODO privacy isolation',
      desc: pl
        ? 'Oddzielamy strukturę fizyczną lokalu od prywatnych dokumentów, umów i wpisów finansowych każdego okresu najmu, wspierając zasady RODO.'
        : 'Structural unit details persist while tenancy documents, receipts, and messages remain strictly bounded to active tenancy participants under GDPR / RODO principles.',
    },
    {
      icon: KeyRound,
      title: pl ? 'Tożsamość i uprawnienia według roli' : 'Verified identity & role-bound access',
      desc: pl
        ? 'Logowanie realizuje Clerk z weryfikowanymi tokenami JWT. Uprawnienia na poziomie lokalu (`manage_listing`, `decide_applications`, `manage_handover`) są sprawdzane po stronie serwera.'
        : 'Clerk authentication feeds server-verified identity tokens into explicit per-property relationship checks before any mutation or private read succeeds.',
    },
    {
      icon: ShieldCheck,
      title: pl ? 'Niezmienny dziennik audytu i limity zapytań' : 'Append-only audit trail & rate protection',
      desc: pl
        ? 'Zdarzenia cyklu życia, zgody i operacje administracyjne rejestrujemy w tabeli `auditEvents` z kontrolą limitów zapytań i webhooków.'
        : 'State transitions, relationship changes, and authorization outcomes write structured auditEvents alongside quota controls and webhook idempotency ledgers.',
    },
    {
      icon: Webhook,
      title: pl ? 'Publiczne OpenAPI 3.1 i webhooki HMAC-SHA256' : 'Public OpenAPI 3.1 & HMAC-SHA256 webhooks',
      desc: pl
        ? 'Deweloperzy i partnerzy mogą tworzyć klucze Bearer API (`sandbox` / `live`) i subskrybować zdarzenia najmu oraz ogłoszeń w naszym portalu API.'
        : 'External software and partners integrate via scoped Bearer API credentials and cryptographically signed webhook deliveries for listing and tenancy events.',
    },
    {
      icon: Code2,
      title: pl ? 'Dwujęzyczna warstwa produktowa i AI' : 'Bilingual infrastructure & grounded AI',
      desc: pl
        ? 'Interfejs w pełni wspiera język angielski i polski, wykorzystując bezpieczne cache tłumaczeń oraz ustrukturyzowane zapytania Gemini z cytowaniem źródeł dla Onlo AI.'
        : 'Built-in EN/PL localization with cached listing translations alongside strictly grounded Gemini retrieval pipelines for Onlo.',
    },
  ];

  return (
    <div className="text-left">
      <CompanySubpageHero
        route="company-technology"
        locale={locale}
        status="available"
        kicker={pl ? 'Technologia i bezpieczeństwo' : 'Technology & Trust Architecture'}
        title={
          pl
            ? 'Inżynieria zaprojektowana pod prywatność, niezawodność i otwarte integracje.'
            : 'Engineered for privacy isolation, reliability, and open API infrastructure.'
        }
        subtitle={
          pl
            ? 'Poznaj stos technologiczny stojący za relok8.online, relok8.io oraz naszym portalem deweloperskim i API.'
            : 'A closer look at the security model, relational architecture, and live developer endpoints powering the Relok8 ecosystem.'
        }
        actions={
          <a
            href={devPortalUrl}
            onClick={(e) => {
              e.preventDefault();
              navigateTo(devPortalUrl);
            }}
            className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 text-sm font-semibold"
          >
            <Terminal className="w-4 h-4" aria-hidden="true" />
            <span>{pl ? 'Otwórz portal Developer API (/developers)' : 'Open Developer API portal (/developers)'}</span>
          </a>
        }
      />

      <section className="bg-white py-16 sm:py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {pillars.map((item) => {
              const Icon = item.icon;
              return (
                <article
                  key={item.title}
                  className="rounded-2xl border border-slate-200 bg-[#FAFAFB] p-6 space-y-3"
                >
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 flex items-center justify-center">
                    <Icon className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <h2 className="text-lg font-bold text-slate-900">{item.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </article>
              );
            })}
          </div>

          {/* Developer Ecosystem Bridge */}
          <div className="rounded-2xl bg-[#111827] text-white p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
            <div className="lg:col-span-7 space-y-4">
              <div className="flex flex-wrap items-center gap-2.5">
                <FileCode2 className="w-5 h-5 text-indigo-400" aria-hidden="true" />
                <span className="font-mono text-xs uppercase tracking-wider text-indigo-300 font-semibold">
                  Developer Ecosystem · OpenAPI 3.1
                </span>
                <ReadinessBadge status="available" locale={locale} />
              </div>
              <h2 className="font-[var(--font-display)] text-2xl sm:text-3xl font-semibold text-white">
                {pl
                  ? 'Zarządzaj kluczami API i webhookami w portalu deweloperskim'
                  : 'Create API keys, inspect OpenAPI specs, and test signed webhooks'}
              </h2>
              <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
                {pl
                  ? 'Portal `/developers` zapewnia weryfikację stanu `/api/v1/health`, zakresy uprawnień (`listings:read`, `properties:read`, `tenancies:read`, `webhooks:write`) oraz kolejkowanie testowych zdarzeń podpisanych HMAC-SHA256.'
                  : 'Our /developers workspace lets engineering teams generate hashed Bearer tokens, review endpoint scopes, and inspect HMAC-SHA256 webhook signature verification examples.'}
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <a
                  href={devPortalUrl}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTo(devPortalUrl);
                  }}
                  className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-white px-5 py-2.5 text-sm font-semibold"
                >
                  <span>{pl ? 'Przejdź do /developers' : 'Launch Developer Portal'}</span>
                  <ArrowRight className="w-4 h-4" aria-hidden="true" />
                </a>
                <a
                  href={companyPath('/contact', locale)}
                  onClick={(e) => {
                    e.preventDefault();
                    navigateTo(companyPath('/contact', locale));
                  }}
                  className="min-h-11 inline-flex items-center gap-2 rounded-xl border border-slate-600 hover:bg-slate-800 text-white px-5 py-2.5 text-sm font-semibold"
                >
                  <span>{pl ? 'Skontaktuj się w sprawie integracji' : 'Contact integration team'}</span>
                </a>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-xl bg-slate-950 border border-slate-800 p-4 font-mono text-xs text-slate-300 space-y-2 overflow-x-auto">
              <p className="text-indigo-300"># Endpoints exposed via /developers</p>
              <p>GET  /api/v1/health</p>
              <p>GET  /api/v1/openapi.json</p>
              <p>GET  /api/v1/listings</p>
              <p>GET  /api/v1/properties</p>
              <p>GET  /api/v1/tenancies</p>
              <p className="text-slate-400 pt-1">Auth: Authorization: Bearer r8_...</p>
              <p className="text-slate-400">Events: X-Relok8-Signature (HMAC-SHA256)</p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
