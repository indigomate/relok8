import { CompanySubpath } from '../utils/domains';
import { RouteType } from '../utils/router';

export type ReadinessStatus = 'available' | 'partial' | 'in_development' | 'planned';

export interface CompanySeoEntry {
  subpath: CompanySubpath;
  titleEn: string;
  titlePl: string;
  descEn: string;
  descPl: string;
  breadcrumbEn: string;
  breadcrumbPl: string;
}

export const READINESS_LABELS: Record<
  ReadinessStatus,
  { en: string; pl: string; toneClass: string }
> = {
  available: {
    en: 'Available',
    pl: 'Dostępne',
    toneClass: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  },
  partial: {
    en: 'Partially available',
    pl: 'Częściowo dostępne',
    toneClass: 'bg-violet-50 text-violet-700 border-violet-200',
  },
  in_development: {
    en: 'In development',
    pl: 'W trakcie budowy',
    toneClass: 'bg-slate-100 text-slate-700 border-slate-300',
  },
  planned: {
    en: 'Planned',
    pl: 'Planowane',
    toneClass: 'bg-rose-50 text-rose-700 border-rose-200',
  },
};

export const COMPANY_SEO: Record<string, CompanySeoEntry> = {
  company: {
    subpath: '',
    titleEn: 'Relok8 — The Operating System for Living & Renting | relok8.tech',
    titlePl: 'Relok8 — System operacyjny dla wynajmu i życia w mieszkaniu | relok8.tech',
    descEn:
      'Relok8 connects housing search, lease transitions, daily tenancy operations, landlord workflows, and structured property records into one connected infrastructure.',
    descPl:
      'Relok8 łączy poszukiwanie mieszkania, przejęcie najmu, codzienne zarządzanie najmem, narzędzia dla właścicieli i ustrukturyzowaną historię lokalu w jednej infrastrukturze.',
    breadcrumbEn: 'Company',
    breadcrumbPl: 'Firma',
  },
  'company-vision': {
    subpath: '/vision',
    titleEn: 'Our Vision — From Fragmented Renting to Connected Property Infrastructure | Relok8',
    titlePl: 'Nasza wizja — Od rozproszonego najmu do spójnej infrastruktury | Relok8',
    descEn:
      'Why housing resets on every move, how structured Property DNA solves the discontinuity, and how Relok8 scales from Poland to international markets.',
    descPl:
      'Dlaczego rynek najmu resetuje się przy każdej przeprowadzce, jak Property DNA rozwiązuje ten problem i jak Relok8 rozwija się z Polski na rynki międzynarodowe.',
    breadcrumbEn: 'Vision',
    breadcrumbPl: 'Wizja',
  },
  'company-platform': {
    subpath: '/platform',
    titleEn: 'The Relok8 Platform — Five Connected Layers for Renting & Operations | relok8.tech',
    titlePl: 'Platforma Relok8 — Pięć połączonych warstw najmu i zarządzania | relok8.tech',
    descEn:
      'Explore how Property DNA, Tenant OS, Landlord OS, Onlo AI, and Relok8 Pay architecture work together across the full lifecycle of a home.',
    descPl:
      'Zobacz, jak Property DNA, Tenant OS, Landlord OS, Onlo AI i architektura Relok8 Pay współpracują przez cały cykl życia lokalu.',
    breadcrumbEn: 'Platform',
    breadcrumbPl: 'Platforma',
  },
  // Legacy aliases stay indexable but resolve to the platform overview.
  developers: {
    subpath: '/platform',
    titleEn: 'The Relok8 Platform — Five Connected Layers for Renting & Operations | relok8.tech',
    titlePl: 'Platforma Relok8 — Pięć połączonych warstw najmu i zarządzania | relok8.tech',
    descEn: 'Explore the Relok8 platform for housing discovery, tenancy operations, landlord workflows, and structured property records.',
    descPl: 'Poznaj platformę Relok8 do wyszukiwania lokali, obsługi najmu, pracy właścicieli i uporządkowanych rekordów nieruchomości.',
    breadcrumbEn: 'Platform',
    breadcrumbPl: 'Platforma',
  },
  'company-technology': {
    subpath: '/platform',
    titleEn: 'The Relok8 Platform — Five Connected Layers for Renting & Operations | relok8.tech',
    titlePl: 'Platforma Relok8 — Pięć połączonych warstw najmu i zarządzania | relok8.tech',
    descEn: 'Explore the Relok8 platform for housing discovery, tenancy operations, landlord workflows, and structured property records.',
    descPl: 'Poznaj platformę Relok8 do wyszukiwania lokali, obsługi najmu, pracy właścicieli i uporządkowanych rekordów nieruchomości.',
    breadcrumbEn: 'Platform',
    breadcrumbPl: 'Platforma',
  },
  'company-property-dna': {
    subpath: '/platform/property-dna',
    titleEn: 'Property DNA — Persistent Record for Every Home, Isolated per Tenancy | Relok8',
    titlePl: 'Property DNA — Trwała dokumentacja lokalu z izolacją najmu | Relok8',
    descEn:
      'Canonical unit architecture that keeps physical specifications and structural asset history persistent while strictly isolating private tenant records.',
    descPl:
      'Architektura kanonicznego rekordu lokalu: trwała specyfikacja budynku i ścisła prywatność dokumentów każdego najemcy.',
    breadcrumbEn: 'Property DNA',
    breadcrumbPl: 'Property DNA',
  },
  'company-tenant-os': {
    subpath: '/platform/tenant-os',
    titleEn: 'Tenant OS — The Resident Workspace (relok8.io) | Relok8',
    titlePl: 'Tenant OS — Przestrzeń operacyjna najemcy (relok8.io) | Relok8',
    descEn:
      'A dedicated post-move-in operating system where tenants manage terms, maintenance, files, and early handovers—even before a landlord joins.',
    descPl:
      'Dedykowany system operacyjny najemcy do zarządzania umową, usterkami, dokumentami i cesją — nawet zanim właściciel dołączy do platformy.',
    breadcrumbEn: 'Tenant OS',
    breadcrumbPl: 'Tenant OS',
  },
  'company-landlord-os': {
    subpath: '/platform/landlord-os',
    titleEn: 'Landlord OS — Structured Property & Tenancy Control | Relok8',
    titlePl: 'Landlord OS — Ustrukturyzowane zarządzanie lokalami i najmem | Relok8',
    descEn:
      'Control occupancy, tenant transitions, advertising permissions, maintenance queues, and unit histories from one source of truth.',
    descPl:
      'Kontroluj najem, wnioski o przejęcie umowy, zgody na publikację, usterki i historię lokalu z jednego źródła danych.',
    breadcrumbEn: 'Landlord OS',
    breadcrumbPl: 'Landlord OS',
  },
  'company-onlo': {
    subpath: '/platform/onlo',
    titleEn: 'Onlo AI — Context-Aware Housing Intelligence | Relok8',
    titlePl: 'Onlo AI — Kontekstowa inteligencja mieszkaniowa | Relok8',
    descEn:
      'Grounded bilingual AI guidance across marketplace discovery, rental rules in Poland, document clarity, and supervised tenant-landlord workflows.',
    descPl:
      'Dwujęzyczny asystent AI oparty na zweryfikowanej bazie wiedzy o najmie w Polsce, faktach ogłoszeń i nadzorowanych procesach.',
    breadcrumbEn: 'Onlo AI',
    breadcrumbPl: 'Onlo AI',
  },
  'company-payments': {
    subpath: '/platform/payments',
    titleEn: 'Relok8 Pay — Financial Layer & Transparent Ledger Roadmap | Relok8',
    titlePl: 'Relok8 Pay — Architektura finansowa i plan rozwoju | Relok8',
    descEn:
      'How Relok8 structures scheduled payment ledgers and planned automated rent, deposit, and handover settlement rails—with honest current availability.',
    descPl:
      'Jak Relok8 projektuje rejestry płatności i planowane rozliczenia czynszu oraz kaucji — z przejrzystym statusem obecnej dostępności.',
    breadcrumbEn: 'Relok8 Pay',
    breadcrumbPl: 'Relok8 Pay',
  },
  'company-about': {
    subpath: '/about',
    titleEn: 'About Relok8 — Built in Poland for Connected Housing Operations | relok8.tech',
    titlePl: 'O Relok8 — Budowane w Polsce dla nowoczesnej infrastruktury najmu | relok8.tech',
    descEn:
      'Why we started Relok8 in Lublin, Poland, how our three-domain ecosystem fits together, and our long-term product principles.',
    descPl:
      'Dlaczego zaczęliśmy w Lublinie, jak łączą się trzy domeny Relok8 oraz jakimi zasadami kierujemy się przy budowie produktu.',
    breadcrumbEn: 'About',
    breadcrumbPl: 'O nas',
  },
  'company-contact': {
    subpath: '/contact',
    titleEn: 'Contact Relok8 — Partnerships, Landlords & Press | relok8.tech',
    titlePl: 'Kontakt Relok8 — Partnerstwa, właściciele i prasa | relok8.tech',
    descEn:
      'Reach the Relok8 team directly for landlord pilots, housing partnerships, privacy inquiries, or press.',
    descPl:
      'Skontaktuj się z zespołem Relok8 w sprawie wdrożeń dla właścicieli, partnerstw mieszkaniowych, prywatności lub zapytań prasowych.',
    breadcrumbEn: 'Contact',
    breadcrumbPl: 'Kontakt',
  },
};

