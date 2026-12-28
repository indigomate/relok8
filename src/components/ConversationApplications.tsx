import { useState } from 'react';
import { useMutation } from 'convex/react';
import type { Id } from '../../convex/_generated/dataModel';
import { api } from '../../convex/_generated/api';
import { formatDate, type SupportedLocale } from '../utils/formatters';
import { handoverProgress } from '../utils/handover';
import { canRequestTakeover } from '../utils/leaseTiming';
import type { Place } from '../types/relok8';
import { ApplicationDecision } from './ApplicationDecision';
import { WorkflowStepper } from './WorkflowStepper';
import { EarlyLockModal } from './EarlyLockModal';
import { Dialog } from './ui';
import { HousingTermsSummary } from './HousingTermsSummary';
import { housingTerms, housingTermsVersion, type HousingTerms } from '../../convex/lib/listingTerms';

type Activity = {
  id: string;
  landlord: boolean;
  owner: boolean;
  landlordConnected?: boolean;
  applications: Array<{
    id: Id<'domainRecords'>;
    applicantId: string;
    threadId?: string;
    status: string;
    name: string;
    message: string;
    reason?: string;
    updatedAt: number;
    expiresAt: number;
    confirmations?: Record<string, Record<string, { confirmed?: boolean }>>;
    nextAction?: string;
    nextReminderAt?: number;
    termsNeedReview?: boolean;
    termsSnapshot?: HousingTerms;
    currentTerms?: HousingTerms;
    timeline?: Array<{
      type: string;
      role?: 'applicant' | 'tenant' | 'landlord';
      step?: 'documents' | 'deposit' | 'keys';
      confirmed?: boolean;
      createdAt: number;
    }>;
  }>;
};

// Only a verified landlord can review multiple applicants in the private home chat.
// The departing tenant and applicant review the request in their own thread.
export function requestsForConversation(p?: Activity, threadId?: string) {
  if (!p) return [];
  return p.applications
    .filter((a) => (p.landlord ? !threadId : !!threadId && (a.threadId || p.id + ':' + a.applicantId) === threadId))
    .sort((a, b) => b.updatedAt - a.updatedAt);
}

