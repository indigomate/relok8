import { useEffect, useState } from 'react';
import { useAction, useConvexAuth, useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { Badge, Button, Surface, StatusMessage } from './ui';
import { formatPLN } from '../utils/formatters';
import type { SupportedLocale } from '../utils/formatters';
import { navigateTo } from '../utils/router';

export function NativeTenantHome({ locale, fallback }: { locale: SupportedLocale; fallback: React.ReactNode }) {
  const pl = locale === 'pl';
  const say = (en: string, po: string) => pl ? po : en;
  const { isAuthenticated } = useConvexAuth();
  const legacy = useQuery(api.leases.myHome, isAuthenticated ? {} : 'skip');
  const home = useQuery((api as any).nativeTenancy.myCurrentHome, isAuthenticated ? {} : 'skip') as { property: { id: string; title?: string; city: string; addressLine1: string }; tenancy: { startDate: string; endDate: string; rentMinor: number; depositMinor: number } } | null | undefined;
  const mine = useAction((api as any).nativeTenancy.mine);
  const [invites, setInvites] = useState<{ id: any; property: { title?: string; city: string; addressLine1: string }; startDate: string; endDate: string; rentMinor: number; depositMinor: number }[] | undefined>();
  useEffect(() => { if (!isAuthenticated || legacy !== null || home !== null) return; let active = true; mine({}).then((rows: any) => { if (active) setInvites(rows); }).catch(() => { if (active) setInvites([]); }); return () => { active = false; }; }, [isAuthenticated, legacy, home, mine]);
  const accept = useAction((api as any).nativeTenancy.accept);
  const [confirmed, setConfirmed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  if (!isAuthenticated || legacy || (home === undefined && isAuthenticated)) return <>{fallback}</>;
  if (home) return <Surface padding="lg" className="space-y-5">
    <div><Badge tone="primary">{say('Current home', 'Obecny dom')}</Badge><h2 className="mt-2 text-xl font-semibold">{home.property.title || home.property.addressLine1}</h2><p className="text-sm text-[var(--color-text-muted)]">{home.property.addressLine1}, {home.property.city}</p></div>
    <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-y border-[var(--color-border)] py-4 text-sm">
      <div><dt className="text-[var(--color-text-muted)]">{say('Move-in', 'Początek')}</dt><dd className="font-medium">{home.tenancy.startDate}</dd></div>
      <div><dt className="text-[var(--color-text-muted)]">{say('Lease ends', 'Koniec umowy')}</dt><dd className="font-medium">{home.tenancy.endDate}</dd></div>
      <div><dt className="text-[var(--color-text-muted)]">{say('Monthly rent', 'Czynsz')}</dt><dd className="font-medium">{formatPLN(home.tenancy.rentMinor / 100, locale)}</dd></div>
      <div><dt className="text-[var(--color-text-muted)]">{say('Deposit', 'Kaucja')}</dt><dd className="font-medium">{formatPLN(home.tenancy.depositMinor / 100, locale)}</dd></div>
    </dl>
    <Button onClick={() => navigateTo((pl ? '/pl' : '') + '/os', { role: 'tenant', from: 'place', property: home.property.id })}>{say('Manage my place', 'Zarządzaj miejscem')}</Button>
  </Surface>;
  if (!invites?.length) return <>{fallback}</>;
  const invite = invites[0];
  return <Surface padding="lg" className="space-y-4">
    <Badge tone="neutral">{say('Tenancy invitation', 'Zaproszenie do najmu')}</Badge>
    <div><h2 className="text-xl font-semibold">{invite.property.title || invite.property.addressLine1}</h2><p className="text-sm text-[var(--color-text-muted)]">{invite.property.addressLine1}, {invite.property.city}</p></div>
    <dl className="grid grid-cols-2 gap-3 text-sm">
      <div><dt className="text-[var(--color-text-muted)]">{say('Term', 'Okres')}</dt><dd>{invite.startDate} – {invite.endDate}</dd></div>
      <div><dt className="text-[var(--color-text-muted)]">{say('Monthly rent', 'Czynsz miesięczny')}</dt><dd>{formatPLN(invite.rentMinor / 100, locale)}</dd></div>
      <div><dt className="text-[var(--color-text-muted)]">{say('Deposit', 'Kaucja')}</dt><dd>{formatPLN(invite.depositMinor / 100, locale)}</dd></div>
    </dl>
    <p className="text-sm text-[var(--color-text-muted)]">{say('Accepting connects this home to your workspace. It does not sign a lease or make a payment. Confirm the landlord and contract separately.', 'Akceptacja połączy lokal z Twoją przestrzenią. Nie oznacza podpisania umowy ani dokonania płatności. Potwierdź właściciela i umowę osobno.')}</p>
    {error && <StatusMessage tone="error">{error}</StatusMessage>}
    <label className="flex items-start gap-2 text-sm"><input className="mt-1 accent-indigo-600" type="checkbox" checked={confirmed} onChange={e => setConfirmed(e.target.checked)} />{say('I have reviewed these terms and want to connect this home.', 'Sprawdziłem(-am) warunki i chcę połączyć ten lokal.')}</label>
    <Button disabled={!confirmed || busy} onClick={async () => { if (busy) return; setBusy(true); setError(''); try { await accept({ invitationId: invite.id, confirmTerms: true }); setInvites([]); } catch (e: any) { setError(e.message); } finally { setBusy(false); } }}>{say('Accept invitation', 'Przyjmij zaproszenie')}</Button>
  </Surface>;
}
