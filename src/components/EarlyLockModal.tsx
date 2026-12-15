import { useEffect, useState } from 'react';
import { useMutation } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { RELOK8_LAUNCH_PRICING } from '../config/pricing';
import type { Listing } from '../types';
import type { SupportedLocale } from '../utils/formatters';
import { canRequestTakeover } from '../utils/leaseTiming';
import { Button, Dialog, StatusMessage } from './ui';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  listing: Listing;
  locale: SupportedLocale;
  currentUser: any;
  onRequireLogin?: (reason: string) => void;
}

export function EarlyLockModal({ isOpen, onClose, locale, currentUser, listing, onRequireLogin }: Props) {
  const request = useMutation(api.workflow.request);
  const [status, setStatus] = useState<{ kind: 'info' | 'success' | 'error'; message: string } | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    setStatus(null);
  }, [isOpen, listing.id]);

  const submit = async () => {
    if (!canRequestTakeover(listing)) {
      setStatus({
        kind: 'error',
        message:
          locale === 'pl'
            ? 'Ogłoszenie nie przyjmuje teraz wniosków. Zapytaj najemcę o aktualny status.'
            : 'This listing is not accepting applications. Ask the tenant for updated timing.',
      });
      return;
    }
    if (!currentUser) {
      onRequireLogin?.('Sign in to request landlord approval.');
      return;
    }
    setPending(true);
    try {
      await request({
        listingId: listing.id,
        message:
          locale === 'pl'
            ? 'Proszę o rozpatrzenie wniosku o przejęcie najmu. Warunki do uzgodnienia.'
            : 'Please review my takeover request. Dates and terms are to be agreed.',
        locale: locale === 'pl' ? 'pl' : 'en',
      });
      setStatus({
        kind: 'success',
        message:
          locale === 'pl'
            ? 'Wniosek otrzymany. Właściciel ma 7 dni na decyzję. Śledź wniosek w My Place. Nie dokonano rezerwacji ani płatności.'
            : 'Request received. The landlord has 7 days to review it. Track it in My Place. No reservation or payment has been made.',
      });
    } catch (error: any) {
      setStatus({
        kind: 'error',
        message: error.message || 'Could not send your request.',
      });
    } finally {
      setPending(false);
    }
  };

  const sent = status?.kind === 'success';
  const eligible = canRequestTakeover(listing);

  return (
    <Dialog
      open={isOpen}
      onClose={onClose}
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
            disabled={!eligible || sent}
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
        <p className="text-sm leading-relaxed text-[var(--color-text-muted)]">
          {locale === 'pl'
            ? `Złożenie wniosku jest bezpłatne. Jeśli właściciel go zaakceptuje, opłata za potwierdzenie rezerwacji wyniesie ${RELOK8_LAUNCH_PRICING.tenantReservationConfirmationPLN} PLN. Nie blokujemy teraz żadnych środków.`
            : `Applying is free. If the landlord accepts, the reservation confirmation fee will be ${RELOK8_LAUNCH_PRICING.tenantReservationConfirmationPLN} PLN. No money is charged or held now.`}
        </p>

        {!eligible && (
          <StatusMessage tone="warning">
            {locale === 'pl'
              ? 'Zaktualizowane daty są wymagane przed złożeniem wniosku.'
              : 'Updated dates or an open listing are required before applying.'}
          </StatusMessage>
        )}

        {status ? (
          <StatusMessage tone={status.kind === 'error' ? 'error' : status.kind === 'success' ? 'success' : 'info'}>
            {status.message}
          </StatusMessage>
        ) : (
          <p role="status" className="sr-only" aria-live="polite" />
        )}
      </div>
    </Dialog>
  );
}
