import React from 'react';
import { RouteType } from '../../utils/router';
import { CompanyLayout } from '../../components/company/CompanyLayout';
import { CompanyHomePage } from './CompanyHomePage';
import { CompanyVisionPage } from './CompanyVisionPage';
import { CompanyPlatformPage } from './CompanyPlatformPage';
import { CompanyPropertyDnaPage } from './CompanyPropertyDnaPage';
import { CompanyTenantOsPage } from './CompanyTenantOsPage';
import { CompanyLandlordOsPage } from './CompanyLandlordOsPage';
import { CompanyOnloPage } from './CompanyOnloPage';
import { CompanyPaymentsPage } from './CompanyPaymentsPage';
import { CompanyTechnologyPage } from './CompanyTechnologyPage';
import { CompanyAboutPage } from './CompanyAboutPage';
import { CompanyContactPage } from './CompanyContactPage';

interface CompanySiteProps {
  route: RouteType;
  locale: 'en' | 'pl';
  onSelectLocale: (next: 'en' | 'pl') => void;
}

export const CompanySite: React.FC<CompanySiteProps> = ({
  route,
  locale,
  onSelectLocale,
}) => {
  const renderPage = () => {
    switch (route) {
      case 'company-vision':
        return <CompanyVisionPage locale={locale} />;
      case 'company-platform':
        return <CompanyPlatformPage locale={locale} />;
      case 'company-property-dna':
        return <CompanyPropertyDnaPage locale={locale} />;
      case 'company-tenant-os':
        return <CompanyTenantOsPage locale={locale} />;
      case 'company-landlord-os':
        return <CompanyLandlordOsPage locale={locale} />;
      case 'company-onlo':
        return <CompanyOnloPage locale={locale} />;
      case 'company-payments':
        return <CompanyPaymentsPage locale={locale} />;
      case 'company-technology':
        return <CompanyTechnologyPage locale={locale} />;
      case 'company-about':
        return <CompanyAboutPage locale={locale} />;
      case 'company-contact':
        return <CompanyContactPage locale={locale} />;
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
