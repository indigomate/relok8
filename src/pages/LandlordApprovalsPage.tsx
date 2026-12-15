import { useState } from 'react';
import { useConvexAuth, useMutation, useQuery } from 'convex/react';
import { ArrowLeft, CheckCircle2, Clock3, ShieldCheck } from 'lucide-react';
import { api } from '../../convex/_generated/api';
import { ApplicationDecision } from '../components/ApplicationDecision';
import {
  Badge,
  Button,
  EmptyState,
  LoadingState,
  StatusMessage,
  Surface,
} from '../components/ui';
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
  const say = (en: string, po: string) => (pl ? po : en);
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

  const statusTone = (status: string) => {
    if (status === 'requested') return 'warning' as const;
    if (status === 'approved' || status === 'completed') return 'success' as const;
    return 'neutral' as const;
  };

  const decisionCard = ({ place, application }: any) => (
    <Surface key={application.id} as="article" padding="lg" elevation="xs" className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="space-y-1">
          <p className="text-xs font-bold uppercase tracking-[0.12em] text-[var(--color-primary-text)]">
            {place.title} · {place.city}
          </p>
          <h2 className="text-lg font-bold text-[var(--color-text)]">
            {application.name || say('Applicant', 'Kandydat')}
          </h2>
          <p className="text-sm text-[var(--color-text-muted)]">{application.message}</p>
        </div>
        <Badge tone={statusTone(application.status)} dot>
          {application.status === 'requested' ? say('Needs your decision', 'Wymaga decyzji') : application.status}
        </Badge>
      </div>

      <Surface tone="subtle" padding="sm" className="grid gap-3 text-sm sm:grid-cols-3">
        <div>
          <span className="block text-xs text-[var(--color-text-muted)]">{say('Move-in', 'Wprowadzenie')}</span>
          <strong className="tnum font-semibold text-[var(--color-text)]">{place.moveInDate}</strong>
        </div>
        <div>
          <span className="block text-xs text-[var(--color-text-muted)]">{say('Current lease ends', 'Koniec obecnego najmu')}</span>
          <strong className="tnum font-semibold text-[var(--color-text)]">{place.leaseEndDate}</strong>
        </div>
        <div>
          <span className="block text-xs text-[var(--color-text-muted)]">{say('Listing status', 'Status ogłoszenia')}</span>
          <strong className="font-semibold text-[var(--color-text)]">{place.status}</strong>
        </div>
      </Surface>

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
    </Surface>
  );

  if (isLoading) {
    return (
      <main className="min-h-screen bg-[var(--color-bg)] px-4 py-12">
        <div className="mx-auto max-w-[var(--container-workspace)]">
          <LoadingState label={say('Loading approvals…', 'Wczytywanie zgód…')} />
        </div>
      </main>
    );
  }

  if (!isAuthenticated) {
    return (
      <main className="min-h-screen bg-[var(--color-bg)] px-4 py-16">
        <Surface padding="lg" elevation="xs" className="mx-auto max-w-lg text-center space-y-4">
          <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-[var(--color-secondary)] text-[var(--color-primary)]">
            <ShieldCheck className="h-6 w-6" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold text-[var(--color-text)]">
            {say('Landlord approval inbox', 'Skrzynka zgód wynajmującego')}
          </h1>
          <p className="text-sm text-[var(--color-text-muted)]">
            {say(
              'Sign in with the verified email that received the property invitation.',
              'Zaloguj się zweryfikowanym adresem e-mail, na który wysłano zaproszenie do lokalu.',
            )}
          </p>
          <Button variant="primary" onClick={onRequireLogin}>
            {say('Sign in securely', 'Zaloguj się bezpiecznie')}
          </Button>
        </Surface>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-[var(--color-bg)] pb-28 text-[var(--color-text)]">
      <div className="mx-auto max-w-[var(--container-workspace)] px-4 py-7 sm:px-6 sm:py-10 space-y-6">
        <Button
          variant="ghost"
          size="md"
          leadingIcon={<ArrowLeft className="h-4 w-4" />}
          onClick={() => navigateTo(prefix + '/landlord')}
        >
          {say('Back to properties', 'Wróć do lokali')}
        </Button>

        <Surface as="header" tone="dark" padding="lg" elevation="raised">
          <div className="flex items-start gap-4">
            <span className="rounded-2xl bg-indigo-500/20 p-3 text-indigo-300 shrink-0">
              <ShieldCheck className="h-7 w-7" aria-hidden="true" />
            </span>
            <div>
              <p className="text-xs font-bold uppercase tracking-[0.14em] text-indigo-300">
                {say('Verified landlord workspace', 'Zweryfikowana przestrzeń wynajmującego')}
              </p>
              <h1 className="mt-1 text-2xl font-bold sm:text-3xl text-white">
                {say('Approval inbox', 'Skrzynka zgód')}
              </h1>
              <p className="mt-2 max-w-2xl text-sm text-slate-300 leading-relaxed">
                {say(
                  'Review takeover requests for properties connected to your verified email. Approval coordinates the handover; it does not sign a contract or record a payment.',
                  'Sprawdzaj wnioski o cesję dla lokali połączonych ze zweryfikowanym adresem e-mail. Zgoda koordynuje przekazanie; nie podpisuje umowy ani nie rejestruje płatności.',
                )}
              </p>
            </div>
          </div>
        </Surface>

        {error && <StatusMessage tone="error">{error}</StatusMessage>}
        {notice && <StatusMessage tone="success">{notice}</StatusMessage>}

        {!places ? (
          <LoadingState label={say('Loading requests…', 'Wczytywanie wniosków…')} />
        ) : landlordPlaces.length === 0 ? (
          <EmptyState
            icon={<ShieldCheck className="h-6 w-6" />}
            title={say('No connected properties yet', 'Brak połączonych lokali')}
            description={say(
              'Open the invitation email and accept it with this verified account.',
              'Otwórz wiadomość z zaproszeniem i zaakceptuj je na tym zweryfikowanym koncie.',
            )}
          />
        ) : (
          <>
            <section className="space-y-4">
              <div className="flex items-center gap-2">
                <Clock3 className="h-5 w-5 text-[var(--color-warning)]" aria-hidden="true" />
                <h2 className="text-xl font-bold tnum">
                  {say(`Waiting for you (${pending.length})`, `Czeka na Ciebie (${pending.length})`)}
                </h2>
              </div>
              {pending.length ? (
                pending.map(decisionCard)
              ) : (
                <StatusMessage tone="success">
                  <span className="inline-flex items-center gap-2 font-semibold">
                    <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                    {say('You are all caught up.', 'Wszystko jest sprawdzone.')}
                  </span>
                </StatusMessage>
              )}
            </section>

            {!!history.length && (
              <section className="space-y-4">
                <h2 className="text-xl font-bold">{say('Decision history', 'Historia decyzji')}</h2>
                {history.map(decisionCard)}
              </section>
            )}
          </>
        )}
      </div>
    </main>
  );
}
