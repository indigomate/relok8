import { timingLabels, leaseHasEnded } from '../utils/leaseTiming';
import { formatDate, formatPLN } from '../utils/formatters';
import { useEffect, useState } from 'react';
import { PropertySettings } from './PropertySettings';
import { useQuery, useMutation, useAction, useConvexAuth } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { navigateTo, navigateToListing } from '../utils/router';
import { SupportedLocale } from '../utils/formatters';
import { DeleteListingControl } from './DeleteListingControl';
export function HomeDetails({
  locale = 'en',
  onRequireLogin,
  onDeleteListing,
  workspace,
}: {
  workspace?: 'landlord' | 'tenant';
  locale?: SupportedLocale;
  onRequireLogin: () => void;
  onDeleteListing?: (id: string) => Promise<boolean | void> | void;
}) {
  const pl = locale === 'pl',
    say = (en: string, po: string) => (pl ? po : en),
    prefix = pl ? '/pl' : '';
  const { isAuthenticated, isLoading } = useConvexAuth();
  const landlordOnly = workspace === 'landlord';

  const search = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search);
  const token = landlordOnly ? search.get('invite') : null;
  const home = useQuery(api.leases.myHome, isAuthenticated && !landlordOnly ? {} : 'skip');
  const places = useQuery(
    api.workflow.activity,
    isAuthenticated && landlordOnly && !token ? { workspace: 'properties' } : 'skip',
  );
  const write = useMutation(api.domain.write);
  const prepareWorkspace = useMutation(api.leases.prepareMyWorkspace);
  const publish = useMutation(api.workflow.publication),
    permission = useMutation(api.workflow.permission),
    deleteLease = useMutation(api.leases.deleteLease);
  const [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [notice, setNotice] = useState(''),
    [inviteUrl, setInviteUrl] = useState(''),
    [inviteEmail, setInviteEmail] = useState(''),
    [invitePlace, setInvitePlace] = useState('');

  const [selectedId, setSelectedId] = useState(() => search.get('listing') || search.get('chat') || '');
  const selected = places?.find((p) => p.id === selectedId) || places?.[0];
  const p = landlordOnly
    ? selected && { ...selected, owner: false, photo: undefined, district: selected.address }
    : home && { ...home, landlord: false, tenantDisplayName: undefined };
  const previewInvitation = useAction(api.workflow.invitationPreviewVerified);
  const acceptInvitation = useAction(api.domain.acceptInvitationVerified);
  const [invitation, setInvitation] = useState<{
    error?: string;
    title?: string;
    address?: string;
    city?: string;
  } | null>(null);
  useEffect(() => {
    let active = true;
    setInvitation(null);
    if (isAuthenticated && token) {
      previewInvitation({ token })
        .then((result) => {
          if (active) setInvitation(result);
        })
        .catch(() => {
          if (active)
            setInvitation({ error: 'Could not verify invitation. Sign in with the intended email and try again.' });
        });
    }
    return () => {
      active = false;
    };
  }, [isAuthenticated, token, previewInvitation]);
  const run = async (fn: () => Promise<unknown>) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await fn();
      window.dispatchEvent(new Event('relok8:workflow'));
      window.dispatchEvent(new Event('relok8:notifications'));
      setNotice(say('Saved.', 'Zapisano.'));
    } catch (e: any) {
      setError(e.message || say('Could not save. Please try again.', 'Nie udało się zapisać. Spróbuj ponownie.'));
    } finally {
      setBusy(false);
    }
  };

  const primary =
    'inline-flex min-h-11 items-center justify-center rounded-xl bg-indigo-600 px-5 font-semibold text-white hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-wait';
  if (isLoading || (isAuthenticated && !token && (landlordOnly ? !places : home === undefined)))
    return <p role="status">{say('Loading your home…', 'Ładowanie lokalu…')}</p>;
  if (!isAuthenticated)
    return (
      <section className="space-y-5 rounded-2xl border border-slate-200 bg-white p-6 text-sm">
        <p>
          {token
            ? say(
                'Sign in with the email that received the invitation.',
                'Zaloguj się adresem odbiorcy zaproszenia.',
              )
            : say('Sign in to manage your home.', 'Zaloguj się, aby zarządzać swoim lokalem.')}
        </p>
        <button className={primary} onClick={onRequireLogin}>
          {say('Sign in', 'Zaloguj się')}
        </button>
      </section>
    );
  const ended = !!p?.leaseEndDate && leaseHasEnded(p.leaseEndDate);
  const connected = p?.landlordConnected;
  const markedVacant = !landlordOnly && home?.owner && home.occupancyStatus === 'vacant';
  const canConfirmOccupancy = markedVacant && !ended && home?.workspaceCanPrepare;
  const canOpenWorkspace = connected && (landlordOnly ||
    (!ended && !markedVacant && (home?.workspaceAvailable || home?.workspaceCanPrepare)));
  return (
    <section className="space-y-5 text-sm">
      {error && (
        <p role="alert" className="bg-red-50 text-red-700 p-4 rounded-xl">
          {error}
        </p>
      )}
      {notice && <p role="status">{notice}</p>}
      {token && (
        <section className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 space-y-3">
          <h2 className="text-base font-bold">{say('Landlord invitation', 'Zaproszenie właściciela')}</h2>
          <p>
            {say(
              'Accept only if you are the landlord for the property shared by the sender. Invitations expire after 7 days and require the intended recipient’s verified email. Accepting does not approve an applicant.',
              'Zaakceptuj tylko, jeśli jesteś właścicielem lokalu wskazanego przez nadawcę. Zaproszenie wygasa po 7 dniach i wymaga zweryfikowanego emaila odbiorcy. Akceptacja nie zatwierdza kandydata.',
            )}
          </p>
          {invitation?.error ? (
            <p role="alert" className="text-rose-700">
              {invitation.error}
            </p>
          ) : (
            <p>
              {invitation?.title} · {invitation?.address}, {invitation?.city}
            </p>
          )}
          <button
            disabled={busy || !invitation || !!invitation.error}
            className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50"
            onClick={() =>
              run(async () => {
                if (!token) return;
                const result = await acceptInvitation({ token, locale });
                window.history.replaceState({}, '', prefix + (result.destination || '/landlord'));
                window.dispatchEvent(new PopStateEvent('popstate'));
              })
            }
          >
            {say('Accept invitation', 'Przyjmij zaproszenie')}
          </button>
        </section>
      )}

      {!token && !p && (
        <section className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-9">
          <h2 className="text-xl font-bold tracking-tight">
            {landlordOnly
              ? say('No connected properties', 'Brak połączonych lokali')
              : say('Add your home', 'Dodaj swoje mieszkanie')}
          </h2>
          <p className="mt-2 max-w-md text-slate-600 leading-6">
            {landlordOnly
              ? say(
                  'Open the invitation from your tenant to connect a property.',
                  'Otwórz zaproszenie od najemcy, aby połączyć lokal.',
                )
              : say(
                  'List the place you rent and invite your landlord. You can have one home at a time.',
                  'Dodaj wynajmowane mieszkanie i zaproś właściciela. Możesz mieć jeden lokal naraz.',
                )}
          </p>
          {!landlordOnly && (
            <button className={primary + ' mt-6'} onClick={() => navigateTo(prefix + '/list')}>
              {say('Add my home', 'Dodaj lokal')}
            </button>
          )}
        </section>
      )}
      {landlordOnly && places && places.length > 1 && (
        <label className="grid gap-2 font-semibold">
          {say('Property', 'Lokal')}
          <select
            className="min-h-11 w-full rounded-xl border border-slate-200 bg-white px-3"
            value={selected?.id}
            onChange={(e) => {
              setSelectedId(e.target.value);
              setInvitePlace('');
              setError('');
              setNotice('');
            }}
          >
            {places.map((place) => (
              <option key={place.id} value={place.id}>
                {place.title} · {place.address}
              </option>
            ))}
          </select>
        </label>
      )}
      {!token && p && (
        <article className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xs divide-y divide-slate-100">
          <div className="p-5 sm:p-7 space-y-6">
            <div className="flex flex-wrap gap-5 items-center">
              {p.photo && (
                <img className="h-44 w-full sm:h-28 sm:w-40 rounded-xl object-cover" alt="" src={p.photo} />
              )}
              <div className="min-w-0 flex-1 break-words">
                <p className="mb-1 text-xs font-semibold text-indigo-700">
                  {ended
                    ? say('Lease ended', 'Umowa zakończona')
                    : p.status === 'TRANSFERRED'
                      ? say('Current home', 'Obecne mieszkanie')
                      : p.status === 'PAUSED'
                        ? say('Listing paused', 'Ogłoszenie wstrzymane')
                        : p.status === 'AVAILABLE'
                          ? say('Listed', 'Opublikowano')
                          : say('In progress', 'W toku')}
                </p>
                <h2 className="text-xl sm:text-2xl font-bold tracking-tight">{p.title}</h2>
                <p className="mt-1 text-slate-600">{[p.district, p.city].filter(Boolean).join(', ')}</p>
                {p.tenantDisplayName && <p className="mt-1">{p.tenantDisplayName}</p>}
              </div>
            </div>
            <dl className="flex flex-wrap gap-y-4 gap-x-8 sm:justify-between">
              {[
                [say('Monthly rent', 'Czynsz miesięczny'), p.rentPLN != null && formatPLN(p.rentPLN, locale)],
                [
                  p.status === 'TRANSFERRED'
                    ? say('Lease starts', 'Początek najmu')
                    : timingLabels(p.occupancyStatus, locale).date,
                  p.moveInDate && formatDate(p.moveInDate, locale),
                ],
                [timingLabels(p.occupancyStatus, locale).end, p.leaseEndDate && formatDate(p.leaseEndDate, locale)],
              ].map(
                ([label, value]) =>
                  value && (
                    <div key={String(label)}>
                      <dt className="text-xs text-slate-500">{label}</dt>
                      <dd className="mt-1 font-semibold tabular-nums">{value}</dd>
                    </div>
                  ),
              )}
            </dl>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-4 p-5 sm:px-7 bg-[var(--color-bg-subtle)] border-t border-[var(--color-border)]">
            <div>
              <h3 className="font-bold">
                {say('Manage my place', 'Zarządzaj miejscem')}
              </h3>
              <p className="mt-1 text-slate-600">
                {canOpenWorkspace
                  ? say('Documents, repairs and rent records', 'Dokumenty, naprawy i ewidencja czynszu')
                  : ended
                    ? say('The recorded lease end date has passed. Update your lease details if you still live here.', 'Zapisana data końca najmu minęła. Zaktualizuj dane umowy, jeśli nadal tu mieszkasz.')
                    : canConfirmOccupancy
                      ? say('This home is marked as vacant. Confirm if you still live here.', 'Ten lokal jest oznaczony jako wolny. Potwierdź, jeśli nadal tu mieszkasz.')
                    : connected
                      ? say('Your tenancy access needs review. Contact support for help.', 'Dostęp do najmu wymaga sprawdzenia. Skontaktuj się z pomocą.')
                      : say(
                        'Connect your landlord to open your shared workspace.',
                        'Połącz konto właściciela, aby otworzyć wspólną przestrzeń.',
                      )}
              </p>
            </div>
            {canConfirmOccupancy && (
              <button
                disabled={busy}
                className={primary}
                onClick={() => run(() => prepareWorkspace({ confirmOccupied: true }))}
              >
                {busy ? say('Saving…', 'Zapisywanie…') : say('I still live here', 'Nadal tu mieszkam')}
              </button>
            )}
            {canOpenWorkspace && (
              <button
                className={primary}
                disabled={busy}
                onClick={() => run(async () => {
                  if (!landlordOnly && !home?.workspaceAvailable) await prepareWorkspace({});
                  navigateTo(prefix + '/os', { role: landlordOnly ? 'landlord' : 'tenant', listing: p.id, from: 'place' });
                })}
              >
                <span>{busy ? say('Opening…', 'Otwieranie…') : say('Manage my place', 'Zarządzaj miejscem')}</span>
              </button>
            )}
          </div>
          {(p.owner || p.landlord || canOpenWorkspace) && (
            <div className="space-y-3 p-5 sm:px-7">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 break-words">
                  <h3 className="font-semibold">
                    {p.landlord ? say('Tenant', 'Najemca') : say('Landlord', 'Właściciel')}
                  </h3>
                  <p className="text-slate-600">
                    {p.landlordConnected
                      ? say('Connected', 'Połączono')
                      : p.landlordEmail
                        ? say('Awaiting invitation acceptance', 'Oczekiwanie na przyjęcie zaproszenia')
                        : say('Email needed', 'Brak adresu e-mail')}
                  </p>
                  {p.owner && p.landlordEmail && <p className="text-slate-600">{p.landlordEmail}</p>}
                </div>
                {p.landlordConnected && (
                  <button
                    className="min-h-11 font-semibold text-indigo-700"
                    onClick={() => navigateTo(prefix + '/messages', { place: p.id, ...(landlordOnly ? { workspace: 'landlord' } : {}) })}
                  >
                    {say('Open home chat', 'Otwórz rozmowę')}
                  </button>
                )}
              </div>
              {connected && p.status !== 'TRANSFERRED' && (
                <p className="text-xs text-slate-500">
                  {p.permission
                    ? say('Advertising permission confirmed', 'Potwierdzono zgodę na publikację')
                    : say('Advertising permission pending', 'Oczekiwanie na zgodę na publikację')}
                </p>
              )}
              {p.landlord && p.status !== 'TRANSFERRED' && (
                <button
                  disabled={busy}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold disabled:opacity-50"
                  onClick={() => run(() => permission({ listingId: p.id, approved: !p.permission }))}
                >
                  {p.permission
                    ? say('Withdraw advertising permission', 'Wycofaj zgodę na ogłoszenie')
                    : say('Confirm permission to advertise', 'Potwierdź zgodę na ogłoszenie')}
                </button>
              )}
              {p.owner && p.landlordPhone && (
                <p className="text-xs text-slate-600">
                  {say('Private landlord contact', 'Prywatny kontakt do właściciela')} ·{' '}
                  <a href={`tel:${p.landlordPhone}`}>{p.landlordPhone}</a>
                </p>
              )}
              {p.owner && (
                <div className="flex flex-wrap gap-3">
                  {!p.landlordConnected && (
                    <button
                      className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold disabled:opacity-50"
                      onClick={() => {
                        setInvitePlace(p.id);
                        setInviteEmail(p.landlordEmail || '');
                        setInviteUrl('');
                      }}
                    >
                      {!p.landlordEmail
                        ? say('Add landlord email', 'Dodaj e-mail wynajmującego')
                        : say('Resend or change invitation', 'Wyślij ponownie lub zmień zaproszenie')}
                    </button>
                  )}
                </div>
              )}
              {invitePlace === p.id && (
                <form
                  className="p-4 bg-slate-50 rounded-xl space-y-3"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(async () => {
                      const result = (await write({
                        operation: 'invitation',
                        input: {
                          placeId: p.id,
                          email: inviteEmail,
                          role: 'landlord',
                          locale,
                        },
                      })) as { token: string };
                      setInviteUrl(window.location.origin + prefix + '/landlord?invite=' + result.token);
                    });
                  }}
                >
                  <label className="grid gap-2">
                    {say('Landlord email', 'Email właściciela')}
                    <input
                      type="email"
                      required
                      className="border rounded-xl p-3"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                    />
                  </label>
                  <button
                    disabled={busy}
                    className="px-4 py-2.5 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold disabled:opacity-50"
                  >
                    {say('Email landlord invitation', 'Wyślij zaproszenie właścicielowi')}
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    className="min-h-11 px-4 text-sm font-semibold text-slate-600"
                    onClick={() => setInvitePlace('')}
                  >
                    {say('Close', 'Zamknij')}
                  </button>
                  {inviteUrl && (
                    <div className="space-y-2">
                      <p>
                        {say(
                          'Invitation queued. The backup link expires in 7 days.',
                          'Zaproszenie czeka na wysłanie. Link zapasowy wygasa po 7 dniach.',
                        )}
                      </p>
                      <button
                        type="button"
                        className="min-h-11 px-4 border rounded-xl text-sm font-semibold"
                        onClick={async () => {
                          try {
                            await navigator.clipboard.writeText(inviteUrl);
                            setNotice(say('Invitation link copied.', 'Skopiowano link zaproszenia.'));
                          } catch {
                            setError(
                              say(
                                'Could not copy. Select and copy the link below.',
                                'Nie udało się skopiować. Zaznacz i skopiuj link poniżej.',
                              ),
                            );
                          }
                        }}
                      >
                        {say('Copy invitation link', 'Kopiuj link zaproszenia')}
                      </button>
                      <input
                        aria-label={say('Invitation link', 'Link zaproszenia')}
                        readOnly
                        value={inviteUrl}
                        className="w-full border p-3 rounded-xl"
                        onFocus={(e) => e.target.select()}
                      />
                    </div>
                  )}
                </form>
              )}
            </div>
          )}
          {(p.owner || p.landlord) && (
            <div className="space-y-4 p-5 sm:px-7">
              {p.owner && (
                <div className="flex flex-wrap items-center gap-3">
                  {!ended && p.status === 'AVAILABLE' && (
                    <button
                      className="min-h-11 text-indigo-700 font-semibold mr-auto"
                      onClick={() => navigateToListing(p.id, p.title, locale)}
                    >
                      {say('View listing', 'Zobacz ogłoszenie')}
                    </button>
                  )}
                  {['AVAILABLE', 'PAUSED'].includes(p.status) && (
                    <button
                      className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold disabled:opacity-50"
                      disabled={busy}
                      onClick={() =>
                        run(() =>
                          publish({
                            listingId: p.id,
                            published: p.status === 'PAUSED',
                          }),
                        )
                      }
                    >
                      {p.status === 'PAUSED'
                        ? say('Publish again', 'Opublikuj ponownie')
                        : say('Pause listing', 'Wstrzymaj ogłoszenie')}
                    </button>
                  )}
                </div>
              )}
              <details className="border-t border-slate-100 pt-4">
                <summary className="cursor-pointer font-semibold min-h-11">
                  {p.owner
                    ? say('Manage listing', 'Zarządzaj ogłoszeniem')
                    : say('Property details', 'Szczegóły lokalu')}
                </summary>
                <PropertySettings
                  key={p.id}
                  listingId={p.id}
                  owner={p.owner}
                  landlord={p.landlord}
                  locale={locale}
                />
                {p.owner && p.status !== 'APPROVED' && (
                  <DeleteListingControl
                    listingId={p.id}
                    listingTitle={p.title}
                    locale={locale}
                    onDelete={async () => {
                      if (onDeleteListing) {
                        const result = await onDeleteListing(p.id);
                        if (result === false)
                          throw new Error(say('Listing was not deleted.', 'Ogłoszenie nie zostało usunięte.'));
                      } else {
                        const result = await deleteLease({ id: p.id });
                        if (!result.success)
                          throw new Error(
                            result.message || say('Listing was not deleted.', 'Ogłoszenie nie zostało usunięte.'),
                          );
                      }
                      window.dispatchEvent(new Event('relok8:workflow'));
                    }}
                  />
                )}
              </details>
            </div>
          )}
        </article>
      )}
    </section>
  );
}
