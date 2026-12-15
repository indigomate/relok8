import React from 'react';
import { ArrowRight, Database, FileCheck2, KeyRound, Lock } from 'lucide-react';
import { companyPath } from '../../utils/domains';
import { navigateTo } from '../../utils/router';
import { CompanySubpageHero } from '../../components/company/CompanyLayout';
import { PropertyDnaIsolationDiagram } from '../../components/company/CompanyVisuals';

export const CompanyPropertyDnaPage: React.FC<{ locale: 'en' | 'pl' }> = ({ locale }) => {
  const pl = locale === 'pl';

  return (
    <div className="text-left">
      <CompanySubpageHero
        route="company-property-dna"
        locale={locale}
        status="partial"
        kicker="Property DNA"
        title={
          pl
            ? 'Trwała tożsamość każdego lokalu — bezpiecznie oddzielona od najemców.'
            : 'A canonical digital record for every home, isolated per tenancy.'
        }
        subtitle={
          pl
            ? 'Property DNA łączy ogłoszenia, Tenant OS i Landlord OS poprzez jeden ustrukturyzowany graf nieruchomości i uprawnień w bazie relacyjnej.'
            : 'Property DNA anchors listings, Tenant OS, and Landlord OS onto one normalized unit graph with deterministic address fingerprinting and time-bounded access control.'
        }
      />

      <section className="bg-white py-16 sm:py-20 border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
          {/* Answer-First GEO Definition */}
          <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-6 text-slate-800 space-y-2">
            <h2 className="text-xs font-mono font-bold text-indigo-900 uppercase tracking-wide">
              {pl ? 'Czym jest Property DNA?' : 'What is Property DNA?'}
            </h2>
            <p className="text-sm text-slate-700 leading-relaxed">
              {pl
                ? 'Property DNA to trwały, kanoniczny model danych dla fizycznej nieruchomości. Przechowuje zweryfikowane parametry techniczne, liczniki i historię lokalu pomiędzy kolejnymi najmami, gwarantując jednocześnie bezwzględną kryptograficzną i logiczną izolację danych prywatnych lokatorów.'
                : 'Property DNA is a persistent canonical data layer for physical rental properties. It preserves verified technical attributes, utility meters, and structural records across tenancies while strictly isolating personal documents, payments, and communication between successive tenants.'}
            </p>
          </div>

          <PropertyDnaIsolationDiagram locale={locale} />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[
              {
                icon: Database,
                title: pl ? 'Kanoniczny schemat lokalu' : 'Canonical property hierarchy',
                desc: pl
                  ? 'System modeluje budynki, mieszkania, pokoje i lokale wynajmu (`properties`) z deterministycznym identyfikatorem adresu (`addressFingerprint`), ograniczając duplikaty ogłoszeń.'
                  : 'Models buildings, apartments, houses, rooms, and rental units with normalized address fingerprints so multiple rooms or transitions stay linked cleanly without accidental cross-leaks.',
              },
              {
                icon: KeyRound,
                title: pl ? 'Relacje z uprawnieniami' : 'Permissioned stakeholder relationships',
                desc: pl
                  ? 'Tabela `propertyRelationships` rozgranicza uprawnienia `view_property`, `manage_listing`, `decide_applications` i `manage_handover` z pełną datą obowiązywania.'
                  : 'Explicit relationship grants separate viewing, editing, listing advertising, candidate decision, and handover rights—never assuming a tenant owns landlord permissions.',
              },
              {
                icon: Lock,
                title: pl ? 'Zero wycieku między najemcami' : 'Strict cross-tenancy boundary',
                desc: pl
                  ? 'Dokumenty (`propertyDocuments`) i wpisy finansowe (`paymentLedgerEntries`) są powiązane z konkretnym `tenancyId` oraz polityką widoczności (`tenant_only`, `landlord_only`, `tenancy_parties`).'
                  : 'Files and payment ledger rows bind strictly to a specific tenancyId and visibility rule so subsequent renters never access a predecessor’s contracts or receipts.',
              },
              {
                icon: FileCheck2,
                title: pl ? 'Co działa dziś, a co powstaje' : 'Current status & roadmap',
                desc: pl
                  ? 'Częściowo dostępne: podstawowy model Property V2, mapowania i relacje działają w Convex. W trakcie budowy: samodzielny panel historii budynku i pełne przejście wszystkich widoków w Relok8 OS.'
                  : 'Partially available: canonical Property V2 tables, address fingerprinting, and sync logic exist in the backend. Full self-serve unit timeline consoles are in development.',
              },
            ].map((item) => {
              const Icon = item.icon;
              return (
                <div key={item.title} className="rounded-2xl border border-slate-200 bg-[#FAFAFB] p-6 space-y-3">
                  <Icon className="w-5 h-5 text-indigo-600" aria-hidden="true" />
                  <h2 className="text-lg font-bold text-slate-900">{item.title}</h2>
                  <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap gap-3">
            <a
              href={companyPath('/platform/tenant-os', locale)}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(companyPath('/platform/tenant-os', locale));
              }}
              className="min-h-11 inline-flex items-center gap-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white px-5 py-2.5 text-sm font-semibold"
            >
              <span>{pl ? 'Dalej: Tenant OS' : 'Next: Explore Tenant OS'}</span>
              <ArrowRight className="w-4 h-4" aria-hidden="true" />
            </a>
            <a
              href={companyPath('/platform/landlord-os', locale)}
              onClick={(e) => {
                e.preventDefault();
                navigateTo(companyPath('/platform/landlord-os', locale));
              }}
              className="min-h-11 inline-flex items-center gap-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-800 px-5 py-2.5 text-sm font-semibold"
            >
              <span>{pl ? 'Zobacz Landlord OS' : 'View Landlord OS'}</span>
            </a>
          </div>
        </div>
      </section>
    </div>
  );
};
