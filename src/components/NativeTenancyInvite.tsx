import { useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { Badge, Button, FormField, Input, StatusMessage } from './ui';
import { formatPLN } from '../utils/formatters';
import type { SupportedLocale } from '../utils/formatters';

export function NativeTenancyInvite({ propertyId, locale }: { propertyId: any; locale: SupportedLocale }) {
  const pl = locale === 'pl';
  const say = (en: string, po: string) => pl ? po : en;
  const invitations = useQuery((api as any).nativeTenancy.forProperty, { propertyId }) as { id: any; tenantEmail: string; startDate: string; endDate: string; rentMinor: number; depositMinor: number }[] | undefined;
  const invite = useMutation((api as any).nativeTenancy.invite);
  const cancel = useMutation((api as any).nativeTenancy.cancel);
  const [email, setEmail] = useState('');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [rent, setRent] = useState('');
  const [deposit, setDeposit] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const pending = invitations?.[0];
  return <section className="space-y-3 border-b border-[var(--color-border)] pb-5">
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div><h3 className="font-semibold">{say('Tenant access', 'Dostęp najemcy')}</h3><p className="text-sm text-[var(--color-text-muted)]">{say('They will get an email and can review the terms in My Place.', 'Otrzymają e-mail i sprawdzą warunki w Moim miejscu.')}</p></div>
      {!pending && <Button variant="secondary" size="sm" onClick={() => setOpen(!open)} aria-expanded={open}>{open ? say('Close', 'Zamknij') : say('Invite tenant', 'Zaproś najemcę')}</Button>}
    </div>
    {error && <StatusMessage tone="error">{error}</StatusMessage>}
    {pending && <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-subtle)] p-3 text-sm">
      <div><div className="flex items-center gap-2 font-medium">{pending.tenantEmail}<Badge tone="neutral">{say('Awaiting acceptance', 'Oczekuje na akceptację')}</Badge></div><p className="text-[var(--color-text-muted)]">{pending.startDate} – {pending.endDate} · {formatPLN(pending.rentMinor / 100, locale)} / {say('month', 'miesiąc')} · {say('Deposit', 'Kaucja')} {formatPLN(pending.depositMinor / 100, locale)}</p></div>
      <Button variant="ghost" size="sm" disabled={busy} onClick={async () => { setBusy(true); setError(''); try { await cancel({ invitationId: pending.id }); } catch (e: any) { setError(e.message); } finally { setBusy(false); } }}>{say('Cancel invitation', 'Anuluj zaproszenie')}</Button>
    </div>}
    {open && !pending && <form className="grid gap-3 rounded-lg border border-[var(--color-border)] p-4" onSubmit={async e => { e.preventDefault(); if (busy) return; setBusy(true); setError(''); try { await invite({ propertyId, tenantEmail: email, startDate: start, endDate: end, rentPLN: Number(rent), depositPLN: Number(deposit), locale: pl ? 'pl' : 'en' }); setOpen(false); setEmail(''); } catch (e: any) { setError(e.message); } finally { setBusy(false); } }}><fieldset disabled={busy} className="grid gap-3 sm:grid-cols-2">
      <FormField label={say('Tenant email', 'E-mail najemcy')} htmlFor="native-tenant-email" required><Input id="native-tenant-email" type="email" required value={email} onChange={e => setEmail(e.target.value)} /></FormField>
      <FormField label={say('Move-in date', 'Data rozpoczęcia')} htmlFor="native-start" required><Input id="native-start" type="date" required value={start} onChange={e => setStart(e.target.value)} /></FormField>
      <FormField label={say('Lease ends', 'Koniec umowy')} htmlFor="native-end" required><Input id="native-end" type="date" required value={end} onChange={e => setEnd(e.target.value)} /></FormField>
      <FormField label={say('Monthly rent (PLN)', 'Czynsz miesięczny (PLN)')} htmlFor="native-rent" required><Input id="native-rent" type="number" min="0.01" max="100000" step="0.01" required value={rent} onChange={e => setRent(e.target.value)} /></FormField>
      <FormField label={say('Deposit (PLN)', 'Kaucja (PLN)')} htmlFor="native-deposit" required><Input id="native-deposit" type="number" min="0" max="100000" step="0.01" required value={deposit} onChange={e => setDeposit(e.target.value)} /></FormField>
      <div className="sm:col-span-2"><Button type="submit" disabled={busy}>{say('Create invitation', 'Utwórz zaproszenie')}</Button></div>
    </fieldset></form>}
  </section>;
}