export function ConversationApplications({
  p,
  place,
  threadId,
  prospect,
  locale,
  initialRequestId,
}: {
  p?: Activity;
  initialRequestId?: string;
  place: Place;
  threadId?: string;
  prospect: boolean;
  locale: SupportedLocale;
}) {
  const pl = locale === 'pl';
  const say = (en: string, po: string) => (pl ? po : en);
  const [open, setOpen] = useState(false);
  const [applying, setApplying] = useState(false);
  const [selected, setSelected] = useState(initialRequestId || '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const decide = useMutation(api.workflow.decide);
  const confirm = useMutation(api.workflow.confirm);
  const confirmTerms = useMutation(api.workflow.confirmTerms);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await fn();
      window.dispatchEvent(new Event('relok8:workflow'));
      setNotice(say('Saved.', 'Zapisano.'));
    } catch (e: any) {
      setError(e.message || say('Could not save. Please try again.', 'Nie udało się zapisać. Spróbuj ponownie.'));
    } finally {
      setBusy(false);
    }
  };
  const status = (s: string) =>
    ({
      requested: p?.landlordConnected === false
        ? say('Waiting for landlord connection', 'Oczekiwanie na połączenie z właścicielem')
        : say('Landlord review requested', 'Oczekuje na decyzję właściciela'),
      approved: say('Approved · arrange handover', 'Zatwierdzone · ustal przekazanie'),
      declined: say('Declined', 'Odrzucone'),
      withdrawn: say('Withdrawn', 'Wycofane'),
      cancelled: say('Cancelled', 'Anulowane'),
      expired: say(
        'Expired · submit a new request if still interested',
        'Wygasło · złóż nowy wniosek, jeśli nadal jesteś zainteresowany',
      ),
      completed: say('Handover reported complete', 'Zgłoszono zakończenie przekazania'),
    })[s] || s;
  const nextActionLabel = (action?: string) => ({
    connect_landlord: say('Connect your landlord in My Place', 'Połącz się z właścicielem w Moim miejscu'),
    update_listing: say('Update and publish your listing', 'Zaktualizuj i opublikuj ogłoszenie'),
    wait_for_listing: say('Waiting for the listing to reopen', 'Oczekiwanie na ponowne otwarcie ogłoszenia'),
    confirm_terms: say('Review the updated housing terms', 'Sprawdź zaktualizowane warunki'),
    wait_for_terms: say('Waiting for the applicant to review the terms', 'Oczekiwanie na potwierdzenie warunków przez kandydata'),
    review_request: say('Review this request', 'Rozpatrz ten wniosek'),
    wait_for_landlord: say('Waiting for the landlord', 'Oczekiwanie na właściciela'),
    confirm_documents: say('Confirm the signed agreement', 'Potwierdź podpisanie umowy'),
    confirm_deposit: say('Confirm the deposit arrangements', 'Potwierdź rozliczenie kaucji'),
    confirm_keys: say('Confirm inspection and keys', 'Potwierdź odbiór i klucze'),
    wait_for_participants: say('Waiting for the other participants', 'Oczekiwanie na pozostałych uczestników'),
    complete: say('Handover complete', 'Przekazanie zakończone'),
    closed: say('No further action', 'Brak dalszych działań'),
  })[action || ''];
  const timelineLabel = (entry: NonNullable<Activity['applications'][number]['timeline']>[number]) => {
    const role = entry.role === 'tenant' ? say('Departing tenant', 'Dotychczasowy najemca')
      : entry.role === 'landlord' ? say('Landlord', 'Właściciel') : say('Applicant', 'Kandydat');
    if (entry.type === 'confirmation_updated') {
      const step = entry.step === 'documents' ? say('agreement', 'umowę')
        : entry.step === 'deposit' ? say('deposit', 'kaucję') : say('keys', 'klucze');
      return `${role} · ${entry.confirmed ? say('confirmed', 'potwierdzono') : say('removed confirmation', 'cofnięto potwierdzenie')} ${step}`;
    }
    return ({
      requested: say('Request sent', 'Wniosek wysłany'),
      approved: say('Landlord approved', 'Właściciel zatwierdził'),
      declined: say('Request declined', 'Wniosek odrzucony'),
      withdrawn: say('Request withdrawn', 'Wniosek wycofany'),
      cancelled: say('Approval cancelled', 'Zatwierdzenie anulowane'),
      expired: say('Request expired', 'Wniosek wygasł'),
      completed: say('Handover completed', 'Przekazanie zakończone'),
      terms_confirmed: say('Updated terms confirmed', 'Potwierdzono zaktualizowane warunki'),
    } as Record<string, string>)[entry.type] || entry.type;
  };

  const requests = requestsForConversation(p, threadId);
  const active = requests.find((a) => ['requested', 'approved'].includes(a.status));
  const a = requests.find((a) => a.id === selected) || active || requests[0];
  const listing = {
    id: place.id,
    availableDate: place.availableFrom,
    leaseEndDate: place.leaseEndDate || '',
    publicationStatus: place.publicationStatus,
    terms: housingTerms({
      monthlyRent: place.rentPLN,
      czynszAdmin: place.czynszPLN,
      deposit: place.depositPLN,
      billsMode: place.billsMode,
      fixedBillsPLN: place.fixedBillsPLN,
      moveInDate: place.availableFrom,
      leaseEndDate: place.leaseEndDate || '',
      description: place.rules,
    }),
  };
  const eligible = prospect && !!threadId && !active && canRequestTakeover(listing);
  if (!a && !eligible) return null;
  const review = () => {
    if (!p || !a) return null;
    const role = p.landlord ? 'landlord' : p.owner ? 'tenant' : 'applicant';
    const progress = handoverProgress(a.confirmations, role);
    const handoverStage = progress.currentStep
      ? progress.steps.findIndex(({ step: stage }) => stage === progress.currentStep)
      : progress.steps.length;

    return (
      <Dialog
        open={open}
        onClose={() => {
          setOpen(false);
          setSelected('');
          setError('');
          setNotice('');
        }}
        title={say('Lease takeover', 'Przejęcie najmu')}
        closeLabel={say('Close', 'Zamknij')}
        size="md"
      >
        <div className="space-y-4 text-sm break-words">
          <div>
            <p className="font-semibold">{place.title}</p>
            {place.availableFrom && place.leaseEndDate && (
              <p className="mt-1 text-slate-600">
                {say('Proposed dates', 'Proponowane daty')} · {formatDate(place.availableFrom, locale)} –{' '}
                {formatDate(place.leaseEndDate, locale)}
              </p>
            )}
          </div>
          {requests.length > 1 && (
            <label className="grid gap-1">
              {say('Request', 'Wniosek')}
              <select
                className="w-full min-h-11 border rounded-lg px-2"
                value={a.id}
                disabled={busy}
                onChange={(e) => {
                  setSelected(e.target.value);
                  setError('');
                  setNotice('');
                }}
              >
                {requests.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name} · {status(r.status)} ·{' '}
                    {new Date(r.updatedAt).toLocaleDateString(pl ? 'pl-PL' : 'en-GB')}
                  </option>
                ))}
              </select>
            </label>
          )}
          <p className="font-semibold text-indigo-700">
            {a.name} · {status(a.status)}
          </p>
          {a.nextAction && (
            <p className="rounded-lg border border-indigo-100 bg-indigo-50 px-3 py-2 font-medium text-indigo-900" role="status">
              <span className="block">{say('Next: ', 'Dalej: ')}{nextActionLabel(a.nextAction)}</span>
              {a.nextReminderAt && <span className="mt-1 block text-xs font-normal text-indigo-700">
                {say('Suggested follow-up: ', 'Sugerowane przypomnienie: ')}
                {new Date(a.nextReminderAt).toLocaleString(pl ? 'pl-PL' : 'en-GB')}
              </span>}
            </p>
          )}
          <p className="whitespace-pre-wrap">{a.message}</p>
          <p className="text-sm">
            {say('Updated: ', 'Aktualizacja: ')}
            {new Date(a.updatedAt).toLocaleString(pl ? 'pl-PL' : 'en-GB')}
          </p>
          {a.reason && <p>{a.reason}</p>}
          {a.termsNeedReview && a.termsSnapshot && <HousingTermsSummary terms={a.termsSnapshot} locale={locale} heading={say('When you applied', 'Gdy składano wniosek')} />}
          {(a.currentTerms || a.termsSnapshot) && <HousingTermsSummary terms={(a.currentTerms || a.termsSnapshot)!} locale={locale} heading={a.termsNeedReview ? say('Current terms', 'Aktualne warunki') : undefined} />}
          {a.status === 'requested' && a.termsNeedReview && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-950">
              <p>{say('The advertised terms changed. The applicant must review them before landlord approval.', 'Warunki ogłoszenia się zmieniły. Kandydat musi je potwierdzić przed decyzją właściciela.')}</p>
              {!p.owner && !p.landlord && (
                <button type="button" className="mt-2 min-h-11 rounded-lg border border-amber-300 bg-white px-3 font-semibold" disabled={busy}
                  onClick={() => run(() => confirmTerms({ applicationId: a.id, termsVersion: housingTermsVersion(a.currentTerms!) }))}>
                  {say('Confirm current terms', 'Potwierdź aktualne warunki')}
                </button>
              )}
            </div>
          )}
          {!!a.timeline?.length && (
            <details className="rounded-lg border border-slate-200 bg-white px-3 py-2">
              <summary className="cursor-pointer font-medium text-slate-800">
                {say('History', 'Historia')} · {a.timeline.length}
              </summary>
              <ol className="mt-3 space-y-3 border-l border-slate-200 pl-3">
                {a.timeline.map((entry, index) => (
                  <li key={`${entry.createdAt}-${entry.type}-${index}`} className="text-xs text-slate-700">
                    <span className="block font-medium">{timelineLabel(entry)}</span>
                    <time dateTime={new Date(entry.createdAt).toISOString()} className="text-slate-500">
                      {new Date(entry.createdAt).toLocaleString(pl ? 'pl-PL' : 'en-GB')}
                    </time>
                  </li>
                ))}
              </ol>
            </details>
          )}
          {a.status === 'requested' && (
            <p>
              {p.landlordConnected === false
                ? say('The tenant must connect their landlord in My Place before review. Expires on ', 'Najemca musi połączyć się z właścicielem w zakładce Moje miejsce. Wniosek ważny do ')
                : place.publicationStatus === 'PAUSED'
                  ? say('The tenant must republish this listing before approval. Expires on ', 'Najemca musi ponownie opublikować ogłoszenie przed zatwierdzeniem. Wniosek ważny do ')
                  : say(
                      'The landlord reviews the request. The room remains available and no money is collected. Expires on ',
                      'Właściciel rozpatruje wniosek. Pokój pozostaje dostępny i nie pobieramy opłat. Wniosek ważny do ',
                    )}
              {new Date(a.expiresAt).toLocaleDateString(pl ? 'pl-PL' : 'en-GB')}
            </p>
          )}
          <ApplicationDecision
            key={a.id + a.status}
            landlord={p.landlord}
            canApprove={place.publicationStatus !== 'PAUSED' && !a.termsNeedReview}
            applicant={!p.owner && !p.landlord}
            status={a.status}
            busy={busy}
            locale={locale}
            onDecide={(decision, reason) =>
              run(() => decide({ applicationId: a.id, decision, reason, locale: locale === 'pl' ? 'pl' : 'en' }))
            }
          />
          {['approved', 'completed'].includes(a.status) && (
            <div className="bg-slate-50 p-4 rounded-xl space-y-4">
              <p className="text-xs text-slate-600">
                {say(
                  'All three participants confirm each stage. Arrange documents and payments directly; these updates are participant reports.',
                  'Wszystkie trzy strony potwierdzają każdy etap. Dokumenty i płatności ustalacie bezpośrednio; aktualizacje są oświadczeniami uczestników.',
                )}
              </p>
              <WorkflowStepper
                label={say('Handover progress', 'Postęp przekazania')}
                steps={[
                  {
                    title: say('Agreement', 'Umowa'),
                    description: say('Signed by participants', 'Podpisana przez strony'),
                  },
                  {
                    title: say('Deposit', 'Kaucja'),
                    description: say('Arrangements completed', 'Uzgodnione rozliczenie'),
                  },
                  {
                    title: say('Inspection & keys', 'Odbiór i klucze'),
                    description: say('Home handed over', 'Przekazany lokal'),
                  },
                ]}
                activeStep={handoverStage}
                completed={progress.steps.map(({ complete }) => complete)}
                compact
                statusLabel={(_index, complete, active) =>
                  complete
                    ? say('Confirmed', 'Potwierdzono')
                    : active
                      ? progress.waitingForOthers
                        ? say('Waiting for others', 'Oczekiwanie na pozostałych')
                        : say('Your next step', 'Twój kolejny krok')
                      : say('Up next', 'Następnie')
                }
              />
              <p className="font-semibold text-indigo-800" role="status">
                {a.status === 'completed'
                  ? say('All handover stages confirmed by all three participants.', 'Wszystkie trzy strony potwierdziły każdy etap przekazania.')
                  : <>{say('Next: ', 'Dalej: ')}{nextActionLabel(a.nextAction)}</>}
              </p>
              {progress.steps.map(({ step: s, locked }, i) => (
                <div key={s}>
                  {locked && a.status !== 'completed' && (
                    <p className="text-xs text-slate-600 mb-2">
                      {a.confirmations?.[s]?.[role]?.confirmed
                        ? say(
                            'To correct this step, remove later confirmations first.',
                            'Aby poprawić ten etap, najpierw usuń późniejsze potwierdzenia.',
                          )
                        : say(
                            'Available after all three participants confirm the earlier stages.',
                            'Dostępne po potwierdzeniu wcześniejszych etapów przez wszystkie trzy strony.',
                          )}
                    </p>
                  )}
                  <label className="flex gap-3 items-start">
                    <input
                      className="mt-1"
                      type="checkbox"
                      disabled={busy || a.status === 'completed' || locked}
                      checked={!!a.confirmations?.[s]?.[role]?.confirmed}
                      onChange={(e) =>
                        run(() =>
                          confirm({
                            applicationId: a.id,
                            step: s,
                            confirmed: e.target.checked,
                            locale: locale === 'pl' ? 'pl' : 'en',
                          }),
                        )
                      }
                    />
                    <span>
                      {i + 1}.{' '}
                      {s === 'documents'
                        ? say(
                            'I confirm the required agreement is signed',
                            'Potwierdzam podpisanie wymaganej umowy',
                          )
                        : s === 'deposit'
                          ? say(
                              'I confirm our agreed deposit arrangements are complete',
                              'Potwierdzam zakończenie uzgodnionych rozliczeń kaucji',
                            )
                          : say(
                              'I confirm inspection and key handover are complete',
                              'Potwierdzam odbiór lokalu i kluczy',
                            )}
                    </span>
                  </label>
                  <p className="text-sm mt-2">
                    {['tenant', 'landlord', 'applicant']
                      .map(
                        (r) =>
                          (r === 'tenant'
                            ? say('Departing tenant', 'Dotychczasowy najemca')
                            : r === 'landlord'
                              ? say('Landlord', 'Właściciel')
                              : say('Applicant', 'Kandydat')) +
                          ': ' +
                          (a.confirmations?.[s]?.[r]?.confirmed
                            ? say('confirmed', 'potwierdzono')
                            : say('pending', 'oczekuje')),
                      )
                      .join(' · ')}
                  </p>
                </div>
              ))}
            </div>
          )}
          {error && (
            <p role="alert" className="text-red-700">
              {error}
            </p>
          )}
          {notice && <p role="status">{notice}</p>}
        </div>
      </Dialog>
    );
  };
  return (
    <div className="shrink-0 flex flex-wrap items-center gap-x-4 border-b border-indigo-100 bg-indigo-50/60 px-4 text-sm">
      {a && (
        <button
          type="button"
          className="min-h-11 py-2 flex flex-1 items-center justify-between gap-3 text-left"
          onClick={() => {
            setSelected(a.id);
            setOpen(true);
          }}
        >
          <span>
            {say('Lease takeover', 'Przejęcie najmu')} · {status(a.status)}
          </span>
          <span className="font-semibold text-indigo-700">
            {say('Review', 'Sprawdź')}
            {requests.length > 1 && ' (' + requests.length + ')'}
          </span>
        </button>
      )}
      {eligible && (
        <button type="button" className="min-h-11 font-semibold text-indigo-700" onClick={() => setApplying(true)}>
          {say('Request landlord approval', 'Poproś o zgodę właściciela')}
        </button>
      )}
      {eligible && (
        <EarlyLockModal
          isOpen={applying}
          onClose={() => {
            setApplying(false);
            setSelected('');
          }}
          listing={listing}
          locale={locale}
        />
      )}
      {review()}
    </div>
  );
}
