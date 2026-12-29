import { PlaceErrorBoundary } from '../components/PlaceErrorBoundary';
import { HomeDetails } from '../components/HomeDetails';
import { NativeTenantHome } from '../components/NativeTenantHome';
import type { SupportedLocale } from '../utils/formatters';

export function PlacePage({
  onRequireLogin,
  locale = 'en',
  onDeleteListing,
  userName,
}: {
  onRequireLogin: () => void;
  locale?: SupportedLocale;
  onDeleteListing?: (id: string) => Promise<boolean | void> | void;
  userName?: string;
}) {
  return (
    <PlaceErrorBoundary pl={locale === 'pl'}>
      <NativeTenantHome userName={userName} locale={locale} fallback={<HomeDetails locale={locale} onRequireLogin={onRequireLogin} onDeleteListing={onDeleteListing} />} />
    </PlaceErrorBoundary>
  );
}
