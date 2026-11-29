import { useEffect, useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';
import type { SupportedLocale } from '../utils/formatters';

export function DeleteListingControl({
  listingId,
  listingTitle,
  locale,
  onDelete,
}: {
  listingId: string;
  listingTitle: string;
  locale: SupportedLocale;
  onDelete: () => Promise<void>;
}) {
  const pl = locale === 'pl';
  const say = (en: string, po: string) => pl ? po : en;
  const [confirming, setConfirming] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const confirmButtonRef = useRef<HTMLButtonElement>(null);
  const panelId = `delete-listing-${listingId}`;

  useEffect(() => {
    if (confirming) confirmButtonRef.current?.focus();
  }, [confirming]);

  const close = () => {
    if (busy) return;
    setConfirming(false);
    setError('');
  };

  if (!confirming) {
    return (
      <button
        type="button"
        aria-expanded="false"
        aria-controls={panelId}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-rose-200 bg-white px-4 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 focus:outline-none focus:ring-2 focus:ring-rose-600 focus:ring-offset-2"
        onClick={() => setConfirming(true)}
      >
        <Trash2 size={15} aria-hidden="true" />
        {say('Delete listing', 'Usuń ogłoszenie')}
      </button>
    );
  }

  return (
    <div id={panelId} role="region" aria-label={say('Delete listing confirmation', 'Potwierdzenie usunięcia ogłoszenia')} className="w-full rounded-xl border border-rose-200 bg-rose-50 p-4 sm:max-w-md space-y-3">
      <div>
        <p className="font-bold text-rose-950">{say('Permanently delete this listing?', 'Trwale usunąć to ogłoszenie?')}</p>
        <p className="mt-1 text-xs leading-5 text-rose-900">
          {say(`“${listingTitle}” and its related conversations and activity will be removed. This cannot be undone.`, `„${listingTitle}” oraz powiązane rozmowy i aktywność zostaną usunięte. Tej operacji nie można cofnąć.`)}
        </p>
      </div>
      {error && <p role="alert" className="text-xs font-semibold text-rose-800">{error}</p>}
      <div className="flex flex-wrap gap-2">
        <button
          ref={confirmButtonRef}
          type="button"
          disabled={busy}
          className="min-h-11 rounded-xl bg-rose-700 px-4 py-2 text-xs font-bold text-white hover:bg-rose-800 disabled:cursor-wait disabled:opacity-60"
          onClick={async () => {
            setBusy(true);
            setError('');
            try {
              await onDelete();
            } catch (caught) {
              setError(caught instanceof Error ? caught.message : say('Could not delete the listing. Try again.', 'Nie udało się usunąć ogłoszenia. Spróbuj ponownie.'));
              setBusy(false);
            }
          }}
        >
          {busy ? say('Deleting…', 'Usuwanie…') : say('Delete permanently', 'Usuń trwale')}
        </button>
        <button type="button" disabled={busy} className="min-h-11 rounded-xl px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-white disabled:opacity-50" onClick={close}>
          {say('Keep listing', 'Zachowaj ogłoszenie')}
        </button>
      </div>
    </div>
  );
}
