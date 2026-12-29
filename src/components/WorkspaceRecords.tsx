import React, { useRef, useState } from 'react';
import { useUser } from '@clerk/react';
import { useMutation } from 'convex/react';
import { Files, Plus, Wrench, WalletCards } from 'lucide-react';
import type { Doc, Id } from '../../convex/_generated/dataModel';
import { leaseHasEnded } from '../utils/leaseTiming';
import { api } from '../../convex/_generated/api';
import { isMissingConvexFunctionError } from '../lib/convex/useOptionalQuery';
import { type SupportedLocale, formatPLN } from '../utils/formatters';
import { convexHttpApiOrigin } from '../utils/domains';
import { Badge, Button, EmptyState, FormField, Input, Select, StatusMessage, Surface, TabPanel, Table, Textarea } from './ui';

export type Workspace = {
  property: Doc<'properties'>;
  relationship: Doc<'propertyRelationships'>;
  tenancies: Doc<'tenancies'>[];
  maintenance: Doc<'maintenanceRequests'>[];
  documents: Doc<'propertyDocuments'>[];
  ledgerEntries: Doc<'paymentLedgerEntries'>[];
};

export function WorkspaceRecords({ selectedItem, workspaceRole, activeTab, locale }: {
  selectedItem: Workspace;
  workspaceRole: 'tenant' | 'landlord';
  activeTab: 'maintenance' | 'documents' | 'ledger';
  locale: SupportedLocale;
}) {
  const { user } = useUser();
  const say = (en: string, po: string) => locale === 'pl' ? po : en;
  const currentTenancy = selectedItem.tenancies.find(t => t.status === 'current' && !leaseHasEnded(t.endDate));
  const isSelectedManager = workspaceRole === 'landlord' && selectedItem.relationship.permissions.includes('manage_handover');
  const label = (key: string) => ({
    open: say('Open', 'Otwarte'), scheduled: say('Scheduled', 'Zaplanowane'),
    resolved: say('Resolved', 'Rozwiązane'), closed: say('Closed', 'Zamknięte'), in_progress: say('In progress', 'W toku'),
    urgent: say('Urgent', 'Pilne'), low: say('Low', 'Niski'), medium: say('Medium', 'Średni'), high: say('High', 'Wysoki'),
    general: say('General', 'Ogólne'), plumbing: say('Plumbing', 'Hydraulika'), electrical: say('Electrical', 'Elektryka'),
    heating: say('Heating', 'Ogrzewanie'), appliances: say('Appliances', 'Sprzęty'), access: say('Access', 'Dostęp'),
    tenancy_parties: say('Shared with tenancy parties', 'Dla stron najmu'), tenant_only: say('Tenant only', 'Tylko najemca'),
    landlord_only: say('Landlord only', 'Tylko właściciel'), lease_agreement: say('Lease agreement', 'Umowa najmu'),
    cesja_addendum: say('Lease transfer', 'Cesja'), handover_protocol: say('Handover', 'Protokół przekazania'),
    inventory: say('Inventory', 'Inwentarz'), receipt: say('Receipt', 'Potwierdzenie'), other: say('Other', 'Inne'),
    rent: say('Rent', 'Czynsz'), deposit: say('Deposit', 'Kaucja'), reservation_fee: say('Reservation fee', 'Opłata rezerwacyjna')
  } as Record<string, string>)[key] || key.replaceAll('_', ' ');
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const ledgerRequest = useRef<{ payload: string; key: string } | null>(null);
  const begin = () => { if (busyRef.current) return false; busyRef.current = true; setBusy(true); return true; };
  const finish = () => { busyRef.current = false; setBusy(false); };
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Maintenance form
  const [ticketTitle, setTicketTitle] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [ticketCategory, setTicketCategory] = useState<'plumbing' | 'electrical' | 'heating' | 'appliances' | 'access' | 'general'>('general');
  const [ticketPriority, setTicketPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');

  // Document form
  const [docTitle, setDocTitle] = useState('');
  const [docKind, setDocKind] = useState<'lease_agreement' | 'cesja_addendum' | 'handover_protocol' | 'inventory' | 'receipt' | 'other'>('handover_protocol');
  const [docVisibility, setDocVisibility] = useState<'landlord_only' | 'tenant_only' | 'tenancy_parties'>(workspaceRole === 'tenant' ? 'tenant_only' : 'tenancy_parties');
  const [docNotes, setDocNotes] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [confirmDocumentId, setConfirmDocumentId] = useState<string | null>(null);

  // Ledger schedule form
  const [ledgerKind, setLedgerKind] = useState<'rent' | 'deposit' | 'reservation_fee' | 'landlord_subscription'>('rent');
  const [ledgerAmount, setLedgerAmount] = useState('');
  const [ledgerDueDate, setLedgerDueDate] = useState('');
  const [ledgerDesc, setLedgerDesc] = useState('');

  const propertiesV2 = (api as any).propertiesV2;
  const createMaintenanceRequest = useMutation(propertiesV2.createMaintenanceRequest);
  const updateMaintenanceStatus = useMutation(propertiesV2.updateMaintenanceStatus);
  const addPropertyDocument = useMutation(propertiesV2.addPropertyDocument);
  const generatePrivateDocumentUploadUrl = useMutation(propertiesV2.generatePrivateDocumentUploadUrl);
  const claimPrivateDocumentUpload = useMutation(propertiesV2.claimPrivateDocumentUpload);
  const issuePrivateDocumentDownload = useMutation(propertiesV2.issuePrivateDocumentDownload);
  const removePropertyDocument = useMutation(propertiesV2.removePropertyDocument);
  const recordRentScheduleEntry = useMutation(propertiesV2.recordRentScheduleEntry);

  const notifyOk = (text: string) => {
    setFeedback({ kind: 'ok', text });
    if (typeof window !== 'undefined') window.dispatchEvent(new Event('relok8:notifications'));
  };
  const notifyErr = (err: unknown) => {
    if (isMissingConvexFunctionError(err)) {
      setFeedback({
        kind: 'err',
        text: say(
          'This action is temporarily unavailable. Please try again later.',
          'Ta czynność jest chwilowo niedostępna. Spróbuj ponownie później.',
        ),
      });
      return;
    }
    setFeedback({ kind: 'err', text: err instanceof Error ? err.message : String(err) });
  };

  function closeForm(form: HTMLFormElement) {
    const file = form.querySelector<HTMLInputElement>('input[type=file]');
    if (file) file.value = '';
    const disclosure = form.closest('details');
    if (!disclosure) return;
    disclosure.open = false;
    disclosure.querySelector('summary')?.focus();
  }

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    if (!begin()) return;
    setFeedback(null);
    try {
      await createMaintenanceRequest({
        propertyId: selectedItem.property._id,
        workspaceRole,
        ...(currentTenancy ? { tenancyId: currentTenancy._id } : {}),
        title: ticketTitle,
        description: ticketDesc,
        category: ticketCategory,
        priority: ticketPriority,
      });
      setTicketTitle('');
      setTicketDesc('');
      closeForm(form);
      notifyOk(say('Maintenance request recorded.', 'Zgłoszenie serwisowe zostało zapisane.'));
    } catch (err) {
      notifyErr(err);
    } finally { finish(); }
  };

  const handleAddDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    if (!begin()) return;
    setFeedback(null);
    try {
      let storageId: Id<'_storage'> | undefined;
      if (docFile) {
        if (!['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(docFile.type) || docFile.size > 10_000_000) throw new Error(say('Use a PDF or image under 10 MB.', 'Użyj pliku PDF lub obrazu poniżej 10 MB.'));
        const uploadUrl = await generatePrivateDocumentUploadUrl({ propertyId: selectedItem.property._id, workspaceRole });
        const response = await fetch(uploadUrl, { method: 'POST', headers: { 'Content-Type': docFile.type }, body: docFile });
        if (!response.ok) throw new Error(say('File upload failed. Try again.', 'Przesyłanie pliku nie powiodło się. Spróbuj ponownie.'));
        storageId = (await response.json()).storageId;
        await claimPrivateDocumentUpload({ propertyId: selectedItem.property._id, workspaceRole, storageId });
      }
      await addPropertyDocument({
        propertyId: selectedItem.property._id,
        workspaceRole,
        ...(currentTenancy ? { tenancyId: currentTenancy._id } : {}),
        kind: docKind,
        title: docTitle,
        visibility: docVisibility,
        ...(docNotes.trim() ? { notes: docNotes } : {}),
        ...(storageId ? { storageId, fileName: docFile?.name } : {}),
      });
      setDocTitle('');
      setDocNotes('');
      setDocFile(null);
      if (workspaceRole === 'tenant') setDocVisibility('tenant_only');
      closeForm(form);
      notifyOk(say('Document saved.', 'Dokument został zapisany.'));
    } catch (err) {
      notifyErr(err);
    } finally { finish(); }
  };

  const handleScheduleLedger = async (e: React.FormEvent) => {
    e.preventDefault();
    const form = e.currentTarget as HTMLFormElement;
    if (!begin()) return;
    setFeedback(null);
    try {
      const payload = {
        propertyId: selectedItem.property._id,
        ...(currentTenancy ? { tenancyId: currentTenancy._id } : {}),
        kind: ledgerKind,
        amountPLN: Number(ledgerAmount),
        ...(ledgerDueDate ? { dueDate: ledgerDueDate } : {}),
        description: ledgerDesc || `${ledgerKind.replace('_', ' ')} schedule`,
      };
      const serialized = JSON.stringify(payload);
      if (ledgerRequest.current?.payload !== serialized) ledgerRequest.current = { payload: serialized, key: crypto.randomUUID() };
      await recordRentScheduleEntry({ ...payload, idempotencyKey: ledgerRequest.current.key });
      ledgerRequest.current = null;
      setLedgerAmount('');
      setLedgerDesc('');
      closeForm(form);
      notifyOk(say('Entry saved. No payment has been collected.', 'Zapisano pozycję. Płatność nie została pobrana.'));
    } catch (err) {
      notifyErr(err);
    } finally { finish(); }
  };

  const Icon = activeTab === 'maintenance' ? Wrench : activeTab === 'documents' ? Files : WalletCards;
  return <div className="tp-records">
    {workspaceRole === 'tenant' && <header className="tp-record-heading">
      <Icon aria-hidden="true"/>
      <h2>{activeTab === 'maintenance' ? say('Maintenance requests', 'Zgłoszenia napraw') :
        activeTab === 'documents' ? say('Tenancy documents', 'Dokumenty najmu') : say('Rent records', 'Rozliczenia')}</h2>
    </header>}
    {feedback && <StatusMessage tone={feedback.kind === 'ok' ? 'success' : 'error'}>{feedback.text}</StatusMessage>}
    <TabPanel
      id="os-sub-panel-maintenance"
      labelledBy="os-sub-tab-maintenance"
      hidden={activeTab !== 'maintenance'}
    >
      <Surface padding="md" className="space-y-5">
        <details className="group rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-subtle)] px-4 py-3 [&_summary::-webkit-details-marker]:hidden">
            <summary className="cursor-pointer list-none text-sm font-semibold text-[var(--color-primary-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"><Plus size={16} aria-hidden="true" className="inline mr-2"/>{say('New maintenance request', 'Nowe zgłoszenie')}</summary>
            <div className="pt-4">
          <form onSubmit={handleCreateTicket} className="space-y-3"><fieldset disabled={busy} className="contents">
            <h3 className="text-sm font-bold text-[var(--color-text)]">
              {say('Describe the issue', 'Zgłoś usterkę techniczną')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <FormField label={say('Issue summary', 'Krótki opis usterki')} htmlFor="ticket-title" required>
                <Input
                  id="ticket-title" maxLength={160}
                  type="text"
                  required
                  value={ticketTitle}
                  onChange={(e) => setTicketTitle(e.target.value)}
                  placeholder={say('Leaking kitchen faucet', 'Cieknący kran w kuchni')}
                />
              </FormField>
              <FormField label={say('Category', 'Kategoria')} htmlFor="ticket-category">
                <Select
                  id="ticket-category"
                  value={ticketCategory}
                  onChange={(e) => setTicketCategory(e.target.value as typeof ticketCategory)}
                >
                  <option value="plumbing">{say('Plumbing', 'Hydraulika')}</option>
                  <option value="electrical">{say('Electrical', 'Elektryka')}</option>
                  <option value="heating">{say('Heating', 'Ogrzewanie')}</option>
                  <option value="appliances">{say('Appliances', 'Sprzęt AGD')}</option>
                  <option value="access">{say('Keys & Access', 'Klucze i dostęp')}</option>
                  <option value="general">{say('General', 'Ogólne')}</option>
                </Select>
              </FormField>
              <FormField label={say('Priority', 'Priorytet')} htmlFor="ticket-priority">
                <Select
                  id="ticket-priority"
                  value={ticketPriority}
                  onChange={(e) => setTicketPriority(e.target.value as typeof ticketPriority)}
                >
                  <option value="low">{say('Low priority', 'Niski priorytet')}</option>
                  <option value="medium">{say('Medium priority', 'Średni priorytet')}</option>
                  <option value="high">{say('High priority', 'Wysoki priorytet')}</option>
                  <option value="urgent">{say('Urgent', 'Pilne')}</option>
                </Select>
              </FormField>
            </div>

            <FormField label={say('Description', 'Opis zgłoszenia')} htmlFor="ticket-desc" required>
              <Textarea
                id="ticket-desc" maxLength={4000}
                required
                rows={2}
                value={ticketDesc}
                onChange={(e) => setTicketDesc(e.target.value)}
                placeholder={say('Describe location, access hours, and urgency…', 'Opisz miejsce, dostępność i pilność…')}
              />
            </FormField>

            <Button disabled={busy} type="submit" variant="primary" size="sm">
              {say('Submit request', 'Wyślij zgłoszenie')}
            </Button>
          </fieldset></form>
        </div></details>

        <div className="space-y-3">
          {selectedItem.maintenance?.length ? (
            selectedItem.maintenance.map((ticket) => (
              <Surface
                key={ticket._id}
                as="article"
                padding="sm"
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Badge tone="primary" className="uppercase tracking-wide">
                      {label(ticket.category)}
                    </Badge>
                    <Badge
                      tone={ticket.priority === 'urgent' || ticket.priority === 'high' ? 'warning' : 'neutral'}
                      className="capitalize"
                    >
                      {label(ticket.priority)}
                    </Badge>
                    <Badge tone={ticket.status === 'resolved' || ticket.status === 'closed' ? 'success' : 'neutral'} dot>
                      {label(ticket.status)}
                    </Badge>
                  </div>
                  <p className="font-semibold text-sm text-[var(--color-text)]">{ticket.title}</p>
                  <p className="text-xs sm:text-sm text-[var(--color-text-muted)]">{ticket.description}</p>
                </div>
                {isSelectedManager && (
                  <Select
                    controlSize="sm"
                    aria-label={say(`Status for ${ticket.title}`, `Status zgłoszenia ${ticket.title}`)}
                    value={ticket.status}
                    disabled={busy}
                    onChange={async (e) => {
                      if (!begin()) return;
                      try { await updateMaintenanceStatus({ requestId: ticket._id, status: e.target.value as typeof ticket.status }); notifyOk(say('Request updated.', 'Zgłoszenie zaktualizowane.')); }
                      catch (err) { notifyErr(err); } finally { finish(); }
                    }}
                    className="sm:w-44 shrink-0 font-semibold"
                  >
                    <option value="open">open</option>
                    <option value="in_progress">in_progress</option>
                    <option value="scheduled">scheduled</option>
                    <option value="resolved">resolved</option>
                    <option value="closed">closed</option>
                  </Select>
                )}
              </Surface>
            ))
          ) : (
            <EmptyState
              compact
              title={say('No requests yet', 'Brak zgłoszeń serwisowych')}
              description={say('New requests submitted by the tenant or landlord appear here.', 'Nowe zgłoszenia najemcy lub właściciela pojawią się tutaj.')}
            />
          )}
        </div>
      </Surface>
    </TabPanel>

    <TabPanel
      id="os-sub-panel-documents"
      labelledBy="os-sub-tab-documents"
      hidden={activeTab !== 'documents'}
    >
      <Surface padding="md" className="space-y-5">
        <details className="group rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-subtle)] px-4 py-3 [&_summary::-webkit-details-marker]:hidden">
            <summary className="cursor-pointer list-none text-sm font-semibold text-[var(--color-primary-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"><Plus size={16} aria-hidden="true" className="inline mr-2"/>{say('Add a document', 'Dodaj dokument')}</summary>
            <div className="pt-4">
          <form onSubmit={handleAddDocument} className="space-y-3"><fieldset disabled={busy} className="contents">
            <h3 className="text-sm font-bold text-[var(--color-text)]">
              {say('Document details', 'Szczegóły dokumentu')}
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <FormField label={say('Document title', 'Tytuł dokumentu')} htmlFor="doc-title" required>
                <Input
                  id="doc-title"
                  type="text"
                  required
                  value={docTitle}
                  onChange={(e) => setDocTitle(e.target.value)}
                  placeholder={say('Handover protocol', 'Protokół zdawczo-odbiorczy')}
                />
              </FormField>
              <FormField label={say('Document type', 'Typ dokumentu')} htmlFor="doc-kind">
                <Select
                  id="doc-kind"
                  value={docKind}
                  onChange={(e) => setDocKind(e.target.value as typeof docKind)}
                >
                  <option value="lease_agreement">{say('Lease Agreement', 'Umowa najmu')}</option>
                  <option value="cesja_addendum">{say('Cesja Addendum', 'Aneks cesji')}</option>
                  <option value="handover_protocol">{say('Handover Protocol', 'Protokół zdawczo-odbiorczy')}</option>
                  <option value="inventory">{say('Inventory', 'Inwentaryzacja')}</option>
                  <option value="receipt">{say('Receipt', 'Potwierdzenie')}</option>
                  <option value="other">{say('Other', 'Inny')}</option>
                </Select>
              </FormField>
              <FormField label={say('Privacy scope', 'Widoczność')} htmlFor="doc-visibility">
                <Select
                  id="doc-visibility"
                  value={docVisibility}
                  onChange={(e) => setDocVisibility(e.target.value as typeof docVisibility)}
                >
                  <option value="tenancy_parties">{say('Current tenancy parties', 'Strony bieżącej umowy')}</option>
                  <option value="tenant_only">{say('Tenant private only', 'Tylko dla najemcy')}</option>
                  {isSelectedManager && (
                    <option value="landlord_only">{say('Landlord private only', 'Tylko dla właściciela')}</option>
                  )}
                </Select>
              </FormField>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <FormField label={say('Private file · PDF or image, up to 10 MB', 'Prywatny plik · PDF lub obraz do 10 MB')} htmlFor="doc-file">
                <Input id="doc-file" type="file" accept="application/pdf,image/jpeg,image/png,image/webp" onChange={(e) => setDocFile(e.target.files?.[0] || null)} />
              </FormField>
              <FormField label={say('Verification notes or reference', 'Uwagi lub numer referencyjny')} htmlFor="doc-notes">
                <Input
                  id="doc-notes"
                  type="text"
                  value={docNotes}
                  onChange={(e) => setDocNotes(e.target.value)}
                  placeholder={say('Signed PDF reference', 'Numer podpisanej umowy')}
                />
              </FormField>
            </div>

            <Button disabled={busy} type="submit" variant="primary" size="sm">
              {say('Save document', 'Zapisz dokument')}
            </Button>
          </fieldset></form>
        </div></details>

        <div className="space-y-2.5">
          {selectedItem.documents?.length ? (
            selectedItem.documents.map((doc) => (
              <Surface
                key={doc._id}
                as="article"
                padding="sm"
                className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <Badge tone="primary">{label(doc.kind)}</Badge>
                    <Badge tone="neutral">{label(doc.visibility)}</Badge>
                  </div>
                  <p className="font-semibold text-sm text-[var(--color-text)]">{doc.title}</p>
                  {doc.notes && <p className="text-xs text-[var(--color-text-muted)]">{doc.notes}</p>}
                </div>
                {doc.storageId && <Button variant="secondary" size="sm" disabled={busy} onClick={async () => {
                  if (!begin()) return;
                  try {
                    const token = await issuePrivateDocumentDownload({ documentId: doc._id, workspaceRole });
                    const link = document.createElement('a');
                    link.href = `${convexHttpApiOrigin()}/private-document?token=${encodeURIComponent(token)}`;
                    link.rel = 'noreferrer';
                    document.body.appendChild(link); link.click(); link.remove();
                  } catch (err) { notifyErr(err); } finally { finish(); }
                }}>{say('Download file', 'Pobierz plik')}</Button>}
                {doc.storageUrl && /^https:\/\//i.test(doc.storageUrl) && (
                  <a
                    href={doc.storageUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-10 items-center text-xs font-semibold text-[var(--color-primary-text)] hover:underline shrink-0"
                  >
                    {say('External link · may be public', 'Link zewnętrzny · może być publiczny')}
                  </a>
                )}
                {doc.uploadedByUserId === user?.id && <div className="flex flex-wrap items-center gap-2">
                  {confirmDocumentId === String(doc._id) ? <>
                    <span className="text-xs text-[var(--color-text-muted)]">{say('Remove this document?', 'Usunąć ten dokument?')}</span>
                    <Button variant="secondary" size="sm" disabled={busy} onClick={() => setConfirmDocumentId(null)}>{say('Cancel', 'Anuluj')}</Button>
                    <Button variant="danger" size="sm" disabled={busy} onClick={async () => { if (!begin()) return; try { await removePropertyDocument({ documentId: doc._id, workspaceRole }); setConfirmDocumentId(null); notifyOk(say('Document removed.', 'Dokument usunięty.')); } catch (err) { notifyErr(err); } finally { finish(); } }}>{say('Remove', 'Usuń')}</Button>
                  </> : <Button variant="ghost" size="sm" disabled={busy} onClick={() => setConfirmDocumentId(String(doc._id))}>{say('Remove', 'Usuń')}</Button>}
                </div>}
              </Surface>
            ))
          ) : (
            <EmptyState
              compact
              title={say('No documents yet', 'Brak dokumentów widocznych dla Twojej roli')}
              description={say('Add a private file or share a document with your landlord.', 'Dodaj prywatny plik lub udostępnij dokument drugiej stronie najmu.')}
            />
          )}
        </div>
      </Surface>
    </TabPanel>

    <TabPanel
      id="os-sub-panel-ledger"
      labelledBy="os-sub-tab-ledger"
      hidden={activeTab !== 'ledger'}
    >
      <Surface padding="md" className="space-y-5">
        <StatusMessage tone="info" title="Relok8 Pay">
          {say('Rent and deposit records only. Online payments and payouts are not enabled yet.', 'Rejestr czynszu i kaucji. Płatności i wypłaty online nie są jeszcze dostępne.')}
        </StatusMessage>

        {isSelectedManager && (
          <details className="group rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-subtle)] px-4 py-3 [&_summary::-webkit-details-marker]:hidden">
            <summary className="cursor-pointer list-none text-sm font-semibold text-[var(--color-primary-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]">{say('Add a rent record', 'Dodaj pozycję opłat')}</summary>
            <div className="pt-4">
            <form onSubmit={handleScheduleLedger} className="space-y-3"><fieldset disabled={busy} className="contents">
              <h3 className="text-sm font-bold text-[var(--color-text)]">
                {say('Add a rent or deposit record', 'Zapisz zaplanowaną pozycję księgową')}
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <FormField label={say('Obligation type', 'Typ pozycji')} htmlFor="ledger-kind">
                  <Select
                    id="ledger-kind"
                    value={ledgerKind}
                    onChange={(e) => setLedgerKind(e.target.value as typeof ledgerKind)}
                  >
                    <option value="rent">{say('Monthly Rent', 'Czynsz miesięczny')}</option>
                    <option value="deposit">{say('Security Deposit', 'Kaucja')}</option>


                  </Select>
                </FormField>

                <FormField label={say('Amount (PLN)', 'Kwota (PLN)')} htmlFor="ledger-amount" required>
                  <Input
                    id="ledger-amount"
                    type="number"
                    min="0.01"
                    step="0.01"
                    max="100000"
                    required
                    value={ledgerAmount}
                    onChange={(e) => setLedgerAmount(e.target.value)}
                    trailingAddon="PLN"
                  />
                </FormField>

                <FormField label={say('Due date', 'Termin płatności')} htmlFor="ledger-due">
                  <Input
                    id="ledger-due"
                    type="date"
                    value={ledgerDueDate}
                    onChange={(e) => setLedgerDueDate(e.target.value)}
                  />
                </FormField>
              </div>

              <FormField label={say('Ledger memo', 'Opis pozycji księgowej')} htmlFor="ledger-desc">
                <Input
                  id="ledger-desc"
                  type="text"
                  value={ledgerDesc}
                  onChange={(e) => setLedgerDesc(e.target.value)}
                  placeholder={say('e.g. October rent installment', 'np. Czynsz za październik')}
                />
              </FormField>

              <Button disabled={busy} type="submit" variant="primary" size="sm">
                {say('Record Ledger Entry', 'Zapisz w księdze')}
              </Button>
            </fieldset></form>
          </div></details>
        )}

        <Table
          caption={say('Scheduled payment ledger entries', 'Zaplanowane pozycje księgowe')}
          rowKey={(entry: Doc<'paymentLedgerEntries'>) => String(entry._id)}
          rows={selectedItem.ledgerEntries ?? []}
          emptyState={
            <EmptyState
              compact
              title={say('No rent records yet', 'Brak zaplanowanych pozycji księgowych')}
              description={say('Scheduled rent, deposit, or fee obligations appear here.', 'Zaplanowane pozycje czynszowe lub kaucje pojawią się tutaj.')}
            />
          }
          columns={[
            {
              key: 'description',
              header: say('Description', 'Opis'),
              render: (entry: Doc<'paymentLedgerEntries'>) => (
                <div>
                  <div className="font-semibold text-[var(--color-text)]">{entry.description}</div>
                  <div className="text-xs text-[var(--color-text-muted)]">
                    {label(entry.kind)} {entry.dueDate ? `· ${entry.dueDate}` : ''}
                  </div>
                </div>
              ),
            },
            {
              key: 'status',
              header: say('Status', 'Status'),
              render: (entry: Doc<'paymentLedgerEntries'>) => (
                <Badge tone="neutral" dot>
                  {({ scheduled: say('Scheduled', 'Zaplanowano'), awaiting_provider: say('Not collected', 'Nie pobrano'), recorded: say('Recorded', 'Zapisano'), settled: say('Settled', 'Rozliczono'), void: say('Voided', 'Anulowano') } as Record<string, string>)[entry.status] || entry.status}
                </Badge>
              ),
            },
            {
              key: 'amount',
              header: say('Amount', 'Kwota'),
              align: 'right',
              numeric: true,
              render: (entry: Doc<'paymentLedgerEntries'>) => (
                <span className="font-bold">
                  {entry.direction === 'credit' ? '−' : ''}{formatPLN((entry.amountMinor || 0) / 100, locale)}
                </span>
              ),
            },
          ]}
        />
      </Surface>
    </TabPanel>
  </div>;
}
