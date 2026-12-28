import { useState } from 'react';
import { useMutation, useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { Button, StatusMessage } from './ui';
import type { SupportedLocale } from '../utils/formatters';

export function PropertyVerification({ propertyId, status, documents, locale }: { propertyId: any; status: string; documents: { _id: any; title: string; visibility: string; storageId?: string }[]; locale: SupportedLocale }) {
  const pl = locale === 'pl';
  const say = (en: string, po: string) => pl ? po : en;
  const request = useQuery((api as any).propertiesV2.verificationRequest, { propertyId }) as { status: string; reviewNote?: string } | null | undefined;
  const submit = useMutation((api as any).propertiesV2.submitVerificationRequest);
  const [documentId, setDocumentId] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const evidence = documents.filter(doc => doc.visibility === 'landlord_only' && doc.storageId);
  if (status === 'verified') return null;
  return <section className="space-y-2 border-b border-[var(--color-border)] pb-5 text-sm">
    <h3 className="font-semibold">{say('Ownership review', 'Weryfikacja własności')}</h3>
    {request?.status === 'pending' || status === 'pending' ? <p className="text-[var(--color-text-muted)]">{say('Evidence submitted. Review pending.', 'Dowód przesłany. Oczekuje na sprawdzenie.')}</p> : <>
      <p className="text-[var(--color-text-muted)]">{say('Upload a private ownership document in Documents, then submit it for review.', 'Prześlij prywatny dokument własności w Dokumentach, a następnie zgłoś go do sprawdzenia.')}</p>
      {request?.status === 'rejected' && request.reviewNote && <StatusMessage tone="warning">{request.reviewNote}</StatusMessage>}
      {evidence.length > 0 && <div className="flex flex-wrap gap-2 items-center">
        <select aria-label={say('Ownership evidence', 'Dowód własności')} className="min-h-10 rounded-lg border border-[var(--color-border)] bg-white px-3" value={documentId} onChange={e => setDocumentId(e.target.value)}><option value="">{say('Select private document', 'Wybierz prywatny dokument')}</option>{evidence.map(doc => <option key={doc._id} value={doc._id}>{doc.title}</option>)}</select>
        <Button size="sm" disabled={!documentId || busy} onClick={async () => { if (!documentId || busy) return; setBusy(true); setError(''); try { await submit({ propertyId, evidenceDocumentId: documentId as any }); } catch (e: any) { setError(e.message); } finally { setBusy(false); } }}>{say('Submit for review', 'Wyślij do sprawdzenia')}</Button>
      </div>}
    </>}
    {error && <StatusMessage tone="error">{error}</StatusMessage>}
  </section>;
}
