import React, { useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'motion/react';
import { ArrowUpRight, BookOpenCheck, Brain, Building2, CalendarDays, CheckCircle2, ClipboardList, CreditCard, Database, FileCheck2, FileText, Home, KeyRound, Layers, Lock, MessageSquare, ShieldCheck, Wallet, Wrench } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { PLATFORM_MODULES } from '../../data/companyContent';
import { companyPath } from '../../utils/domains';
import { AnimatedBeam } from './ui/AnimatedBeam';
import { CorporateLink, CorporateReadiness, tr, type CompanyLocale } from './CompanyPageSystem';

type DemoItem = { label: string; icon: LucideIcon; heading: string; detail: string; rows: { title: string; caption: string; icon?: LucideIcon; state?: string }[] };

function DemoFrame({ locale, title, icon: Icon, children }: { locale: CompanyLocale; title: string; icon: LucideIcon; children: React.ReactNode }) {
  return <div className="r8-demo-frame" data-demo-frame><div className="r8-demo-window"><div className="r8-demo-top"><span><Icon size={19} strokeWidth={1.7} aria-hidden="true" />{title}</span><small>{tr(locale, 'Concept preview', 'Model koncepcyjny')}</small></div>{children}</div></div>;
}

function DemoControls({ items, selected, setSelected, label }: { items: { label: string; icon: LucideIcon }[]; selected: number; setSelected: (index: number) => void; label: string }) {
  return <div className="r8-demo-controls" role="group" aria-label={label}>{items.map(({ label: itemLabel, icon: Icon }, index) => <button key={itemLabel} type="button" aria-pressed={selected === index} onClick={() => setSelected(index)}><Icon size={16} strokeWidth={1.6} aria-hidden="true" /><span>{itemLabel}</span></button>)}</div>;
}

function DemoRows({ items }: { items: DemoItem['rows'] }) {
  return <div className="r8-demo-rows">{items.map(({ title, caption, icon: Icon = FileText, state }) => <div key={title} className="r8-demo-row"><span className="r8-demo-row-icon"><Icon size={19} strokeWidth={1.6} aria-hidden="true" /></span><div><strong>{title}</strong><small>{caption}</small></div>{state && <span className="r8-demo-row-state">{state}</span>}</div>)}</div>;
}

export function WorkspaceDemo({ locale, variant }: { locale: CompanyLocale; variant: 'tenant' | 'landlord' }) {
  const tenant = variant === 'tenant';
  const t = (en: string, pl: string) => tr(locale, en, pl);
  const items: DemoItem[] = tenant ? [
    { label: t('Overview', 'Przegląd'), icon: Home, heading: t('My Place', 'Moje miejsce'), detail: t('The important details around one tenancy.', 'Najważniejsze informacje o jednym najmie.'), rows: [
      { title: t('Rental period', 'Okres najmu'), caption: t('01 Sep – 30 Jun · example', '01 wrz – 30 cze · przykład'), icon: CalendarDays },
      { title: t('Monthly rent', 'Czynsz miesięczny'), caption: t('Example schedule, not a payment', 'Przykładowy harmonogram, nie płatność'), state: '1 650 PLN', icon: Wallet },
    ] },
    { label: t('Documents', 'Dokumenty'), icon: FileText, heading: t('Private vault', 'Prywatny sejf'), detail: t('Records scoped to this tenancy, not shared with the next resident.', 'Dokumenty tylko dla tego najmu, bez dostępu kolejnego lokatora.'), rows: [
      { title: t('Lease agreement', 'Umowa najmu'), caption: t('Sample private document', 'Przykładowy dokument prywatny'), icon: Lock },
      { title: t('Handover protocol', 'Protokół przekazania'), caption: t('Tenancy parties only', 'Tylko strony najmu'), icon: FileCheck2 },
    ] },
    { label: t('Maintenance', 'Usterki'), icon: Wrench, heading: t('Maintenance history', 'Historia usterek'), detail: t('Track issues with context, photos and status.', 'Śledź zgłoszenia z opisem, zdjęciami i statusem.'), rows: [
      { title: t('Heating valve', 'Zawór ogrzewania'), caption: t('Example maintenance ticket', 'Przykładowe zgłoszenie'), icon: Wrench, state: t('Open', 'Otwarte') },
      { title: t('Kitchen light', 'Światło w kuchni'), caption: t('Example completed record', 'Przykładowy zamknięty zapis'), icon: CheckCircle2, state: t('Resolved', 'Rozwiązane') },
    ] },
    { label: t('Handover', 'Przekazanie'), icon: KeyRound, heading: t('Plan the next move', 'Zaplanuj przeprowadzkę'), detail: t('Ask for consent before arranging a replacement.', 'Poproś o zgodę przed organizacją zastępstwa.'), rows: [
      { title: t('Proposed move-out date', 'Planowana data wyprowadzki'), caption: t('Example handover preparation', 'Przykładowe przygotowanie przekazania'), icon: CalendarDays },
      { title: t('Landlord approval', 'Zgoda właściciela'), caption: t('Consent must be recorded separately', 'Zgoda musi zostać zapisana oddzielnie'), icon: ShieldCheck, state: t('Required', 'Wymagana') },
    ] },
  ] : [
    { label: t('Portfolio', 'Portfel'), icon: Building2, heading: t('Property overview', 'Przegląd lokali'), detail: t('A sample portfolio view, not real occupancy data.', 'Przykładowy widok portfela, nie rzeczywiste dane.'), rows: [
      { title: t('Apartment A', 'Mieszkanie A'), caption: t('Persistent property record', 'Trwały rekord lokalu'), icon: Building2, state: t('Occupied', 'Zajęte') },
      { title: t('Apartment B', 'Mieszkanie B'), caption: t('Transition under review', 'Przekazanie w ocenie'), icon: Building2, state: t('Review', 'Ocena') },
      { title: t('Apartment C', 'Mieszkanie C'), caption: t('Example unit availability', 'Przykładowa dostępność'), icon: Building2, state: t('Available', 'Dostępne') },
    ] },
    { label: t('Approvals', 'Zgody'), icon: ClipboardList, heading: t('Two distinct decisions', 'Dwie odrębne decyzje'), detail: t('Permission to advertise is not permission to hand over a lease.', 'Zgoda na ogłoszenie nie jest zgodą na cesję najmu.'), rows: [
      { title: t('Advertising permission', 'Zgoda na publikację'), caption: t('Example recorded decision', 'Przykładowa zapisana decyzja'), icon: CheckCircle2, state: t('Granted', 'Udzielona') },
      { title: t('Replacement candidate', 'Kandydat na zastępstwo'), caption: t('Separate landlord review', 'Oddzielna ocena właściciela'), icon: ShieldCheck, state: t('Pending', 'Oczekuje') },
    ] },
    { label: t('History', 'Historia'), icon: Layers, heading: t('Property continuity', 'Ciągłość lokalu'), detail: t('Keep unit facts when tenancies change; do not inherit private records.', 'Zachowaj fakty o lokalu, bez przejmowania prywatnych danych.'), rows: [
      { title: t('Structural maintenance', 'Utrzymanie techniczne'), caption: t('Unit-level history', 'Historia na poziomie lokalu'), icon: Wrench, state: t('Persistent', 'Trwałe') },
      { title: t('Past tenant documents', 'Dokumenty poprzedniego najmu'), caption: t('Not visible to the next resident', 'Niewidoczne dla kolejnego lokatora'), icon: Lock, state: t('Isolated', 'Oddzielone') },
    ] },
  ];
  const [selected, setSelected] = useState(0);
  const reduce = useReducedMotion();
  const item = items[selected];
  return <DemoFrame locale={locale} title={tenant ? 'Tenant OS · relok8.io' : 'Landlord OS · relok8.io'} icon={tenant ? Home : Building2}>
    <DemoControls items={items} selected={selected} setSelected={setSelected} label={t('Workspace preview views', 'Widoki podglądu systemu')} />
    <div className="r8-demo-content" aria-live="polite">
      <motion.div key={selected} initial={reduce ? false : { opacity: .7, y: 5 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: reduce ? 0 : .25, ease: [.22, 1, .36, 1] }}>
        {tenant && selected === 0 && <div className="r8-demo-home-photo"><img src="/images/home-hero-katowice.webp" alt={t('Illustrative apartment interior', 'Przykładowe wnętrze mieszkania')} width={1600} height={1068} /><span><Home size={17} aria-hidden="true" />{t('Example home', 'Przykładowy lokal')}</span></div>}
        <div className="r8-demo-heading"><h3>{item.heading}</h3><p>{item.detail}</p></div><DemoRows items={item.rows} />
      </motion.div>
    </div>
  </DemoFrame>;
}

const moduleIcons = { 'property-dna': Layers, 'tenant-os': Home, 'landlord-os': Building2, onlo: Brain, payments: Wallet } as const;

export function PlatformTopology({ locale }: { locale: CompanyLocale }) {
  const [selected, setSelected] = useState(0);
  const t = (en: string, pl: string) => tr(locale, en, pl);
  const mod = PLATFORM_MODULES[selected];
  const containerRef = useRef<HTMLDivElement>(null);
  const hubRef = useRef<HTMLButtonElement>(null);
  const tenantRef = useRef<HTMLButtonElement>(null);
  const landlordRef = useRef<HTMLButtonElement>(null);
  const onloRef = useRef<HTMLButtonElement>(null);
  const payRef = useRef<HTMLButtonElement>(null);
  const refs = [hubRef, tenantRef, landlordRef, onloRef, payRef];
  const inView = useInView(containerRef, { once: true, amount: .3 });
  return <div className="r8-topology-frame" data-demo-frame>
    <div className="r8-topology-head"><span>{t('Connected architecture', 'Połączona architektura')}</span><small>{t('Concept preview', 'Model koncepcyjny')}</small></div>
    <div ref={containerRef} className="r8-topology" role="group" aria-label={t('Select a platform layer', 'Wybierz warstwę platformy')}>
      {PLATFORM_MODULES.map((item, index) => {const Icon = moduleIcons[item.id]; return <button key={item.id} ref={refs[index]} type="button" data-layer={item.id} aria-pressed={selected === index} onClick={() => setSelected(index)} className={`r8-topology-node r8-topology-${item.id}`}><Icon size={25} strokeWidth={1.5} aria-hidden="true" /><strong>{t(item.nameEn,item.namePl)}</strong><small>{index === 0 ? t('Shared home record','Wspólny rekord') : item.id === 'payments' ? t('Planned','Planowane') : item.id === 'onlo' ? t('Intelligence','Inteligencja') : 'relok8.io'}</small></button>})}
      <div className="r8-topology-paths" aria-hidden="true" />
      {inView && refs.slice(1).map((ref, index) => <AnimatedBeam key={index} containerRef={containerRef} fromRef={hubRef} toRef={ref} pathColor="#667397" pathWidth={1.3} pathOpacity={.65} gradientStartColor="#818cf8" gradientStopColor="#e0e7ff" duration={1.7} delay={index * .12} repeat={0} />)}
    </div>
    <div className="r8-topology-detail" aria-live="polite"><div><strong>{t(mod.nameEn,mod.namePl)}</strong><CorporateReadiness locale={locale} status={mod.status} /></div><p>{t(mod.summaryEn,mod.summaryPl)}</p><CorporateLink href={companyPath(mod.subpath,locale)} variant="text">{t('Explore this layer','Poznaj tę warstwę')}</CorporateLink></div>
  </div>;
}

export function DnaRecordDemo({ locale }: { locale: CompanyLocale }) {
  const t = (en: string, pl: string) => tr(locale, en, pl);
  const items = [{ label: t('Property facts','Fakty o lokalu'), icon: Home }, { label: t('Tenancy A','Najem A'), icon: Lock }, { label: t('Tenancy B','Najem B'), icon: Lock }];
  const [selected, setSelected] = useState(0);
  return <DemoFrame locale={locale} title="Property DNA" icon={Database}>
    <div className="r8-dna-record-photo"><img src="/images/listing_wroclaw_nordic_1790621466153.jpg" width={1200} height={896} alt={t('Illustrative apartment interior','Przykładowe wnętrze mieszkania')} /><div><span>{t('Canonical unit','Kanoniczny lokal')}</span><strong>R8 · HOME · EXAMPLE</strong></div></div>
    <DemoControls items={items} selected={selected} setSelected={setSelected} label={t('Choose a record boundary','Wybierz zakres rekordu')} />
    <div className="r8-demo-content" aria-live="polite"><div className="r8-demo-heading"><h3>{selected === 0 ? t('What stays with the home','Co pozostaje z lokalem') : t('An isolated tenancy record','Oddzielny rekord najmu')}</h3><p>{selected === 0 ? t('Persistent facts, not private personal information.','Trwałe fakty, nie prywatne dane osobowe.') : t('This example represents a separate authorized data boundary.','Ten przykład pokazuje oddzielny zakres uprawnień.')}</p></div>
      <DemoRows items={selected === 0 ? [{ title:t('Physical layout','Układ lokalu'),caption:t('Address fingerprint, unit and rooms','Identyfikator adresu, lokal i pokoje'),icon:Layers},{title:t('Technical history','Historia techniczna'),caption:t('Fixtures and structural maintenance','Wyposażenie i utrzymanie techniczne'),icon:Wrench}] : [{title:t('Lease & attachments','Umowa i załączniki'),caption:t('Private to the selected tenancy','Prywatne dla wybranego najmu'),icon:Lock},{title:t('Receipts & conversations','Potwierdzenia i rozmowy'),caption:t('Not inherited by another tenancy','Nie przechodzą do innego najmu'),icon:ShieldCheck}]} />
    </div>
  </DemoFrame>;
}

export function OnloWorkflowDemo({ locale }: { locale: CompanyLocale }) {
  const t = (en: string, pl: string) => tr(locale, en, pl);
  const items = [
    { label:t('Listing clarity','Dane oferty'), icon:BookOpenCheck, prompt:t('Is the administration fee included?','Czy czynsz administracyjny jest wliczony?'), evidence:t('Sample listing · fee not marked as included','Przykładowa oferta · opłata nieoznaczona jako wliczona'), response:t('The example listing does not confirm that the administration fee is included. Ask the landlord to confirm the total monthly amount.','Przykładowa oferta nie potwierdza wliczenia czynszu administracyjnego. Poproś właściciela o potwierdzenie pełnej miesięcznej kwoty.') },
    { label:t('Handover','Przekazanie'), icon:KeyRound, prompt:t('Can I arrange a replacement tenant?','Czy mogę znaleźć kolejnego najemcę?'), evidence:t('Sample tenancy · consent not recorded','Przykładowy najem · brak zapisanej zgody'), response:t('Start by checking the agreement and requesting explicit landlord consent. Finding a candidate does not itself approve a lease transfer.','Najpierw sprawdź umowę i poproś o wyraźną zgodę właściciela. Znalezienie kandydata nie oznacza zatwierdzenia cesji.') },
    { label:t('Reply draft','Szkic odpowiedzi'), icon:MessageSquare, prompt:t('Help me ask about the handover date.','Pomóż zapytać o termin przekazania.'), evidence:t('Example message context · user review required','Przykładowy kontekst rozmowy · wymagana weryfikacja'), response:t('Hello, could we confirm the proposed handover date and the next steps before I arrange the move?','Dzień dobry, czy możemy potwierdzić planowany termin przekazania lokalu i kolejne kroki przed przeprowadzką?') },
  ];
  const [selected,setSelected] = useState(0);
  const item=items[selected];
  return <DemoFrame locale={locale} title="Onlo AI" icon={Brain}><DemoControls items={items} selected={selected} setSelected={setSelected} label={t('Choose an assistant workflow','Wybierz zadanie asystenta')} /><div className="r8-demo-content r8-onlo-demo" aria-live="polite"><div className="r8-onlo-question"><small>{t('Example question','Przykładowe pytanie')}</small><p>{item.prompt}</p></div><div className="r8-onlo-evidence"><BookOpenCheck size={18} aria-hidden="true" /><span>{item.evidence}</span></div><div className="r8-onlo-answer"><span><img src="/onlo-icon.svg" alt="" width={24} height={24} />{t('Illustrative response','Przykładowa odpowiedź')}</span><p>{item.response}</p></div><div className="r8-demo-boundary"><ShieldCheck size={16} aria-hidden="true" />{t('Human review · Nothing is sent or changed','Weryfikacja człowieka · Nic nie jest wysyłane ani zmieniane')}</div></div></DemoFrame>;
}

export function LedgerDemo({ locale }: { locale: CompanyLocale }) {
  const t = (en: string, pl: string) => tr(locale, en, pl);
  const [selected,setSelected] = useState(0);
  const items = [{label:t('Schedule','Harmonogram'),icon:CalendarDays},{label:t('Provider layer','Dostawca płatności'),icon:CreditCard}];
  return <DemoFrame locale={locale} title="Relok8 Pay" icon={Wallet}><DemoControls items={items} selected={selected} setSelected={setSelected} label={t('Ledger architecture view','Widok architektury rejestru')} /><div className="r8-demo-content" aria-live="polite"><div className="r8-demo-heading"><h3>{selected === 0 ? t('Tenancy ledger model','Model rejestru najmu') : t('Payment processing roadmap','Plan przetwarzania płatności')}</h3><p>{selected === 0 ? t('Illustrative ledger entries, not transactions.','Przykładowe wpisy, nie transakcje.') : t('External regulated provider integration is planned.','Planowana integracja z regulowanym dostawcą.')}</p></div><DemoRows items={selected === 0 ? [
    { title:t('Rent schedule','Harmonogram czynszu'), caption:t('Example · not a payment','Przykład · nie płatność'), state:'1 650 PLN', icon:CalendarDays },{title:t('Deposit record','Zapis kaucji'),caption:t('No active online escrow','Brak aktywnego depozytu online'),state:t('Planned','Planowane'),icon:Lock},{title:t('Handover entry','Zapis przekazania'),caption:t('Linked to tenancy','Powiązany z najmem'),state:t('Model','Model'),icon:FileText}
  ] : [{title:t('Payment provider','Dostawca płatności'),caption:t('Requires provider onboarding and integration','Wymaga wdrożenia dostawcy i integracji'),icon:CreditCard,state:t('Planned','Planowane')},{title:t('Checkout','Płatność online'),caption:t('Not enabled; no funds are processed','Nieaktywna; brak przetwarzania środków'),icon:ShieldCheck,state:t('Disabled','Nieaktywna')}]}/><div className="r8-demo-boundary"><Lock size={16} aria-hidden="true" />{t('No live checkout or client funds held','Brak płatności online i przechowywania środków')}</div></div></DemoFrame>;
}
