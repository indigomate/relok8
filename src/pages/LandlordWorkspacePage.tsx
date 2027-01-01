import { useState } from 'react';
import { useClerk } from '@clerk/react';
import { useConvexAuth, useMutation, useQuery } from 'convex/react';
import { ArrowRight, Bell, Building2, House, LogOut, Plus, Wrench } from 'lucide-react';
import { api } from '../../convex/_generated/api';
import { Relok8Logo } from '../components/BrandLogo';
import { PlaceErrorBoundary } from '../components/PlaceErrorBoundary';
import { HomeDetails } from '../components/HomeDetails';
import { Button, LoadingState, StatusMessage } from '../components/ui';
import { WorkspaceActivityPanel, activityMessageParams, type WorkspaceActivityItem } from '../components/WorkspaceActivityPanel';
import type { SupportedLocale } from '../utils/formatters';
import { navigateTo } from '../utils/router';
import { leaseHasEnded } from '../utils/leaseTiming';
import '../styles/workspace-refresh.css';

type PortfolioItem = {
  property: { _id: string; legacyLeaseId?: string; title?: string; addressLine1: string; city: string; verificationStatus: string };
  tenancies?: { status: string; endDate: string }[];
  maintenance?: { status: string }[];
};

export function LandlordWorkspacePage({
  locale = 'en',
  onRequireLogin,
}: {
  locale?: SupportedLocale;
  onRequireLogin: () => void;
}) {
  const pl = locale === 'pl';
  const prefix = pl ? '/pl' : '';
  const say = (en: string, po: string) => pl ? po : en;
  const { isAuthenticated, isLoading } = useConvexAuth();
  const { signOut } = useClerk();
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState('');
  const startWorkspace = useMutation(api.profiles.startLandlordWorkspace);
  const search = typeof window !== 'undefined' ? window.location.search : '';
  const invite = new URLSearchParams(search).has('invite');
  const access = useQuery(api.workflow.workspaceAccess, isAuthenticated ? {} : 'skip');
  const ready = access?.landlord === true;
  const connectedListings = useQuery(api.workflow.activity, isAuthenticated && ready && !invite ? { workspace: 'properties' } : 'skip');
  const landlordActivity = useQuery(api.workflow.activity, isAuthenticated && ready && !invite ? { workspace: 'landlord' } : 'skip') as WorkspaceActivityItem[] | undefined;
  const portfolio = useQuery((api as any).propertiesV2.getWorkspaceOverview, isAuthenticated && ready && !invite ? { role: 'landlord' } : 'skip') as PortfolioItem[] | undefined;
  const nativeProperties = portfolio?.filter(item => item && !item.property.legacyLeaseId) || [];
  const propertyCount = nativeProperties.length + (connectedListings?.length || 0);
  const tenancyCount = (portfolio || []).reduce((sum, item) => sum + (item.tenancies || []).filter(t => t.status === 'current' && !leaseHasEnded(t.endDate)).length, 0);
  const repairCount = (portfolio || []).reduce((sum, item) => sum + (item.maintenance || []).filter(m => !['resolved', 'closed'].includes(m.status)).length, 0);
  const authRoute = prefix + '/landlord/sign-in' + (invite ? search : '');
  const openPortfolio = (property?: string) => navigateTo(prefix + '/os', { role: 'landlord', from: 'place', ...(property ? { property } : {}) });
  const beginLandlordWorkspace = async () => {
    if (starting) return;
    setStarting(true);
    setStartError('');
    try { await startWorkspace({}); }
    catch (error) { setStartError(error instanceof Error ? error.message : say('Could not set up your workspace.', 'Nie udało się przygotować przestrzeni.')); }
    finally { setStarting(false); }
  };

  return <main className="r8-motion-page r8-gateway min-h-dvh">
    <div className="r8-gateway__shell">
      <header className="r8-gateway__topbar">
        <a href={prefix + '/landlord'} onClick={e => { if (!e.ctrlKey && !e.metaKey && !e.shiftKey && !e.altKey) { e.preventDefault(); navigateTo(prefix + '/landlord'); } }} aria-label="Relok8 home">
          <Relok8Logo height={29} theme="light" />
        </a>
        <div className="r8-gateway__top-actions">
          <span className="r8-gateway__context">{say('Landlord workspace', 'Przestrzeń właściciela')}</span>
          {access?.canSwitch && <Button variant="ghost" onClick={() => navigateTo(prefix + '/place')}>{say('My Place', 'Moje miejsce')}</Button>}
          {isAuthenticated && <Button variant="ghost" leadingIcon={<LogOut className="h-4 w-4" />} onClick={() => void signOut({ redirectUrl: prefix + '/landlord' })}>{say('Sign out', 'Wyloguj')}</Button>}
        </div>
      </header>

      <section className="r8-gateway__intro">
        <div>
          <p className="r8-gateway__eyebrow">{say('Your portfolio', 'Twój portfel')}</p>
          <h1>{say('Properties, in one place.', 'Lokale w jednym miejscu.')}</h1>
          <p>{say('Keep each property, tenancy and request connected.', 'Lokale, najmy i zgłoszenia w jednym miejscu.')}</p>
        </div>
        {ready && !invite && <Button variant="primary" leadingIcon={<Plus className="h-4 w-4" />} trailingIcon={<ArrowRight className="h-4 w-4" />} onClick={() => openPortfolio()}>{say('Manage portfolio', 'Zarządzaj portfelem')}</Button>}
      </section>

      {!isAuthenticated && !isLoading && !invite && <section className="r8-gateway__entry" aria-label={say('Landlord sign in', 'Logowanie właściciela')}>
        <Building2 className="h-7 w-7" aria-hidden="true" />
        <h2>{say('Start with your properties', 'Zacznij od swoich lokali')}</h2>
        <p>{say('Sign in to manage your rental workspace.', 'Zaloguj się, aby zarządzać najmem.')}</p>
        <div className="r8-gateway__entry-actions">
          <Button onClick={() => /sign-in/.test(window.location.pathname) ? onRequireLogin() : navigateTo(authRoute)}>{say('Sign in', 'Zaloguj się')}</Button>
          <Button variant="secondary" onClick={() => navigateTo(prefix + '/landlord/sign-up')}>{say('Create account', 'Utwórz konto')}</Button>
        </div>
      </section>}

      {isAuthenticated && access === undefined && <LoadingState label={say('Checking access…', 'Sprawdzanie dostępu…')} />}
      {isAuthenticated && access && !ready && !invite && <section className="r8-gateway__entry" aria-label={say('Landlord setup', 'Konfiguracja właściciela')}>
        <Building2 className="h-7 w-7" aria-hidden="true" />
        <h2>{say('Set up your landlord workspace', 'Przygotuj przestrzeń właściciela')}</h2>
        <p>{say('Register properties you own or manage. Your tenant home stays separate.', 'Dodaj lokale, których jesteś właścicielem lub zarządcą. Widok najemcy pozostaje osobny.')}</p>
        {startError && <StatusMessage tone="error">{startError}</StatusMessage>}
        <Button disabled={starting} onClick={() => void beginLandlordWorkspace()}>{starting ? say('Setting up…', 'Przygotowywanie…') : say('Continue as landlord', 'Kontynuuj jako właściciel')}</Button>
      </section>}

      {isAuthenticated && ready && !invite && <>
        <div className="r8-gateway__metrics" aria-label={say('Portfolio summary', 'Podsumowanie portfela')}>
          <div><Building2 aria-hidden="true" /><strong>{propertyCount}</strong><span>{say('Properties', 'Lokale')}</span></div>
          <div><House aria-hidden="true" /><strong>{tenancyCount}</strong><span>{say('Current tenancies', 'Aktualne najmy')}</span></div>
          <div><Wrench aria-hidden="true" /><strong>{repairCount}</strong><span>{say('Open repairs', 'Otwarte zgłoszenia')}</span></div>
        </div>
        <div className="r8-gateway__section-title"><h2>{say('Your properties', 'Twoje lokale')}</h2><Button variant="secondary" leadingIcon={<Bell className="h-4 w-4" />} onClick={() => navigateTo(prefix + '/notifications', { workspace: 'landlord' })}>{say('Activity', 'Aktywność')}</Button></div>
        <WorkspaceActivityPanel
          locale={locale}
          role="landlord"
          items={landlordActivity || []}
          loading={landlordActivity === undefined}
          onOpen={(place, application) => application && navigateTo(prefix + '/messages', activityMessageParams('landlord', place, application))}
        />
        {portfolio === undefined || connectedListings === undefined ? <LoadingState label={say('Loading properties…', 'Ładowanie lokali…')} /> : propertyCount === 0 ? <section className="r8-gateway__empty"><Building2 aria-hidden="true" /><h3>{say('No properties yet', 'Brak lokali')}</h3><p>{say('Add a property to start managing your portfolio.', 'Dodaj lokal, aby rozpocząć zarządzanie.')}</p><Button onClick={() => openPortfolio()}>{say('Add property', 'Dodaj lokal')}</Button></section> : null}
        {nativeProperties.length > 0 && <div className="r8-gateway__properties">
          {nativeProperties.map(item => <article key={item.property._id} className="r8-gateway__property">
            <div className="r8-gateway__property-icon"><Building2 aria-hidden="true" /></div>
            <div><span className="r8-gateway__status">{item.property.verificationStatus === 'verified' ? say('Verified', 'Zweryfikowany') : item.property.verificationStatus === 'pending' ? say('Review pending', 'W trakcie weryfikacji') : say('Unverified', 'Niezweryfikowany')}</span><h3>{item.property.title || item.property.addressLine1}</h3><p>{item.property.addressLine1} · {item.property.city}</p></div>
            <Button variant="secondary" trailingIcon={<ArrowRight className="h-4 w-4" />} onClick={() => openPortfolio(item.property._id)}>{say('Manage', 'Zarządzaj')}</Button>
          </article>)}
        </div>}
      </>}

      {(invite || (ready && (connectedListings?.length || 0) > 0)) && <div className="r8-gateway__legacy"><PlaceErrorBoundary pl={pl}><HomeDetails workspace="landlord" locale={locale} onRequireLogin={onRequireLogin} /></PlaceErrorBoundary></div>}
      <footer className="r8-gateway__footer"><a href={prefix + '/legal/privacy'}>{say('Privacy', 'Prywatność')}</a><a href={prefix + '/legal/terms'}>{say('Terms', 'Regulamin')}</a><a href="mailto:info@relok8.online">{say('Support', 'Wsparcie')}</a></footer>
    </div>
  </main>;
}
