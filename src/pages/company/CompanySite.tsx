import React from 'react';
import { navigateTo, RouteType } from '../../utils/router';
import { CompanyLayout } from '../../components/company/CompanyLayout';
import { CompanyHomePage } from './CompanyHomePage';
import { CompanyVisionPage } from './CompanyVisionPage';
import { CompanyPlatformPage } from './CompanyPlatformPage';
import { CompanyPropertyDnaPage } from './CompanyPropertyDnaPage';
import { CompanyTenantOsPage } from './CompanyTenantOsPage';
import { CompanyLandlordOsPage } from './CompanyLandlordOsPage';
import { CompanyOnloPage } from './CompanyOnloPage';
import { CompanyPaymentsPage } from './CompanyPaymentsPage';
import { CompanyAboutPage } from './CompanyAboutPage';
import { CompanyContactPage } from './CompanyContactPage';
import { LegalTermsPrivacyPage } from '../LegalTermsPrivacyPage';
import { companyPath } from '../../utils/domains';
import '../../components/company/company-editorial.css';

interface CompanySiteProps {
  route: RouteType;
  locale: 'en' | 'pl';
  onSelectLocale: (next: 'en' | 'pl') => void;
  onOpenOnlo?: () => void;
}

export const CompanySite: React.FC<CompanySiteProps> = ({
  route,
  locale,
  onSelectLocale,
  onOpenOnlo = () => {},
}) => {
  const renderPage = () => {
    switch (route) {
      case 'company-vision':
        return <CompanyVisionPage locale={locale} />;
      case 'company-platform':
      case 'company-technology':
      case 'developers':
        return <CompanyPlatformPage locale={locale} />;
      case 'company-property-dna':
        return <CompanyPropertyDnaPage locale={locale} />;
      case 'company-tenant-os':
        return <CompanyTenantOsPage locale={locale} />;
      case 'company-landlord-os':
        return <CompanyLandlordOsPage locale={locale} />;
      case 'company-onlo':
        return <CompanyOnloPage locale={locale} onOpenOnlo={onOpenOnlo} />;
      case 'company-payments':
        return <CompanyPaymentsPage locale={locale} />;
      case 'company-about':
        return <CompanyAboutPage locale={locale} />;
      case 'company-contact':
        return <CompanyContactPage locale={locale} />;
      case 'company-terms':
        return <LegalTermsPrivacyPage view="terms" siteScope="company" locale={locale} onBack={() => navigateTo(companyPath('', locale))} />;
      case 'company-privacy':
        return <LegalTermsPrivacyPage view="privacy" siteScope="company" locale={locale} onBack={() => navigateTo(companyPath('', locale))} />;
      case 'company-cookies':
        return <LegalTermsPrivacyPage view="cookies" siteScope="company" locale={locale} onBack={() => navigateTo(companyPath('', locale))} />;
      case 'company':
      default:
        return <CompanyHomePage locale={locale} />;
    }
  };

  return (
    <CompanyLayout
      activeRoute={route}
      locale={locale}
      onSelectLocale={onSelectLocale}
    >
      {renderPage()}
    </CompanyLayout>
  );
};
