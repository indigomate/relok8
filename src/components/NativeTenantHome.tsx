import { useEffect, useMemo, useState } from 'react';
import { useAction, useConvexAuth, useQuery } from 'convex/react';
import { ArrowRight, CalendarDays, CheckCircle2, FileText, House, MessageCircle, WalletCards } from 'lucide-react';
import { api } from '../../convex/_generated/api';
import { Badge, Button, StatusMessage } from './ui';
import { formatPLN } from '../utils/formatters';
import type { SupportedLocale } from '../utils/formatters';
import { navigateTo } from '../utils/router';
import { TenantWorkspaceShell } from './TenantWorkspaceShell';
import '../styles/workspace-refresh.css';

type CurrentHome = {
  property: { id: string; title?: string; city: string; addressLine1: string };
  tenancy: { startDate: string; endDate: string; rentMinor: number; depositMinor: number };
};

type Invitation = {
  id: any;
  property: { title?: string; city: string; addressLine1: string };
  startDate: string;
  endDate: string;
  rentMinor: number;
  depositMinor: number;
};

export function NativeTenantHome({ locale, fallback, userName }: { locale: SupportedLocale; fallback: React.ReactNode; userName?: string }) {
  const pl = locale === 'pl';
  const prefix = pl ? '/pl' : '';
  const say = (en: string, po: string) => (pl ? po : en);
  const { isAuthenticated } = useConvexAuth();
  const legacy = useQuery(api.leases.myHome, isAuthenticated ? {} : 'skip');
  const home = useQuery((api as any).nativeTenancy.myCurrentHome, isAuthenticated ? {} : 'skip') as CurrentHome | null | undefined;
  const mine = useAction((api as any).nativeTenancy.mine);
  const [invites, setInvites] = useState<Invitation[] | undefined>();
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const accept = useAction((api as any).nativeTenancy.accept);

  const displayName = useMemo(() => userName?.split(' ')[0] || '', [userName]);

  useEffect(() => {
    if (!isAuthenticated || legacy !== null || home !== null) return;
    let active = true;
    mine({}).then((rows: Invitation[]) => { if (active) setInvites(rows); }).catch(() => { if (active) setInvites([]); });
    return () => { active = false; };
  }, [isAuthenticated, legacy, home, mine]);

  const openWorkspace = (tab?: 'maintenance' | 'documents' | 'ledger') => {
    navigateTo(`${prefix}/os`, { role: 'tenant', from: 'place', ...(home?.property.id ? { property: home.property.id } : {}), ...(tab ? { tab } : {}) });
  };

  const shell = (content: React.ReactNode, stats = { home: 0, tenancy: 0, repairs: 0 }) => (
    <TenantWorkspaceShell locale={locale} name={displayName} stats={stats}>
      {content}
    </TenantWorkspaceShell>
  );

  if (!isAuthenticated || legacy || (home === undefined && isAuthenticated)) {
    return shell(<div className="r8-tenant-fallback">{fallback}</div>);
  }

  if (home) {
    return shell(
      <article className="r8-tenant-home-card">
        <div className="r8-tenant-home-card__head">
          <div className="r8-tenant-property-title">
            <span className="r8-tenant-property-icon"><House aria-hidden="true" /></span>
            <div>
              <Badge tone="success">{say('Current tenancy', 'Aktualny najem')}</Badge>
              <h2>{home.property.title || home.property.addressLine1}</h2>
              <p>{home.property.addressLine1}, {home.property.city}</p>
            </div>
          </div>
          <button type="button" className="r8-tenant-outline-action" onClick={() => openWorkspace()}>
            {say('Open workspace', 'Otwórz przestrzeń')} <ArrowRight aria-hidden="true" />
          </button>
        </div>

        <nav className="r8-tenant-local-tabs" aria-label={say('Home sections', 'Sekcje mieszkania')}>
          <button type="button" className="is-active" onClick={() => openWorkspace()}><House aria-hidden="true" />{say('My tenancy', 'Mój najem')}</button>
          <button type="button" onClick={() => openWorkspace('maintenance')}><span className="r8-tenant-tab-icon"><WrenchIcon /></span>{say('Requests', 'Zgłoszenia')}</button>
          <button type="button" onClick={() => openWorkspace('documents')}><FileText aria-hidden="true" />{say('Documents', 'Dokumenty')}</button>
          <button type="button" onClick={() => openWorkspace('ledger')}><WalletCards aria-hidden="true" />{say('Rent records', 'Rozliczenia')}</button>
        </nav>

        <section className="r8-tenant-tenancy-summary" aria-labelledby="tenant-summary-heading">
          <div className="r8-tenant-summary-heading"><span className="r8-tenant-summary-dot" aria-hidden="true" /><h3 id="tenant-summary-heading">{say('Your tenancy', 'Twój najem')}</h3></div>
          <div className="r8-tenant-summary-grid">
            <div><span>{say('Tenant', 'Najemca')}</span><strong>{say('You', 'Ty')}</strong></div>
            <div><span>{say('Status', 'Status')}</span><strong className="r8-tenant-status"><CheckCircle2 aria-hidden="true" />{say('Current', 'Aktywny')}</strong></div>
            <div><span>{say('Term', 'Okres')}</span><strong>{home.tenancy.startDate} – {home.tenancy.endDate}</strong></div>
            <div><span>{say('Rent / deposit', 'Czynsz / kaucja')}</span><strong>{formatPLN(home.tenancy.rentMinor / 100, locale)} / {formatPLN(home.tenancy.depositMinor / 100, locale)}</strong></div>
          </div>
        </section>

        <section className="r8-tenant-next-grid" aria-label={say('Next actions', 'Kolejne kroki')}>
          <button type="button" onClick={() => navigateTo(`${prefix}/messages`)}>
            <span className="r8-tenant-next-icon"><MessageCircle aria-hidden="true" /></span>
            <span><strong>{say('Message your landlord', 'Napisz do właściciela')}</strong><small>{say('Keep questions and decisions together.', 'Trzymaj pytania i ustalenia w jednym miejscu.')}</small></span>
            <ArrowRight aria-hidden="true" />
          </button>
          <button type="button" onClick={() => openWorkspace('documents')}>
            <span className="r8-tenant-next-icon"><CalendarDays aria-hidden="true" /></span>
            <span><strong>{say('Keep your tenancy ready', 'Miej najem pod kontrolą')}</strong><small>{say('Review documents, rent records and requests.', 'Sprawdzaj dokumenty, rozliczenia i zgłoszenia.')}</small></span>
            <ArrowRight aria-hidden="true" />
          </button>
        </section>
      </article>,
      { home: 1, tenancy: 1, repairs: 0 },
    );
  }

  if (!invites?.length) return shell(<div className="r8-tenant-fallback">{fallback}</div>);
  const invite = invites[0];
  return shell(
    <section className="r8-tenant-invitation" aria-labelledby="tenancy-invitation-title">
      <div className="r8-tenant-invitation__icon"><House aria-hidden="true" /></div>
      <Badge tone="neutral">{say('Tenancy invitation', 'Zaproszenie do najmu')}</Badge>
      <h2 id="tenancy-invitation-title">{invite.property.title || invite.property.addressLine1}</h2>
      <p>{invite.property.addressLine1}, {invite.property.city}</p>
      <dl className="r8-tenant-invitation__facts">
        <div><dt>{say('Term', 'Okres')}</dt><dd>{invite.startDate} – {invite.endDate}</dd></div>
        <div><dt>{say('Monthly rent', 'Czynsz miesięczny')}</dt><dd>{formatPLN(invite.rentMinor / 100, locale)}</dd></div>
        <div><dt>{say('Deposit', 'Kaucja')}</dt><dd>{formatPLN(invite.depositMinor / 100, locale)}</dd></div>
      </dl>
      <p className="r8-tenant-invitation__note">{say('Accepting connects this home to your workspace. It does not sign a lease or make a payment. Confirm the landlord and contract separately.', 'Akceptacja połączy lokal z Twoją przestrzenią. Nie oznacza podpisania umowy ani dokonania płatności. Potwierdź właściciela i umowę osobno.')}</p>
      {error && <StatusMessage tone="error">{error}</StatusMessage>}
      <label className="r8-tenant-checkline"><input type="checkbox" checked={confirmed} onChange={(event) => setConfirmed(event.target.checked)} />{say('I have reviewed these terms and want to connect this home.', 'Sprawdziłem(-am) warunki i chcę połączyć ten lokal.')}</label>
      <Button disabled={!confirmed || busy} onClick={async () => { if (busy) return; setBusy(true); setError(''); try { await accept({ invitationId: invite.id, confirmTerms: true }); setInvites([]); } catch (e: any) { setError(e.message); } finally { setBusy(false); } }}>{busy ? say('Connecting…', 'Łączenie…') : say('Accept invitation', 'Przyjmij zaproszenie')}</Button>
    </section>,
  );
}

function WrenchIcon() {
  return <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14.7 6.3a5 5 0 0 0-6.4 6.4L3.5 17.5a2.1 2.1 0 1 0 3 3l4.8-4.8a5 5 0 0 0 6.4-6.4l-3.1 3.1-3-3 3.1-3.1Z" /></svg>;
}
