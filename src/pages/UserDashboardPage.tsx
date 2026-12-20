import { useMemo } from 'react';
import { useConvexAuth, useQuery } from 'convex/react';
import {
  ArrowRight,
  Bell,
  CheckCircle2,
  ClipboardList,
  Heart,
  Home,
  MessageSquare,
  Search,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import { api } from '../../convex/_generated/api';
import type { SupportedLocale } from '../utils/formatters';
import { formatDate } from '../utils/formatters';
import { Badge, Button, EmptyState, LoadingState, Surface } from '../components/ui';
import { navigateTo } from '../utils/router';

type DashboardUser = {
  name?: string;
  email?: string;
  avatar?: string;
} | null;

type ActivityPlace = {
  id: string;
  title?: string;
  city?: string;
  address?: string;
  moveInDate?: string;
  leaseEndDate?: string;
  status?: string;
  owner?: boolean;
  landlord?: boolean;
  landlordConnected?: boolean;
  applications?: Array<{ id: string; status?: string; name?: string; message?: string }>;
};

interface UserDashboardPageProps {
  currentUser: DashboardUser;
  locale?: SupportedLocale;
  savedListings?: unknown[];
  onRequireLogin: () => void;
}

function statusCopy(status: string | undefined, pl: boolean) {
  switch (status) {
    case 'approved':
      return { label: pl ? 'Zaakceptowano' : 'Approved', tone: 'success' as const };
    case 'declined':
      return { label: pl ? 'Odrzucono' : 'Declined', tone: 'danger' as const };
    case 'completed':
      return { label: pl ? 'Zakończono' : 'Completed', tone: 'success' as const };
    case 'expired':
      return { label: pl ? 'Wygasł' : 'Expired', tone: 'neutral' as const };
    default:
      return { label: pl ? 'Oczekuje' : 'Pending', tone: 'warning' as const };
  }
}

export function UserDashboardPage({
  currentUser,
  locale = 'en',
  savedListings = [],
  onRequireLogin,
}: UserDashboardPageProps) {
  const pl = locale === 'pl';
  const prefix = pl ? '/pl' : '';
  const { isAuthenticated, isLoading } = useConvexAuth();
  const activity = useQuery(api.workflow.activity, isAuthenticated ? { workspace: 'tenant' } : 'skip') as ActivityPlace[] | undefined;

  const homes = useMemo(() => (activity || []).filter((place) => place.owner), [activity]);
  const applications = useMemo(
    () => (activity || []).flatMap((place) => (place.applications || []).map((application) => ({ place, application }))),
    [activity],
  );
  const pendingApplications = applications.filter(({ application }) => ['requested', 'pending'].includes(application.status || ''));
  const activeHome = homes.find((place) => place.status !== 'TRANSFERRED' && place.status !== 'LEASED') || homes[0];

  const say = (en: string, po: string) => (pl ? po : en);
  const go = (path: string) => navigateTo(prefix + path);

  if (isLoading || (isAuthenticated && !currentUser)) {
    return (
      <main className="min-h-screen bg-[var(--color-bg)] px-4 py-12">
        <div className="mx-auto max-w-[var(--container-workspace)]"><LoadingState label={say('Loading your dashboard…', 'Wczytywanie pulpitu…')} /></div>
      </main>
    );
  }

  if (!currentUser || !isAuthenticated) {
    return (
      <main className="min-h-screen bg-[var(--color-bg)] px-4 py-16 text-[var(--color-text)]">
        <Surface padding="lg" elevation="xs" className="mx-auto max-w-lg text-center space-y-4">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[var(--color-secondary)] text-[var(--color-primary)]">
            <UserRound className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold">{say('Your dashboard', 'Twój pulpit')}</h1>
          <p className="text-sm leading-relaxed text-[var(--color-text-muted)]">
            {say('Sign in to see your homes, applications, saved listings and next steps.', 'Zaloguj się, aby zobaczyć swoje lokale, wnioski, zapisane ogłoszenia i kolejne kroki.')}
          </p>
          <Button variant="primary" onClick={onRequireLogin}>{say('Sign in securely', 'Zaloguj się bezpiecznie')}</Button>
        </Surface>
      </main>
    );
  }

  if (isLoading || activity === undefined) {
    return (
      <main className="min-h-screen bg-[var(--color-bg)] px-4 py-12">
        <div className="mx-auto max-w-[var(--container-workspace)]"><LoadingState label={say('Loading your dashboard…', 'Wczytywanie pulpitu…')} /></div>
      </main>
    );
  }

  const statCards = [
    { label: say('My homes', 'Moje lokale'), value: homes.length, icon: Home, action: () => go('/place') },
    { label: say('Applications', 'Wnioski'), value: applications.length, icon: ClipboardList, action: () => go('/place') },
    { label: say('Saved homes', 'Zapisane lokale'), value: savedListings.length, icon: Heart, action: () => go('/saved') },
  ];

  return (
    <main className="min-h-screen bg-[var(--color-bg)] pb-28 text-[var(--color-text)]">
      <div className="mx-auto max-w-[var(--container-workspace)] space-y-5 px-4 py-6 sm:px-6 sm:py-9">
        <header className="flex flex-col gap-5 rounded-[var(--radius-dialog)] border border-[var(--color-border)] bg-[var(--color-brand-navy)] p-6 text-white shadow-[var(--shadow-raised)] sm:p-8 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0 space-y-2">
            <p className="text-xs font-bold uppercase tracking-[0.14em] text-indigo-300">{say('Relok8 dashboard', 'Pulpit Relok8')}</p>
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
              {say(`Welcome back${currentUser.name ? `, ${currentUser.name.split(' ')[0]}` : ''}`, `Witaj${currentUser.name ? `, ${currentUser.name.split(' ')[0]}` : ''}`)}
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
              {say('Keep your housing search, lease handover and next actions in one clear place.', 'Zarządzaj wyszukiwaniem mieszkania, przejęciem najmu i kolejnymi krokami w jednym miejscu.')}
            </p>
          </div>
          <Button variant="primary" onClick={() => go('/')} leadingIcon={<Search className="h-4 w-4" />}>
            {say('Find a home', 'Znajdź lokal')}
          </Button>
        </header>

        <nav aria-label={say('Dashboard sections', 'Sekcje pulpitu')} className="flex gap-2 overflow-x-auto pb-1">
          {[
            { label: say('Overview', 'Przegląd'), icon: Home, active: true, action: () => undefined },
            { label: say('My Place', 'Moje miejsce'), icon: ClipboardList, action: () => go('/place') },
            { label: say('Messages', 'Wiadomości'), icon: MessageSquare, action: () => go('/messages') },
            { label: say('Saved', 'Zapisane'), icon: Heart, action: () => go('/saved') },
            { label: say('Account', 'Konto'), icon: UserRound, action: () => go('/account') },
          ].map(({ label, icon: Icon, active, action }) => (
            <button
              key={label}
              type="button"
              onClick={action}
              aria-current={active ? 'page' : undefined}
              className={`inline-flex min-h-11 shrink-0 items-center gap-2 rounded-[var(--radius-control)] border px-3.5 text-sm font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${active ? 'border-[var(--color-primary)] bg-[var(--color-secondary)] text-[var(--color-primary-text)]' : 'border-[var(--color-border)] bg-white text-[var(--color-text-muted)] hover:bg-[var(--color-bg-subtle)]'}`}
            >
              <Icon className="h-4 w-4" aria-hidden="true" />{label}
            </button>
          ))}
        </nav>

        <section aria-label={say('Dashboard summary', 'Podsumowanie pulpitu')} className="grid gap-3 sm:grid-cols-3">
          {statCards.map(({ label, value, icon: Icon, action }) => (
            <button key={label} type="button" onClick={action} className="group rounded-[var(--radius-dialog)] border border-[var(--color-border)] bg-white p-5 text-left shadow-[var(--shadow-xs)] transition hover:-translate-y-0.5 hover:border-[var(--color-info-border)] hover:shadow-[var(--shadow-raised)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]">
              <div className="flex items-start justify-between gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-[var(--color-secondary)] text-[var(--color-primary)]"><Icon className="h-5 w-5" aria-hidden="true" /></span><ArrowRight className="h-4 w-4 text-[var(--color-text-subtle)] transition group-hover:translate-x-0.5" aria-hidden="true" /></div>
              <p className="mt-4 text-2xl font-bold tnum">{value}</p><p className="mt-0.5 text-sm text-[var(--color-text-muted)]">{label}</p>
            </button>
          ))}
        </section>

        <div className="grid gap-5 lg:grid-cols-[1.25fr_.75fr]">
          <Surface padding="lg" elevation="xs" className="space-y-5">
            <div className="flex items-start justify-between gap-3"><div><h2 className="text-xl font-bold">{say('Your housing', 'Twoje mieszkanie')}</h2><p className="mt-1 text-sm text-[var(--color-text-muted)]">{say('Current homes and lease handovers connected to your account.', 'Aktualne lokale i przejęcia najmu powiązane z Twoim kontem.')}</p></div><Button variant="ghost" size="sm" onClick={() => go('/place')}>{say('Open My Place', 'Otwórz Moje miejsce')}</Button></div>
            {activeHome ? (
              <div className="rounded-2xl border border-[var(--color-border)] bg-[var(--color-bg-subtle)] p-4 sm:p-5">
                <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase tracking-[0.08em] text-[var(--color-primary-text)]">{say('Connected home', 'Powiązany lokal')}</p><h3 className="mt-1 text-lg font-bold">{activeHome.title || say('Your home', 'Twój lokal')}</h3><p className="text-sm text-[var(--color-text-muted)]">{[activeHome.city, activeHome.address].filter(Boolean).join(' · ') || say('Address hidden until access is confirmed', 'Adres ukryty do czasu potwierdzenia dostępu')}</p></div><Badge tone="success" dot>{say('Active record', 'Aktywny rekord')}</Badge></div>
                <div className="mt-4 grid gap-3 text-sm sm:grid-cols-2"><div><span className="block text-xs text-[var(--color-text-muted)]">{say('Move-in / takeover', 'Wprowadzenie / przejęcie')}</span><strong>{activeHome.moveInDate ? formatDate(activeHome.moveInDate, locale) : say('To confirm', 'Do potwierdzenia')}</strong></div><div><span className="block text-xs text-[var(--color-text-muted)]">{say('Lease ends', 'Koniec najmu')}</span><strong>{activeHome.leaseEndDate ? formatDate(activeHome.leaseEndDate, locale) : say('To confirm', 'Do potwierdzenia')}</strong></div></div>
                <Button variant="secondary" size="sm" className="mt-4" onClick={() => go('/place')} trailingIcon={<ArrowRight className="h-4 w-4" />}>{say('Manage this place', 'Zarządzaj tym lokalem')}</Button>
              </div>
            ) : (
              <EmptyState icon={<Home className="h-7 w-7" />} title={say('No home connected yet', 'Nie masz jeszcze powiązanego lokalu')} description={say('Browse available rooms or track an application here once you submit one.', 'Przeglądaj dostępne pokoje lub śledź tutaj wniosek po jego wysłaniu.')} action={<Button variant="primary" size="sm" onClick={() => go('/')}>{say('Browse homes', 'Przeglądaj lokale')}</Button>} />
            )}
          </Surface>

          <Surface padding="lg" elevation="xs" className="space-y-4">
            <div className="flex items-start gap-3"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-[var(--color-warning-bg)] text-[var(--color-warning)]"><Bell className="h-5 w-5" aria-hidden="true" /></span><div><h2 className="text-lg font-bold">{say('Next actions', 'Kolejne kroki')}</h2><p className="mt-1 text-sm text-[var(--color-text-muted)]">{say('A short list of what needs your attention.', 'Krótka lista spraw wymagających uwagi.')}</p></div></div>
            <div className="space-y-2">
              {pendingApplications.length > 0 && <button type="button" onClick={() => go('/place')} className="flex w-full items-center gap-3 rounded-xl border border-[var(--color-warning-border)] bg-[var(--color-warning-bg)] p-3 text-left hover:brightness-[.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"><ClipboardList className="h-4 w-4 shrink-0 text-[var(--color-warning)]" aria-hidden="true" /><span className="min-w-0 flex-1 text-sm font-semibold">{say(`${pendingApplications.length} application${pendingApplications.length === 1 ? '' : 's'} awaiting a response`, `${pendingApplications.length} ${pendingApplications.length === 1 ? 'wniosek oczekuje' : 'wnioski oczekują'} na odpowiedź`)}</span><ArrowRight className="h-4 w-4" aria-hidden="true" /></button>}
              {!activeHome && pendingApplications.length === 0 && <button type="button" onClick={() => go('/')} className="flex w-full items-center gap-3 rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-subtle)] p-3 text-left hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"><Search className="h-4 w-4 shrink-0 text-[var(--color-primary)]" aria-hidden="true" /><span className="min-w-0 flex-1 text-sm font-semibold">{say('Start your housing search', 'Rozpocznij wyszukiwanie lokalu')}</span><ArrowRight className="h-4 w-4" aria-hidden="true" /></button>}
              <button type="button" onClick={() => go('/account')} className="flex w-full items-center gap-3 rounded-xl border border-[var(--color-border)] bg-white p-3 text-left hover:bg-[var(--color-bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"><ShieldCheck className="h-4 w-4 shrink-0 text-[var(--color-success)]" aria-hidden="true" /><span className="min-w-0 flex-1 text-sm font-semibold">{say('Keep your profile details up to date', 'Uzupełnij aktualne dane profilu')}</span><ArrowRight className="h-4 w-4" aria-hidden="true" /></button>
              {activeHome && pendingApplications.length === 0 && <div className="flex items-center gap-3 rounded-xl border border-[var(--color-success-border)] bg-[var(--color-success-bg)] p-3 text-sm font-semibold text-[var(--color-success)]"><CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />{say('You are all caught up.', 'Wszystko jest sprawdzone.')}</div>}
            </div>
          </Surface>
        </div>

        <Surface padding="lg" elevation="xs" className="space-y-4">
          <div className="flex items-start justify-between gap-3"><div><h2 className="text-xl font-bold">{say('Recent applications', 'Najnowsze wnioski')}</h2><p className="mt-1 text-sm text-[var(--color-text-muted)]">{say('Track your takeover requests and open the full workflow in My Place.', 'Śledź wnioski o przejęcie i otwórz pełny proces w Moim miejscu.')}</p></div><Button variant="secondary" size="sm" onClick={() => go('/place')}>{say('View all', 'Zobacz wszystkie')}</Button></div>
          {applications.length === 0 ? <EmptyState compact icon={<ClipboardList className="h-6 w-6" />} title={say('No applications yet', 'Brak wniosków')} description={say('When you ask to take over a listing, its status will appear here.', 'Po wysłaniu prośby o przejęcie jej status pojawi się tutaj.')} /> : <div className="divide-y divide-[var(--color-border)]">{applications.slice(0, 4).map(({ place, application }) => { const status = statusCopy(application.status, pl); return <button key={application.id} type="button" onClick={() => go('/place')} className="flex w-full items-center gap-3 py-3 text-left first:pt-0 last:pb-0 hover:bg-[var(--color-bg-subtle)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-[var(--color-primary)]"><span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[var(--color-secondary)] text-[var(--color-primary)]"><ClipboardList className="h-4 w-4" aria-hidden="true" /></span><span className="min-w-0 flex-1"><span className="block truncate text-sm font-semibold">{place.title || say('Listing', 'Ogłoszenie')}</span><span className="block truncate text-xs text-[var(--color-text-muted)]">{[place.city, application.name].filter(Boolean).join(' · ')}</span></span><Badge tone={status.tone}>{status.label}</Badge><ArrowRight className="h-4 w-4 shrink-0 text-[var(--color-text-subtle)]" aria-hidden="true" /></button>; })}</div>}
        </Surface>
      </div>
    </main>
  );
}
