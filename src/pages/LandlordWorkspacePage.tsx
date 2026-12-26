import { useClerk } from '@clerk/react';
import { useConvexAuth, useQuery } from 'convex/react';
import { ArrowUpRight, Banknote, LayoutDashboard, LogOut } from 'lucide-react';
import { api } from '../../convex/_generated/api';
import { Relok8Logo } from '../components/BrandLogo';
import { PlaceErrorBoundary } from '../components/PlaceErrorBoundary';
import { HomeDetails } from '../components/HomeDetails';
import { Badge, Button, Surface } from '../components/ui';
import { useOptionalConvexQuery } from '../lib/convex/useOptionalQuery';
import type { SupportedLocale } from '../utils/formatters';
import { navigateTo } from '../utils/router';

export function LandlordWorkspacePage({
  locale = 'en',
  onRequireLogin,
}: {
  locale?: SupportedLocale;
  onRequireLogin: () => void;
}) {
  const pl = locale === 'pl';
  const prefix = pl ? '/pl' : '';
  const say = (en: string, po: string) => (pl ? po : en);
  const { isAuthenticated } = useConvexAuth();
  const { signOut } = useClerk();
  const search = typeof window !== 'undefined' ? window.location.search : '';
  const invite = new URLSearchParams(search).has('invite');
  const access = useQuery(api.workflow.workspaceAccess, isAuthenticated ? {} : 'skip');
  const readinessQuery = useOptionalConvexQuery<{ status?: string }>(
    api.payments?.getLandlordPaymentReadiness,
    isAuthenticated && access?.landlord && !invite && api.payments?.getLandlordPaymentReadiness ? {} : 'skip',
  );
  const readiness = readinessQuery.data;

  return (
    <main className="r8-motion-page min-h-dvh bg-[var(--color-bg)] px-4 sm:px-6 pb-16 text-[var(--color-text)]">
      <div className="mx-auto max-w-3xl space-y-5 sm:space-y-6">
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] py-4">
          <div className="flex min-w-0 items-center gap-3">
            <a
              href={prefix || '/'}
              onClick={(e) => {
                if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) {
                  e.preventDefault();
                  navigateTo(prefix || '/');
                }
              }}
              aria-label="Relok8 Home"
              className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
            >
              <Relok8Logo height={28} theme="light" />
            </a>
            <Badge tone="primary">{say('Landlord workspace', 'Przestrzeń właściciela')}</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="secondary"
              size="md"
              leadingIcon={<LayoutDashboard className="h-4 w-4" />}
              onClick={() => navigateTo(prefix + '/os', { role: 'landlord', from: 'place' })}
            >
              {say('Manage portfolio', 'Zarządzaj portfelem')}
              <ArrowUpRight className="ml-1 h-4 w-4" aria-hidden="true" />
            </Button>
            {isAuthenticated && (
              <Button
                variant="ghost"
                size="md"
                leadingIcon={<LogOut className="h-4 w-4" />}
                onClick={() => void signOut({ redirectUrl: prefix + (invite ? '/landlord' + search : '/landlord') })}
              >
                {say('Sign out', 'Wyloguj')}
              </Button>
            )}
          </div>
        </header>

        <div className="flex items-center justify-between gap-4">
          <h1 className="text-2xl font-bold tracking-tight">{say('Properties', 'Lokale')}</h1>
          <Button variant="secondary" onClick={() => navigateTo(prefix + '/place')}>{say('My Place', 'Moje miejsce')}</Button>
        </div>

        <PlaceErrorBoundary pl={pl}>
          <HomeDetails workspace="landlord" locale={locale} onRequireLogin={onRequireLogin} />
        </PlaceErrorBoundary>

        {access?.landlord && !invite && (
          <Surface id="relok8-pay" padding="lg" elevation="xs" className="space-y-4">
            <div className="flex items-center gap-2.5">
              <Banknote className="h-5 w-5 text-[var(--color-primary)] shrink-0" aria-hidden="true" />
              <h2 className="text-xl font-bold leading-tight text-[var(--color-text)]">Relok8 Pay</h2>
            </div>
            <p className="text-sm leading-relaxed text-[var(--color-text-muted)]">
              {say(
                'Bank-account connection, rent collection and payout tracking will become available after the payment provider is integrated and verified. No bank details are collected yet.',
                'Połączenie rachunku, pobieranie czynszu i śledzenie wypłat będą dostępne po integracji i weryfikacji dostawcy płatności. Nie zbieramy jeszcze danych bankowych.',
              )}
            </p>
            <Surface tone="subtle" padding="sm" className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="block text-xs font-semibold uppercase tracking-[0.06em] text-[var(--color-text-muted)]">
                  {say('Payment provider', 'Dostawca płatności')}
                </span>
                <span className="text-sm font-medium text-[var(--color-text)]">
                  {readiness?.status === 'AWAITING_PAYMENT_PROVIDER'
                    ? say('Not connected', 'Niepołączony')
                    : say('Payments unavailable', 'Płatności niedostępne')}
                </span>
              </div>
              <Badge tone="neutral">
                {readiness?.status === 'AWAITING_PAYMENT_PROVIDER'
                  ? say('Pending integration', 'Oczekuje na integrację')
                  : say('Unavailable', 'Niedostępne')}
              </Badge>
            </Surface>
            <Button variant="secondary" disabled fullWidth className="sm:w-auto">
              {say('Connect bank account — coming soon', 'Połącz rachunek bankowy — wkrótce')}
            </Button>
          </Surface>
        )}

        <footer className="flex flex-wrap gap-5 pt-2 text-xs text-[var(--color-text-muted)]">
          <a href={prefix + '/legal/privacy'} className="inline-flex min-h-11 items-center hover:text-[var(--color-text)] underline-offset-2 hover:underline">
            {say('Privacy', 'Prywatność')}
          </a>
          <a href={prefix + '/legal/terms'} className="inline-flex min-h-11 items-center hover:text-[var(--color-text)] underline-offset-2 hover:underline">
            {say('Terms', 'Regulamin')}
          </a>
          <a href="mailto:info@relok8.online" className="inline-flex min-h-11 items-center hover:text-[var(--color-text)] underline-offset-2 hover:underline">
            {say('Support', 'Wsparcie')}
          </a>
        </footer>
      </div>
    </main>
  );
}
