import { PlaceErrorBoundary } from '../components/PlaceErrorBoundary';
import { HomeDetails } from '../components/HomeDetails';
import type { SupportedLocale } from '../utils/formatters';
import { navigateTo } from '../utils/router';

export function PlacePage({
  onRequireLogin,
  locale = 'en',
  onDeleteListing,
  landlordAccess,
}: {
  onRequireLogin: () => void;
  locale?: SupportedLocale;
  landlordAccess?: boolean;
  onDeleteListing?: (id: string) => Promise<boolean | void> | void;
}) {
  const pl = locale === 'pl';
  return (
    <main className="r8-motion-page r8-place flex-1 bg-[var(--color-bg)] text-[var(--color-text)] pb-28">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{pl ? 'Moje miejsce' : 'My Place'}</h1>
          {landlordAccess && (
            <button
              className="min-h-11 text-sm font-semibold text-indigo-700"
              onClick={() => navigateTo(pl ? '/pl/landlord' : '/landlord')}
            >
              {pl ? 'Lokale wynajmującego' : 'Landlord properties'}
            </button>
          )}
        </div>
        <PlaceErrorBoundary pl={pl}>
          <HomeDetails locale={locale} onRequireLogin={onRequireLogin} onDeleteListing={onDeleteListing} />
        </PlaceErrorBoundary>
      </div>
    </main>
  );
}
