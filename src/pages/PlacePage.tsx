import { PlaceErrorBoundary } from '../components/PlaceErrorBoundary';
import { HomeDetails } from '../components/HomeDetails';
import { NativeTenantHome } from '../components/NativeTenantHome';
import type { SupportedLocale } from '../utils/formatters';
import { navigateTo } from '../utils/router';
import { ArrowUpRight, Building2 } from 'lucide-react';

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
      <div className="max-w-4xl mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        <header className="flex items-end justify-between gap-4 flex-wrap border-b border-[var(--color-border)] pb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[var(--color-text-muted)]">Relok8</p>
            <h1 className="mt-1 text-2xl sm:text-3xl font-bold tracking-tight">{pl ? 'Moje miejsce' : 'My Place'}</h1>
            <p className="mt-1 text-sm text-[var(--color-text-muted)]">
              {pl ? 'Twój dom, najem i następny krok w jednym miejscu.' : 'Your home, tenancy and next step in one place.'}
            </p>
          </div>
          {landlordAccess && (
            <button
              className="min-h-11 inline-flex items-center gap-2 rounded-[var(--radius-control)] border border-[var(--color-border-strong)] bg-white px-4 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-bg-subtle)]"
              onClick={() => navigateTo(pl ? '/pl/landlord' : '/landlord')}
            >
              <Building2 className="h-4 w-4" aria-hidden="true" />
              {pl ? 'Lokale wynajmującego' : 'Landlord properties'}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </header>
        <PlaceErrorBoundary pl={pl}>
          <NativeTenantHome locale={locale} fallback={<HomeDetails locale={locale} onRequireLogin={onRequireLogin} onDeleteListing={onDeleteListing} />} />
        </PlaceErrorBoundary>
      </div>
    </main>
  );
}
