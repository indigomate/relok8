import { useClerk } from '@clerk/react';
import { useConvexAuth, useQuery } from 'convex/react';
import { Banknote, CalendarClock, Home, ListChecks, LogOut, ShieldCheck, Users } from 'lucide-react';
import { api } from '../../convex/_generated/api';
import { Relok8Logo } from '../components/BrandLogo';
import { PlaceErrorBoundary } from '../components/PlaceErrorBoundary';
import { TakeoverProgress } from '../components/TakeoverProgress';
import { Badge, Button, EnvironmentSwitcher, Surface } from '../components/ui';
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
  const places = useQuery(
    api.workflow.activity,
    isAuthenticated && access?.landlord && !invite ? { workspace: 'landlord' } : 'skip',
  ) as Array<{ status?: string; applications?: Array<{ status?: string }> }> | undefined;
  const readinessQuery = useOptionalConvexQuery<{ status?: string }>(
    api.payments?.getLandlordPaymentReadiness,
    isAuthenticated && access?.landlord && !invite && api.payments?.getLandlordPaymentReadiness ? {} : 'skip',
  );
  const readiness = readinessQuery.data;
  const propertyCount = places?.length;
  const pendingApplications = places?.reduce(
    (count, place) => count + (place.applications || []).filter((application) => application.status === 'requested').length,
    0,
  );
  const occupiedCount = places?.filter((place) => ['APPROVED', 'TRANSFERRED', 'LEASED'].includes(place.status || '')).length;

  return (
    <main className="r8-motion-page min-h-dvh bg-[var(--color-bg)] px-4 sm:px-6 pb-16 text-[var(--color-text)]">
      <div className="mx-auto max-w-[var(--container-workspace)] space-y-5 sm:space-y-6">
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
            <Badge tone="primary">{say('Landlords · relok8.io', 'Wynajmujący · relok8.io')}</Badge>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <EnvironmentSwitcher activeDomain="io" locale={locale} />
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

        <Surface padding="lg" elevation="xs" className="space-y-3">
          <div className="flex items-center gap-2 text-[var(--color-primary-text)]">
            <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="text-xs font-semibold uppercase tracking-[0.08em]">
              {say('Private property workspace', 'Prywatna przestrzeń lokali')}
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-tight text-[var(--color-text)]">
            {invite ? say('Connect your property', 'Połącz swój lokal') : say('Your properties', 'Twoje lokale')}
          </h1>
          <p className="text-sm leading-relaxed text-[var(--color-text-muted)] max-w-3xl">
            {invite
              ? say(
                  'Sign in using the invited email, verify your address with Clerk, then accept the invitation.',
                  'Zaloguj się zaproszonym adresem, zweryfikuj go w Clerk i przyjmij zaproszenie.',
                )
              : say(
                  'Manage your connected properties, review formal takeover applications and message your tenants privately.',
                  'Zarządzaj połączonymi lokalami, rozpatruj wnioski o cesję i rozmawiaj prywatnie z najemcami.',
                )}
          </p>
          {access?.landlord && !invite && (
            <div className="flex flex-wrap gap-2.5 pt-2">
              <Button variant="primary" onClick={() => navigateTo(prefix + '/approvals')}>
                {say('Approval inbox', 'Skrzynka zgód')}
              </Button>
              <Button variant="tertiary" onClick={() => navigateTo(prefix + '/os')}>
                {say('Open Relok8 OS', 'Otwórz Relok8 OS')}
              </Button>
              <a
                href="#relok8-pay"
                className="inline-flex min-h-11 items-center justify-center rounded-[var(--radius-control)] border border-[var(--color-border-strong)] bg-[var(--color-surface)] px-4 text-sm font-semibold text-[var(--color-text)] hover:bg-[var(--color-bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-2"
              >
                {say('Relok8 Pay', 'Relok8 Pay')}
              </a>
            </div>
          )}
        </Surface>

        {access?.landlord && !invite && (
          <section aria-label={say('Portfolio snapshot', 'Podsumowanie portfela')} className="grid gap-3 sm:grid-cols-3">
            {[
              { label: say('Connected properties', 'Powiązane lokale'), value: propertyCount, icon: Home, tone: 'bg-[var(--color-secondary)] text-[var(--color-primary)]' },
              { label: say('Requests to review', 'Wnioski do rozpatrzenia'), value: pendingApplications, icon: ListChecks, tone: 'bg-[var(--color-warning-bg)] text-[var(--color-warning)]' },
              { label: say('Active handovers', 'Aktywne przekazania'), value: occupiedCount, icon: Users, tone: 'bg-[var(--color-success-bg)] text-[var(--color-success)]' },
            ].map(({ label, value, icon: Icon, tone }) => (
              <Surface key={label} padding="md" elevation="xs" className="flex items-center gap-3 bg-white">
                <span className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ${tone}`}><Icon className="h-5 w-5" aria-hidden="true" /></span>
                <div><p className="text-2xl font-bold tnum">{value === undefined ? '—' : value}</p><p className="text-xs font-semibold text-[var(--color-text-muted)]">{label}</p></div>
              </Surface>
            ))}
          </section>
        )}

        {access?.landlord && !invite && (
          <nav aria-label={say('Property management sections', 'Sekcje zarządzania lokalami')} className="flex gap-2 overflow-x-auto pb-1">
            <Button variant="tertiary" size="sm" leadingIcon={<Home className="h-4 w-4" />} onClick={() => navigateTo(prefix + '/landlord')}>{say('Properties', 'Lokale')}</Button>
            <Button variant="secondary" size="sm" leadingIcon={<ListChecks className="h-4 w-4" />} onClick={() => navigateTo(prefix + '/approvals')}>{say('Applications', 'Wnioski')}</Button>
            <Button variant="secondary" size="sm" leadingIcon={<CalendarClock className="h-4 w-4" />} onClick={() => navigateTo(prefix + '/os')}>{say('Property records', 'Rekordy lokali')}</Button>
          </nav>
        )}

        <PlaceErrorBoundary pl={pl}>
          <TakeoverProgress workspace="landlord" locale={locale} onRequireLogin={onRequireLogin} />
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