export interface PlatformModuleMeta {
  id: 'property-dna' | 'tenant-os' | 'landlord-os' | 'onlo' | 'payments';
  route: RouteType;
  subpath: CompanySubpath;
  status: ReadinessStatus;
  domainTag: string;
  nameEn: string;
  namePl: string;
  summaryEn: string;
  summaryPl: string;
}

export const PLATFORM_MODULES: PlatformModuleMeta[] = [
  {
    id: 'property-dna',
    route: 'company-property-dna',
    subpath: '/platform/property-dna',
    status: 'partial',
    domainTag: 'Core Data Model',
    nameEn: 'Property DNA',
    namePl: 'Property DNA',
    summaryEn:
      'Persistent physical unit profile, address fingerprint, room topology, and verified structural records separated from private tenant history.',
    summaryPl:
      'Trwały profil fizycznego lokalu, unikalny identyfikator adresu i historia techniczna oddzielona od prywatnych danych najemców.',
  },
  {
    id: 'tenant-os',
    route: 'company-tenant-os',
    subpath: '/platform/tenant-os',
    status: 'partial',
    domainTag: 'relok8.io',
    nameEn: 'Tenant OS',
    namePl: 'Tenant OS',
    summaryEn:
      'Dedicated resident workspace for leases, issues, receipts, and planned transitions—useful immediately even if the landlord has not joined yet.',
    summaryPl:
      'Przestrzeń operacyjna mieszkańca na umowę, zgłoszenia, dokumenty i planowane przekazanie lokalu — użyteczna od pierwszego dnia.',
  },
  {
    id: 'landlord-os',
    route: 'company-landlord-os',
    subpath: '/platform/landlord-os',
    status: 'partial',
    domainTag: 'relok8.io',
    nameEn: 'Landlord OS',
    namePl: 'Landlord OS',
    summaryEn:
      'Permissioned workspace to review handover candidates, approve advertising, oversee tenancies, and preserve property continuity.',
    summaryPl:
      'System kontroli dla właścicieli do oceny wniosków, zatwierdzania ogłoszeń, nadzoru najmu i utrzymania ciągłości danych lokalu.',
  },
  {
    id: 'onlo',
    route: 'company-onlo',
    subpath: '/platform/onlo',
    status: 'partial',
    domainTag: 'Intelligence Layer',
    nameEn: 'Onlo AI',
    namePl: 'Onlo AI',
    summaryEn:
      'Bilingual housing intelligence grounded in Polish rental knowledge, listing facts, and supervised reply drafting without fake promises.',
    summaryPl:
      'Dwujęzyczny asystent oparty na zweryfikowanej wiedzy o najmie w Polsce, danych ofert i nadzorowanym przygotowywaniu odpowiedzi.',
  },
  {
    id: 'payments',
    route: 'company-payments',
    subpath: '/platform/payments',
    status: 'planned',
    domainTag: 'Financial Architecture',
    nameEn: 'Relok8 Pay',
    namePl: 'Relok8 Pay',
    summaryEn:
      'Ledger schema designed for scheduled rent, deposit, and takeover fee flows. Live online payment checkout is planned and not yet enabled.',
    summaryPl:
      'Architektura rejestru finansowego dla czynszów, kaucji i opłat rezerwacyjnych. Płatności online są planowane i nie są jeszcze aktywne.',
  },
];
