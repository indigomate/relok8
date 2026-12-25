import React from 'react';
import { CorporateNext, CorporatePage, CorporateSection, tr, type CompanyLocale } from '../../components/company/CompanyPageSystem';
import { PlatformExplorer } from '../../components/company/PlatformExplorer';
import { PlatformCards } from '../../components/company/PlatformCards';

export const CompanyPlatformPage: React.FC<{locale:CompanyLocale}> = ({locale}) => {
  const t=(en:string,pl:string)=>tr(locale,en,pl);
  return <CorporatePage name="platform">
    <PlatformExplorer locale={locale}/>
    <PlatformCards locale={locale}/>
    <CorporateSection id="platform-domains" tone="soft" title={t('Three entry points. One connected platform.','Trzy punkty wejścia. Jedna platforma.')}><div className="r8-domain-strip">{[
      {domain:'relok8.online',title:t('Discover','Odkrywaj'),desc:t('Public property search and lease transition marketplace.','Publiczne wyszukiwanie lokali i marketplace cesji.')},
      {domain:'relok8.io',title:t('Operate','Zarządzaj'),desc:t('Tenant and landlord workspaces with relationship-based access.','Przestrzenie najemców i właścicieli z dostępem opartym na relacji.')},
      {domain:'relok8.tech',title:t('Understand','Poznaj'),desc:t('Corporate vision, infrastructure, product architecture and partnerships.','Wizja firmy, infrastruktura, architektura i partnerstwa.')}
    ].map((d)=><div key={d.domain}><span>{d.domain}</span><h3>{d.title}</h3><p>{d.desc}</p></div>)}</div></CorporateSection>
    <CorporateNext locale={locale} title={t('The home is the foundation.','Lokal jest podstawą.')} link={{path:'/platform/property-dna',label:t('Explore Property DNA','Poznaj Property DNA')}} secondary={{path:'/contact',label:t('Contact us','Kontakt')}}/>
  </CorporatePage>;
};
