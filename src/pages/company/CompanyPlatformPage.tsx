import React from 'react';
import { ArrowUpRight, MessageSquare, Building2, Home, Layers, Wallet } from 'lucide-react';
import { companyPath } from '../../utils/domains';
import { PLATFORM_MODULES } from '../../data/companyContent';
import { CorporateHero, CorporateLink, CorporateNext, CorporatePage, CorporateReadiness, CorporateSection, followCorporateLink, tr, type CompanyLocale } from '../../components/company/CompanyPageSystem';
import { PlatformTopology } from '../../components/company/CompanyProductDemos';

const icons = { 'property-dna':Layers,'tenant-os':Home,'landlord-os':Building2,onlo:MessageSquare,payments:Wallet } as const;

export const CompanyPlatformPage: React.FC<{locale:CompanyLocale}> = ({locale}) => {
  const t=(en:string,pl:string)=>tr(locale,en,pl);
  return <CorporatePage name="platform">
    <CorporateHero route="company-platform" locale={locale} kicker={t('The Relok8 platform','Platforma Relok8')} title={t('One system.','Jeden system.')} highlight={t('Five connected layers.','Pięć połączonych warstw.')} description={t('Discovery, the rental workspace, property continuity, intelligence and planned financial architecture — built around one home, not disconnected transactions.','Wyszukiwanie, zarządzanie najmem, ciągłość lokalu, inteligencja i planowana architektura finansowa — wokół jednego mieszkania, a nie odrębnych transakcji.')} visual={<PlatformTopology locale={locale}/>} actions={<CorporateLink href={companyPath('/platform/property-dna',locale)}>{t('Explore Property DNA','Poznaj Property DNA')}</CorporateLink>} />
    <CorporateSection id="platform-products" eyebrow={t('Connected by design','Połączone w projekcie')} title={t('The product ecosystem.','Ekosystem produktów.')} description={t('Explore the responsibility and current implementation status of each product.','Poznaj rolę i aktualny stan wdrożenia każdego produktu.')}>
      <div className="r8-platform-bento">{PLATFORM_MODULES.map((mod,index)=>{
        const Icon=icons[mod.id], href=companyPath(mod.subpath,locale);
        return <a key={mod.id} href={href} onClick={(event)=>followCorporateLink(event,href)} className={`r8-platform-tile ${index===0?'r8-platform-tile-anchor':''}`}>
          <div className="r8-platform-tile-top"><span className="r8-corp-feature-icon"><Icon size={24} strokeWidth={1.6} aria-hidden="true"/></span><CorporateReadiness status={mod.status} locale={locale}/></div>
          <div><h3>{t(mod.nameEn,mod.namePl)}</h3><p>{t(mod.summaryEn,mod.summaryPl)}</p></div>
          {index===0&&<div className="r8-tile-property"><img src="/images/listing_krakow_loft_1790621454348.jpg" alt={t('Illustrative physical property','Przykładowe mieszkanie')} width={1200} height={896} loading="lazy"/><div><Layers size={21} strokeWidth={1.5} aria-hidden="true"/><strong>Property DNA</strong><small>{t('One persistent home record','Jeden trwały rekord lokalu')}</small></div></div>}
          <span className="r8-platform-tile-link">{t('Explore architecture','Poznaj architekturę')}<ArrowUpRight size={17} strokeWidth={1.7} aria-hidden="true"/></span>
        </a>;
      })}</div>
    </CorporateSection>
    <CorporateSection id="platform-domains" tone="soft" title={t('Three entry points. One connected platform.','Trzy punkty wejścia. Jedna platforma.')}><div className="r8-domain-strip">{[
      {domain:'relok8.online',title:t('Discover','Odkrywaj'),desc:t('Public property search and lease transition marketplace.','Publiczne wyszukiwanie lokali i marketplace cesji.')},
      {domain:'relok8.io',title:t('Operate','Zarządzaj'),desc:t('Tenant and landlord workspaces with relationship-based access.','Przestrzenie najemców i właścicieli z dostępem opartym na relacji.')},
      {domain:'relok8.tech',title:t('Understand','Poznaj'),desc:t('Corporate vision, infrastructure, product architecture and partnerships.','Wizja firmy, infrastruktura, architektura i partnerstwa.')}
    ].map((d)=><div key={d.domain}><span>{d.domain}</span><h3>{d.title}</h3><p>{d.desc}</p></div>)}</div></CorporateSection>
    <CorporateNext locale={locale} title={t('The home is the foundation.','Lokal jest podstawą.')} link={{path:'/platform/property-dna',label:t('Explore Property DNA','Poznaj Property DNA')}} secondary={{path:'/contact',label:t('Contact us','Kontakt')}}/>
  </CorporatePage>;
};
