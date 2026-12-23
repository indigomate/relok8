import React from 'react';
import { Building2, ClipboardList, FileCheck2, History, ShieldCheck, UsersRound } from 'lucide-react';
import { companyPath } from '../../utils/domains';
import { CorporateFeatures, CorporateHero, CorporateLink, CorporateNext, CorporatePage, CorporateSection, CorporateStatus, corporateAppHref, tr, type CompanyLocale } from '../../components/company/CompanyPageSystem';
import { WorkspaceDemo } from '../../components/company/CompanyProductDemos';

export const CompanyLandlordOsPage: React.FC<{locale:CompanyLocale}>=({locale})=>{
  const t=(en:string,pl:string)=>tr(locale,en,pl);
  return <CorporatePage name="landlord-os">
    <CorporateHero route="company-landlord-os" locale={locale} kicker="Landlord OS" status="partial" title={t('Know every property.','Znaj każdy lokal.')} highlight={t('Manage every tenancy.','Zarządzaj każdym najmem.')} description={t('A structured workspace for the people behind the properties. Bring occupancy, approvals and property relationships into one connected operating environment.','Uporządkowana przestrzeń dla osób zarządzających lokalami. Połącz obłożenie, zgody i relacje nieruchomości w jednym środowisku operacyjnym.')} visual={<WorkspaceDemo locale={locale} variant="landlord"/>} actions={<><CorporateLink href={corporateAppHref('io',locale,'/landlord')}>{t('Open Landlord OS','Otwórz Landlord OS')}</CorporateLink><CorporateLink href={companyPath('/contact',locale)} variant="secondary">{t('Discuss a pilot','Porozmawiajmy o pilotażu')}</CorporateLink></>}/>
    <CorporateSection id="landlord-control" title={t('Control without losing context.','Kontrola bez utraty kontekstu.')} description={t('From a single apartment to a portfolio, property identity and the tenancy relationship remain connected, with access based on explicit rights.','Od pojedynczego mieszkania po portfel — tożsamość lokalu i relacja najmu pozostają połączone dzięki jawnym uprawnieniom.')}><CorporateFeatures features={[
      {icon:Building2,title:t('Property portfolio','Portfel nieruchomości'),description:t('Organize buildings, apartments and units around persistent property records.','Porządkuj budynki, mieszkania i pokoje wokół trwałych rekordów lokali.')},
      {icon:UsersRound,title:t('Occupancy context','Kontekst najmu'),description:t('Understand authorized tenancy relationships and upcoming transitions.','Zrozum uprawnione relacje najmu i nadchodzące zmiany.')},
      {icon:FileCheck2,title:t('Listing permissions','Zgody na ogłoszenia'),description:t('Approve advertising independently of the decision on an incoming candidate.','Zatwierdzaj publikację niezależnie od decyzji o kandydacie.')},
      {icon:ShieldCheck,title:t('Candidate decisions','Decyzje o kandydatach'),description:t('Keep application decisions explicit, attributable and separate from publishing.','Zachowaj jawne, przypisane decyzje o wnioskach, osobno od publikacji.')},
      {icon:ClipboardList,title:t('Maintenance workflows','Obsługa usterek'),description:t('Structure reported issues around the correct unit and tenancy.','Porządkuj zgłoszenia według właściwego lokalu i najmu.')},
      {icon:History,title:t('Property history','Historia lokalu'),description:t('Preserve authorized unit-level history across changes of resident.','Zachowuj uprawnioną historię lokalu przy zmianach najemcy.')}
    ]}/></CorporateSection>
    <CorporateSection id="landlord-status" tone="soft" title={t('Explicit approvals. Accountable decisions.','Jawne zgody. Odpowiedzialne decyzje.')}><CorporateStatus locale={locale} status="partial" available={t('Email-bound invitations, approval workflows at /approvals and the /landlord workspace are implemented.','Zaproszenia powiązane z adresem e-mail, procesy zgód w /approvals i przestrzeń /landlord są wdrożone.')} next={t('Portfolio analytics, expanded maintenance operations and automated billing remain in development.','Analityka portfela, rozbudowana obsługa usterek i automatyczne rozliczenia są w trakcie rozwoju.')}/></CorporateSection>
    <CorporateNext locale={locale} title={t('A persistent record behind every decision.','Trwały rekord za każdą decyzją.')} link={{path:'/platform/property-dna',label:'Property DNA'}} secondary={{path:'/platform/payments',label:'Relok8 Pay'}}/>
  </CorporatePage>;
};
