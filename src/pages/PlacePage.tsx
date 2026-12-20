import { ArrowLeft, Plus, ShieldCheck } from 'lucide-react';
import { PlaceErrorBoundary } from '../components/PlaceErrorBoundary';
import { TakeoverProgress } from '../components/TakeoverProgress';
import { Button } from '../components/ui';
import type { Listing } from '../types';
import type { SupportedLocale } from '../utils/formatters';
import { navigateTo } from '../utils/router';

interface PlacePageProps {
  onRequireLogin?: () => void;
  onBack: () => void;
  locale?: SupportedLocale;
  onOpenListing?: (id: string) => void;
  onOpenMessages?: () => void;
  currentUser?: { id?: string; name?: string; email?: string; role?: string } | null;
  listings?: Listing[];
  onDeleteListing?: (id: string) => Promise<boolean | void> | void;
  onOpenIntake?: () => void;
}

export function PlacePage({ onRequireLogin, onBack, locale = 'en', onDeleteListing, onOpenIntake, currentUser }: PlacePageProps) {
  const pl = locale === 'pl';
  const isLandlord = currentUser?.role === 'landlord';
  return (
    <main className="r8-motion-page r8-place min-h-screen bg-[var(--color-bg)] text-[var(--color-text)] pb-32">
      <div className="max-w-[var(--container-workspace)] mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        <Button
          variant="ghost"
          size="md"
          leadingIcon={<ArrowLeft size={16} />}
          onClick={onBack}
        >
          {pl ? 'Wróć do ogłoszeń' : 'Back to Explore'}
        </Button>

        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text)]">
              {pl ? 'Moje miejsce' : 'My Place'}
            </h1>
            <p className="text-sm text-[var(--color-text-muted)]">
              {pl ? 'Twoje lokale, wnioski i kolejne kroki — w jednym miejscu.' : 'Your homes, applications and next steps, together.'}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {isLandlord && (
              <Button
                variant="secondary"
                leadingIcon={<ShieldCheck size={16} />}
                onClick={() => navigateTo(pl ? '/pl/approvals' : '/approvals')}
              >
                {pl ? 'Skrzynka zgód' : 'Approval inbox'}
              </Button>
            )}
            <Button
              variant="primary"
              leadingIcon={<Plus size={16} />}
              onClick={onOpenIntake || (() => navigateTo(pl ? '/pl/list' : '/list'))}
            >
              {pl ? 'Dodaj ogłoszenie' : 'Add a listing'}
            </Button>
          </div>
        </header>

        <PlaceErrorBoundary pl={pl}>
          <TakeoverProgress
            locale={locale}
            onDeleteListing={onDeleteListing}
            onRequireLogin={onRequireLogin || (() => navigateTo(pl ? '/pl/sign-in' : '/sign-in'))}
          />
        </PlaceErrorBoundary>
      </div>
    </main>
  );
}
