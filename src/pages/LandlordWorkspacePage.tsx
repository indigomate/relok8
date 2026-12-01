import { useClerk } from '@clerk/react';
import { useConvexAuth, useQuery } from 'convex/react';
import { Building2, ShieldCheck, Banknote, LogOut } from 'lucide-react';
import { api } from '../../convex/_generated/api';
import { TakeoverProgress } from '../components/TakeoverProgress';
import { PlaceErrorBoundary } from '../components/PlaceErrorBoundary';
import type { SupportedLocale } from '../utils/formatters';
import { navigateTo } from '../utils/router';

export function LandlordWorkspacePage({ locale = 'en', onRequireLogin }: { locale?: SupportedLocale; onRequireLogin: () => void }) {
  const pl = locale === 'pl';
  const prefix = pl ? '/pl' : '';
  const say = (en: string, po: string) => pl ? po : en;
  const { isAuthenticated } = useConvexAuth();
  const { signOut } = useClerk();
  const invite = new URLSearchParams(window.location.search).has('invite');
  const access = useQuery(api.workflow.workspaceAccess, isAuthenticated ? {} : 'skip');
  const readiness = useQuery(api.payments.getLandlordPaymentReadiness, isAuthenticated && access?.landlord && !invite ? {} : 'skip');
  return (
    <main className="r8-motion-page min-h-dvh bg-slate-50 px-4 sm:px-6 pb-12 text-slate-900">
      <div className="mx-auto max-w-5xl space-y-4 sm:space-y-6">
        <header className="flex items-center justify-between gap-3 border-b border-slate-200 py-4">
          <div className="flex min-w-0 items-center gap-2"><Building2 size={25} className="shrink-0 text-indigo-600" aria-hidden="true"/><span className="font-bold text-lg">Relok8 <span className="text-slate-500 font-medium text-sm">{say('Landlords', 'Wynajmujący')}</span></span></div>
          {isAuthenticated && <button type="button" onClick={() => void signOut({ redirectUrl: prefix + (invite ? '/landlord' + window.location.search : '/landlord') })} className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-lg px-2 text-sm text-slate-600"><LogOut size={16} aria-hidden="true"/>{say('Sign out', 'Wyloguj')}</button>}
        </header>
        <section className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 space-y-2">
          <div className="flex gap-2 items-center text-indigo-700"><ShieldCheck size={18} aria-hidden="true"/><span className="font-semibold text-xs">{say('Private property workspace', 'Prywatna przestrzeń lokali')}</span></div>
          <h1 className="!text-2xl sm:!text-3xl !leading-tight font-bold">{invite ? say('Connect your property', 'Połącz swój lokal') : say('Your properties', 'Twoje lokale')}</h1>
          <p className="!text-sm !leading-snug text-slate-600">{invite ? say('Sign in using the invited email, verify your address with Clerk, then accept the invitation.', 'Zaloguj się zaproszonym adresem, zweryfikuj go w Clerk i przyjmij zaproszenie.') : say('Manage your connected properties, review formal takeover applications and message your tenants privately.', 'Zarządzaj połączonymi lokalami, rozpatruj wnioski o cesję i rozmawiaj prywatnie z najemcami.')}</p>
          {access?.landlord && !invite && <div className="flex flex-wrap gap-2 pt-2"><button type="button" onClick={() => navigateTo(prefix + '/approvals')} className="min-h-11 rounded-lg bg-indigo-600 px-4 text-sm font-semibold text-white">{say('Approval inbox', 'Skrzynka zgód')}</button><a href="#relok8-pay" className="inline-flex items-center min-h-11 rounded-lg border border-slate-200 px-4 text-sm font-semibold text-slate-700">{say('Relok8 Pay', 'Relok8 Pay')}</a></div>}
        </section>
        <PlaceErrorBoundary pl={pl}><TakeoverProgress workspace="landlord" locale={locale} onRequireLogin={onRequireLogin}/></PlaceErrorBoundary>
        {access?.landlord && !invite && <section id="relok8-pay" className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 space-y-3">
          <div className="flex items-center gap-2"><Banknote size={22} className="text-indigo-600" aria-hidden="true"/><h2 className="!text-xl !leading-tight font-bold">Relok8 Pay</h2></div>
          <p className="!text-sm text-slate-600">{say('Bank-account connection, rent collection and payout tracking will become available after the payment provider is integrated and verified. No bank details are collected yet.', 'Połączenie rachunku, pobieranie czynszu i śledzenie wypłat będą dostępne po integracji i weryfikacji dostawcy płatności. Nie zbieramy jeszcze danych bankowych.')}</p>
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-sm"><span className="block font-semibold">{say('Payment provider', 'Dostawca płatności')}</span><span className="text-slate-600">{readiness?.status === 'AWAITING_PAYMENT_PROVIDER' ? say('Not connected', 'Niepołączony') : say('Payments unavailable', 'Płatności niedostępne')}</span></div>
          <button type="button" disabled className="min-h-11 w-full sm:w-auto rounded-xl bg-slate-100 px-5 text-sm font-semibold text-slate-500 cursor-not-allowed">{say('Connect bank account — coming soon', 'Połącz rachunek bankowy — wkrótce')}</button>
        </section>}
        <footer className="flex flex-wrap gap-4 text-xs text-slate-500"><a href={prefix + '/privacy'}>{say('Privacy', 'Prywatność')}</a><a href={prefix + '/terms'}>{say('Terms', 'Regulamin')}</a><a href="mailto:info@relok8.online">{say('Support', 'Wsparcie')}</a></footer>
      </div>
    </main>
  );
}
