import { useEffect, useState } from 'react';
import { useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { RELOK8_LAUNCH_PRICING } from '../config/pricing';
import type { SupportedLocale } from '../utils/formatters';
import { canRequestTakeover } from '../utils/leaseTiming';
import { Button, Dialog, StatusMessage } from './ui';
import { HousingTermsSummary } from './HousingTermsSummary';
import { housingTermsVersion, type HousingTerms } from '../../convex/lib/listingTerms';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  listing: { id: string; availableDate: string; leaseEndDate: string; publicationStatus?: string; terms: HousingTerms };
  locale: SupportedLocale;
}

export function EarlyLockModal({ isOpen, onClose, locale, listing }: Props) {
  const request = useMutation(api.workflow.request);
  const [error, setError] = useState('');
  const defaultMessage =
    locale === 'pl'
      ? 'Proszę o rozpatrzenie mojego wniosku o przejęcie najmu.'
      : 'I’d like to take over this lease. Could you review my request?';
  const [message, setMessage] = useState(defaultMessage);
  const [pending, setPending] = useState(false);
  const [acceptedTerms, setAcceptedTerms] = useState(false);

  useEffect(() => {
    setError('');
    if (isOpen) { setMessage(defaultMessage); setAcceptedTerms(false); }
  }, [isOpen, listing.id, defaultMessage]);

  const eligible = canRequestTakeover(listing);
  const submit = async () => {
    if (!eligible || pending || !message.trim() || !acceptedTerms) return;
    setPending(true);
    try {
      await request({
        listingId: listing.id,
        message: message.trim(),
        termsAccepted: true,
        termsVersion: housingTermsVersion(listing.terms),
        locale: locale === 'pl' ? 'pl' : 'en',
      });
      onClose();
    } catch (error) {
      setError(
        error instanceof Error
          ? error.message
          : locale === 'pl'
            ? 'Nie udało się wysłać wniosku.'
            : 'Could not send your request.',
      );
    } finally {
      setPending(false);
    }
  };

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
      // Keep the stable DOM id for existing integrations while the visible title
      // and dialog label describe the actual takeover-request action.
      titleId="payment-status-title"
      title={locale === 'pl' ? 'Wniosek o przejęcie najmu' : 'Request a lease takeover'}
      closeLabel={locale === 'pl' ? 'Zamknij' : 'Close'}
      size="sm"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            {locale === 'pl' ? 'Zamknij' : 'Close'}
          </Button>
          <Button
            variant="primary"
            disabled={!eligible || pending || !message.trim() || !acceptedTerms}
            loading={pending}
            loadingText={locale === 'pl' ? 'Wysyłanie…' : 'Sending…'}
            onClick={submit}
          >
            {locale === 'pl' ? 'Poproś właściciela o zgodę' : 'Request landlord approval'}
          </Button>
        </>
      }
    >
      <div className="space-y-4">
        <HousingTermsSummary terms={listing.terms} locale={locale} />
        <label className="flex items-start gap-2 text-sm text-slate-800">
          <input type="checkbox" className="mt-1" checked={acceptedTerms} disabled={pending} onChange={event => setAcceptedTerms(event.target.checked)} />
          <span>{locale === 'pl' ? 'Zapoznałem się z warunkami ogłoszenia.' : 'I have reviewed the advertised housing terms.'}</span>
        </label>
        <label className="grid gap-2 text-sm font-medium">
          {locale === 'pl' ? 'Wiadomość do najemcy i właściciela' : 'Message for the tenant and landlord'}
          <textarea
            className="min-h-24 rounded-xl border border-slate-300 p-3 font-normal"
            required
            maxLength={3000}
            value={message}
            disabled={pending}
            onChange={(event) => setMessage(event.target.value)}
          />
        </label>
        <p>
          {locale === 'pl'
            ? 'Właściciel ma 7 dni na decyzję. Odpowiedź zobaczysz w tej rozmowie.'
            : 'The landlord has 7 days to review your request. Follow the decision here in this conversation.'}
        </p>
        <p className="text-sm leading-relaxed text-[var(--color-text-muted)]">
          {locale === 'pl'
            ? `Złożenie wniosku jest bezpłatne. Kwota ${RELOK8_LAUNCH_PRICING.tenantReservationConfirmationPLN} PLN jest proponowaną ceną; płatności Relok8 są wyłączone i obecnie nic nie jest należne ani blokowane.`
            : `Applying is free. ${RELOK8_LAUNCH_PRICING.tenantReservationConfirmationPLN} PLN is proposed pricing; Relok8 checkout is disabled, so no fee is currently due or held.`}
        </p>

        {!eligible && (
          <StatusMessage tone="warning">
            {locale === 'pl'
              ? 'Zaktualizowane daty są wymagane przed złożeniem wniosku.'
              : 'Updated dates or an open listing are required before applying.'}
          </StatusMessage>
        )}

        {error && <StatusMessage tone="error">{error}</StatusMessage>}
      </div>
    </Dialog>
  );
}
