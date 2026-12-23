import React from 'react';
import { CalendarDays, FileLock2, Home, KeyRound, MessageSquare, Wrench } from 'lucide-react';
import { companyPath } from '../../utils/domains';
import { CorporateFeatures, CorporateHero, CorporateLink, CorporateNext, CorporatePage, CorporateSection, CorporateStatus, corporateAppHref, tr, type CompanyLocale } from '../../components/company/CompanyPageSystem';
import { WorkspaceDemo } from '../../components/company/CompanyProductDemos';

export const CompanyTenantOsPage: React.FC<{locale:CompanyLocale}>=({locale})=>{
  const t=(en:string,pl:string)=>tr(locale,en,pl);
  return <CorporatePage name="tenant-os">
    <CorporateHero route="company-tenant-os" locale={locale} kicker="Tenant OS" status="partial" title={t('Your home.','Twój dom.')} highlight={t('Your workspace.','Twoja przestrzeń.')} description={t('Moving in should be the start of a better rental experience, not the end of the platform. Keep your tenancy, obligations and conversations connected to your home.','Wprowadzenie się powinno rozpoczynać lepsze doświadczenie najmu. Połącz umowę, obowiązki i rozmowy ze swoim lokalem.')} visual={<WorkspaceDemo locale={locale} variant="tenant"/>} actions={<><CorporateLink href={corporateAppHref('io',locale,'/os')}>{t('Open Tenant OS','Otwórz Tenant OS')}</CorporateLink><CorporateLink href={companyPath('/platform/property-dna',locale)} variant="secondary">Property DNA</CorporateLink></>}/>
    <CorporateSection id="tenant-tools" title={t('Everything your tenancy needs.','Wszystko, czego potrzebuje Twój najem.')} description={t('A focused workspace rather than another listing feed. The product direction brings these everyday workflows together, with permissions tied to your tenancy.','Skupiona przestrzeń zamiast kolejnej listy ogłoszeń. Kierunek produktu łączy codzienne procesy z uprawnieniami przypisanymi do najmu.')}><CorporateFeatures features={[
      {icon:Home,title:t('My Place','Moje miejsce'),description:t('Switch between your authorized property relationships and see the relevant tenancy context.','Przełączaj się między uprawnionymi lokalami i widokami najmu.')},
      {icon:CalendarDays,title:t('Tenancy timeline','Harmonogram najmu'),description:t('Keep contract dates, obligations and scheduled payments visible in one place.','Daty umowy, obowiązki i zaplanowane opłaty w jednym miejscu.')},
      {icon:FileLock2,title:t('Private documents','Prywatne dokumenty'),description:t('Keep tenancy files within their authorized participant boundary.','Przechowuj pliki w zakresie uprawnień uczestników najmu.')},
      {icon:Wrench,title:t('Maintenance','Usterki i naprawy'),description:t('A structured place for reporting issues and following their progress.','Uporządkowane zgłaszanie usterek i śledzenie postępu.')},
      {icon:MessageSquare,title:t('Invite your landlord','Zaproś właściciela'),description:t('Connect the landlord with explicit permissions, without exposing unrelated private information.','Połącz właściciela za pomocą jawnych uprawnień, bez ujawniania innych danych.')},
      {icon:KeyRound,title:t('Prepare a handover','Przygotuj przekazanie'),description:t('Start an early tenancy handover subject to contract terms and landlord approval.','Rozpocznij wcześniejsze przekazanie zgodnie z umową i zgodą właściciela.')}
    ]}/></CorporateSection>
    <CorporateSection id="tenant-status" tone="soft" title={t('From My Place to Tenant OS.','Od Mojego miejsca do Tenant OS.')}><CorporateStatus locale={locale} status="partial" available={t('My Place and the /os workspace are connected to Convex tenancy data for authorized users.','Moje miejsce i przestrzeń /os korzystają z danych najmu w Convex dla uprawnionych użytkowników.')} next={t('A dedicated workspace sidebar, solo onboarding and the broader self-service tenancy lifecycle are in development.','Dedykowana nawigacja, samodzielny onboarding i pełna obsługa cyklu najmu są w trakcie rozwoju.')}/></CorporateSection>
    <CorporateNext locale={locale} title={t('A better rental relationship takes two.','Lepsza relacja najmu wymaga dwóch stron.')} link={{path:'/platform/landlord-os',label:'Landlord OS'}} secondary={{path:'/platform/onlo',label:'Onlo AI'}}/>
  </CorporatePage>;
};
