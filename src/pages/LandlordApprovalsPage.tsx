import { useState } from 'react';
import { useConvexAuth, useMutation, useQuery } from 'convex/react';
import { ArrowLeft, CheckCircle2, Clock3, ShieldCheck } from 'lucide-react';
import { api } from '../../convex/_generated/api';
import { ApplicationDecision } from '../components/ApplicationDecision';
import type { SupportedLocale } from '../utils/formatters';
import { navigateTo } from '../utils/router';

export function LandlordApprovalsPage({
  locale = 'en',
  onRequireLogin,
}: {
  locale?: SupportedLocale;
  onRequireLogin: () => void;
}) {
  const pl = locale === 'pl';
  const say = (en: string, po: string) => pl ? po : en;
  const prefix = pl ? '/pl' : '';
  const { isAuthenticated, isLoading } = useConvexAuth();
  const places = useQuery(api.workflow.activity, isAuthenticated ? { workspace: 'landlord' } : 'skip');
  const decide = useMutation(api.workflow.decide);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');

  const landlordPlaces = (places || []).filter((place: any) => place.landlord);
  const applications = landlordPlaces.flatMap((place: any) =>
    (place.applications || []).map((application: any) => ({ place, application })),
  );
  const pending = applications.filter(({ application }: any) => application.status === 'requested');
  const history = applications.filter(({ application }: any) => application.status !== 'requested');

  const decisionCard = ({ place, application }: any) => (
    <article key={application.id} className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 shadow-sm space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-[0.14em] text-indigo-600">{place.title} · {place.city}</p>
          <h2 className="text-lg font-bold text-slate-950">{application.name || say('Applicant', 'Kandydat')}</h2>
          <p className="text-sm text-slate-600">{application.message}</p>
        </div>
        <span className={`rounded-full px-3 py-1 text-xs font-bold ${application.status === 'requested' ? 'bg-amber-100 text-amber-900' : application.status === 'approved' || application.status === 'completed' ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-100 text-slate-700'}`}>
          {application.status === 'requested' ? say('Needs your decision', 'Wymaga decyzji') : application.status}
        </span>
      </div>
      <div className="grid gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-700 sm:grid-cols-3">
        <div><span className="block text-xs text-slate-500">{say('Move-in', 'Wprowadzenie')}</span><strong>{place.moveInDate}</strong></div>
        <div><span className="block text-xs text-slate-500">{say('Current lease ends', 'Koniec obecnego najmu')}</span><strong>{place.leaseEndDate}</strong></div>
        <div><span className="block text-xs text-slate-500">{say('Listing status', 'Status ogłoszenia')}</span><strong>{place.status}</strong></div>
      </div>
      <ApplicationDecision
        landlord
        applicant={false}
        status={application.status}
        busy={busyId === application.id}
        locale={locale}
        onDecide={async (decision, reason) => {
          setBusyId(application.id);
          setError('');
          setNotice('');
          try {
            await decide({ applicationId: application.id, decision, reason, locale: pl ? 'pl' : 'en' });
            setNotice(say('Decision saved. Notifications queued.', 'Decyzja zapisana. Powiadomienia oczekują na wysłanie.'));
          } catch (caught: any) {
            setError(caught?.message || say('Could not save the decision.', 'Nie udało się zapisać decyzji.'));
            throw caught;
          } finally {
            setBusyId('');
          }
        }}
      />
    </article>
  );

  if (isLoading) return <main className="min-h-screen bg-slate-50 p-8" role="status">{say('Loading approvals…', 'Wczytywanie zgód…')}</main>;
  if (!isAuthenticated) return (
    <main className="min-h-screen bg-slate-50 px-4 py-16">
      <section className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-6 text-center space-y-4">
        <ShieldCheck className="mx-auto h-10 w-10 text-indigo-600" aria-hidden="true" />
        <h1 className="text-2xl font-bold">{say('Landlord approval inbox', 'Skrzynka zgód wynajmującego')}</h1>
        <p className="text-sm text-slate-600">{say('Sign in with the verified email that received the property invitation.', 'Zaloguj się zweryfikowanym adresem e-mail, na który wysłano zaproszenie do lokalu.')}</p>
        <button onClick={onRequireLogin} className="min-h-11 rounded-xl bg-indigo-600 px-5 text-sm font-bold text-white hover:bg-indigo-700">{say('Sign in securely', 'Zaloguj się bezpiecznie')}</button>
      </section>
    </main>
  );

  return (
    <main className="min-h-screen bg-slate-50 pb-28 text-slate-900">
      <div className="mx-auto max-w-5xl px-4 py-7 sm:px-6 sm:py-10 space-y-7">
        <button onClick={() => navigateTo(prefix + '/landlord')} className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold text-slate-600 hover:text-indigo-700"><ArrowLeft size={16} aria-hidden="true" />{say('Back to properties', 'Wróć do lokali')}</button>
        <header className="rounded-3xl bg-slate-950 p-6 text-white sm:p-8">
          <div className="flex items-start gap-4">
            <span className="rounded-2xl bg-indigo-500/20 p-3"><ShieldCheck className="h-7 w-7 text-indigo-300" aria-hidden="true" /></span>
            <div><p className="text-xs font-bold uppercase tracking-[0.16em] text-indigo-300">{say('Verified landlord workspace', 'Zweryfikowana przestrzeń wynajmującego')}</p><h1 className="mt-1 text-2xl font-bold sm:text-3xl">{say('Approval inbox', 'Skrzynka zgód')}</h1><p className="mt-2 max-w-2xl text-sm text-slate-300">{say('Review takeover requests for properties connected to your verified email. Approval coordinates the handover; it does not sign a contract or record a payment.', 'Sprawdzaj wnioski o cesję dla lokali połączonych ze zweryfikowanym adresem e-mail. Zgoda koordynuje przekazanie; nie podpisuje umowy ani nie rejestruje płatności.')}</p></div>
          </div>
        </header>
        {error && <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm font-semibold text-rose-800">{error}</p>}
        {notice && <p role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm font-semibold text-emerald-900">{notice}</p>}
        {!places ? <p role="status">{say('Loading requests…', 'Wczytywanie wniosków…')}</p> : landlordPlaces.length === 0 ? (
          <section className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-3"><ShieldCheck className="mx-auto h-9 w-9 text-slate-400" /><h2 className="text-lg font-bold">{say('No connected properties yet', 'Brak połączonych lokali')}</h2><p className="text-sm text-slate-600">{say('Open the invitation email and accept it with this verified account.', 'Otwórz wiadomość z zaproszeniem i zaakceptuj je na tym zweryfikowanym koncie.')}</p></section>
        ) : (
          <>
            <section className="space-y-4"><div className="flex items-center gap-2"><Clock3 className="h-5 w-5 text-amber-600" /><h2 className="text-xl font-bold">{say(`Waiting for you (${pending.length})`, `Czeka na Ciebie (${pending.length})`)}</h2></div>{pending.length ? pending.map(decisionCard) : <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 text-emerald-950"><CheckCircle2 className="mb-2 h-6 w-6" /><strong>{say('You are all caught up.', 'Wszystko jest sprawdzone.')}</strong></div>}</section>
            {!!history.length && <section className="space-y-4"><h2 className="text-xl font-bold">{say('Decision history', 'Historia decyzji')}</h2>{history.map(decisionCard)}</section>}
          </>
        )}
      </div>
    </main>
  );
}
