import { useEffect, useState, type ReactNode } from 'react';
import { useAction, useConvexAuth, useQuery } from 'convex/react';
import { ArrowLeft, ArrowRight, KeyRound, Plus } from 'lucide-react';
import { api } from '../../convex/_generated/api';
import type { Id } from '../../convex/_generated/dataModel';
import { PlaceErrorBoundary } from '../components/PlaceErrorBoundary';
import { Relok8Logo } from '../components/BrandLogo';
import { TenantHome, type RegisteredHome } from '../components/TenantHome';
import type { LinkedDestination } from '../components/TenantWorkspaceShell';
import { formatDate, formatPLN, type SupportedLocale } from '../utils/formatters';
import { navigateTo } from '../utils/router';

export type PlaceProps = {
  onRequireLogin: () => void;
  onSignUp?: () => void;
  locale?: SupportedLocale;
  onDeleteListing?: (id: string) => Promise<boolean | void> | void;
  userName?: string;
  avatar?: string;
  session?: 'loading' | 'guest' | 'signed-in';
  destination?: LinkedDestination;
  children?: ReactNode;
};

type Invitation = RegisteredHome['tenancy'] & {
  id: Id<'nativeTenancyInvitations'>;
  property: Omit<RegisteredHome['property'], 'id'>;
};

export function PlacePage(props: PlaceProps) {
  return <PlaceErrorBoundary pl={props.locale === 'pl'}><PlaceAccess {...props} /></PlaceErrorBoundary>;
}

function PlaceAccess({ locale = 'en', session, onSignUp, onRequireLogin, ...props }: PlaceProps) {
  const say = (en: string, po: string) => locale === 'pl' ? po : en;
  const { isAuthenticated, isLoading } = useConvexAuth();
  const ready = isAuthenticated && !isLoading && session !== 'guest' && session !== 'loading';
  const listing = useQuery(api.leases.myHome, ready ? {} : 'skip');
  const registered = useQuery((api as any).nativeTenancy.myCurrentHome, ready && listing === null ? {} : 'skip') as RegisteredHome | null | undefined;
  const guest = session === 'guest' || (!session && !isLoading && !isAuthenticated);
  if (ready && (listing || registered)) {
    return <TenantHome key={listing?.id ?? registered?.property.id} {...props} onRequireLogin={onRequireLogin}
      locale={locale} listing={listing ?? null} registered={registered ?? null} />;
  }
  const prefix = locale === 'pl' ? '/pl' : '';
  return <main className="tp-entry">
    <header>
      <Relok8Logo height={26} />
      <button onClick={() => navigateTo(prefix || '/')}><ArrowLeft size={16} aria-hidden="true"/>{say('Back to Explore', 'Wróć do ofert')}</button>
    </header>
    <div className="tp-entry-card">
      <div className="tp-entry-image" aria-hidden="true"><span><KeyRound/></span></div>
      <div className="tp-entry-body">
        {guest ? <>
          <h1>{say('Sign in to My Place', 'Zaloguj się do Mojego miejsca')}</h1>
          <p>{say('Use the account you listed your home with or the email your landlord invited.', 'Użyj konta powiązanego z ogłoszeniem lub adresu, na który właściciel wysłał zaproszenie.')}</p>
          <div className="tp-actions">
            <button type="button" className="tp-primary" onClick={onRequireLogin}>{say('Sign in', 'Zaloguj się')}<ArrowRight size={16} aria-hidden="true"/></button>
            {onSignUp && <button className="tp-secondary" type="button" onClick={onSignUp}>{say('Create account', 'Utwórz konto')}</button>}
          </div>
        </> : ready && listing === null && registered === null ? <AddHome locale={locale}/> :
          !isLoading && session === 'signed-in' && !isAuthenticated ?
            <><p role="alert">{say('We couldn’t connect to your account.', 'Nie udało się połączyć z kontem.')}</p>
              <button className="tp-secondary" onClick={() => window.location.reload()}>{say('Try again', 'Spróbuj ponownie')}</button></> :
            <p role="status">{say('Loading your home…', 'Ładowanie lokalu…')}</p>}
      </div>
    </div>
  </main>;
}

