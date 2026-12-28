import { PlaceErrorBoundary } from '../components/PlaceErrorBoundary';
import { HomeDetails } from '../components/HomeDetails';
import { NativeTenantHome } from '../components/NativeTenantHome';
import type { SupportedLocale } from '../utils/formatters';
import '../styles/workspace-refresh.css';

export function PlacePage({
  onRequireLogin,
  locale = 'en',
  onDeleteListing,
}: {
  onRequireLogin: () => void;
  locale?: SupportedLocale;
  onDeleteListing?: (id: string) => Promise<boolean | void> | void;
}) {
  const pl = locale === 'pl';
  return (
    <main className="r8-motion-page r8-place flex-1 bg-[var(--color-bg)] text-[var(--color-text)] pb-28">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        <header className="flex items-end justify-between gap-4 flex-wrap border-b border-[var(--color-border)] pb-5">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight">{pl ? 'Moje miejsce' : 'My Place'}</h1>
            <p className="mt-1 text-sm text-[var(--color-text-muted)]">
              {pl ? 'Twój dom, najem i następny krok w jednym miejscu.' : 'Your home, tenancy and next step in one place.'}
            </p>
          </div>
        </header>
        <PlaceErrorBoundary pl={pl}>
          <NativeTenantHome locale={locale} fallback={<HomeDetails locale={locale} onRequireLogin={onRequireLogin} onDeleteListing={onDeleteListing} />} />
        </PlaceErrorBoundary>
      </div>
    </main>
  );
}