function AddHome({ locale }: { locale: SupportedLocale }) {
  const say = (en: string, po: string) => locale === 'pl' ? po : en;
  const mine = useAction((api as any).nativeTenancy.mine);
  const accept = useAction((api as any).nativeTenancy.accept);
  const [invites, setInvites] = useState<Invitation[]>();
  const [retry, setRetry] = useState(0);
  const [confirmed, setConfirmed] = useState<string>();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    let active = true;
    mine({}).then((rows: Invitation[]) => { if (active) setInvites(rows); })
      .catch(() => { if (active) setError(say('Couldn’t load invitations.', 'Nie udało się pobrać zaproszeń.')); });
    return () => { active = false; };
  }, [mine, retry, locale]);

  async function connect(id: Invitation['id']) {
    if (busy || confirmed !== id) return;
    setBusy(true);
    setError('');
    try {
      await accept({ invitationId: id, confirmTerms: true });
      // The subscription replaces this screen only after the backend confirms the home.
    } catch {
      setError(say('Couldn’t connect this home. Check that the invitation is still valid.', 'Nie udało się połączyć lokalu. Sprawdź ważność zaproszenia.'));
      setBusy(false);
    }
  }

  return <>
    <h1>{invites?.length ? say('Tenancy invitation', 'Zaproszenie do najmu') : say('Add your home', 'Dodaj swoje mieszkanie')}</h1>
    {!invites && !error && <p role="status">{say('Checking for invitations…', 'Sprawdzanie zaproszeń…')}</p>}
    {!!invites && !invites.length && <p>{say('List the place you rent or accept a landlord invitation. You can have one home at a time.', 'Dodaj wynajmowany lokal lub przyjmij zaproszenie od właściciela. Możesz mieć jeden lokal naraz.')}</p>}
    {error && <div role="alert">{error} <button className="tp-secondary" onClick={() => { setError(''); setInvites(undefined); setConfirmed(undefined); setRetry(r => r + 1); }}>{say('Try again', 'Spróbuj ponownie')}</button></div>}
    {invites?.map(invite => <section key={invite.id} className="tp-invite">
      <h2>{invite.property.title || invite.property.addressLine1}</h2>
      <p>{invite.property.addressLine1}, {invite.property.city}</p>
      <dl>
        <div><dt>{say('Term', 'Okres')}</dt><dd>{formatDate(invite.startDate, locale)} – {formatDate(invite.endDate, locale)}</dd></div>
        <div><dt>{say('Monthly rent', 'Czynsz miesięczny')}</dt><dd>{formatPLN(invite.rentMinor / 100, locale)}</dd></div>
        <div><dt>{say('Deposit', 'Kaucja')}</dt><dd>{formatPLN(invite.depositMinor / 100, locale)}</dd></div>
      </dl>
      <p>{say('Accepting connects this home to your account. It does not sign a lease or make a payment. Confirm the landlord and contract separately.', 'Akceptacja połączy lokal z kontem. Nie oznacza podpisania umowy ani dokonania płatności. Potwierdź właściciela i umowę osobno.')}</p>
      <label><input type="checkbox" disabled={busy} checked={confirmed === invite.id} onChange={e => setConfirmed(e.target.checked ? invite.id : undefined)} />{say('I have reviewed these terms and want to connect this home.', 'Potwierdzam warunki i chcę połączyć ten lokal.')}</label>
      <button className="tp-primary" disabled={confirmed !== invite.id || busy} onClick={() => connect(invite.id)}>{busy && confirmed === invite.id ? say('Connecting…', 'Łączenie…') : say('Accept invitation', 'Przyjmij zaproszenie')}</button>
    </section>)}
    {(invites || error) && <button className={invites?.length ? 'tp-secondary' : 'tp-primary'} disabled={busy} onClick={() => navigateTo(locale === 'pl' ? '/pl/list' : '/list')}><Plus size={18} aria-hidden="true"/>{say('Add my home', 'Dodaj lokal')}</button>}
  </>;
}
