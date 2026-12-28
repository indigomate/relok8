import React, { useEffect, useMemo, useRef, useState } from 'react';
import { useUser } from '@clerk/react';
import { useConvexAuth, useMutation, useQuery } from 'convex/react';
import {
  Building2,
  FileText,
  Wrench,
  Banknote,
  Plus,
  Lock,
  ArrowUpRight,
  Bell,
} from 'lucide-react';
import { api } from '../../convex/_generated/api';
import { isMissingConvexFunctionError, useOptionalConvexQuery } from '../lib/convex/useOptionalQuery';
import { SupportedLocale, formatPLN } from '../utils/formatters';
import { leaseHasEnded } from '../utils/leaseTiming';
import { navigateTo } from '../utils/router';
import { convexHttpApiOrigin } from '../utils/domains';
import { NativeTenancyInvite } from '../components/NativeTenancyInvite';
import '../styles/workspace-refresh.css';
import { PropertyVerification } from '../components/PropertyVerification';
import { TenancyMobileList } from '../components/TenancyMobileList';
import {
  Badge,
  Button,
  EmptyState,
  FormField,
  Input,
  LoadingState,
  Select,
  StatusMessage,
  Surface,
  TabPanel,
  Tabs,
  Table,
  Textarea,
  WorkspaceLayout,
} from '../components/ui';

type WorkspaceRole = 'landlord' | 'tenant';
type OSTab = 'overview' | 'maintenance' | 'documents' | 'ledger';

export function Relok8OSPage({
  locale = 'en',
  onRequireLogin,
}: {
  locale?: SupportedLocale;
  onRequireLogin: () => void;
}) {
  const pl = locale === 'pl';
  const lang: 'en' | 'pl' = pl ? 'pl' : 'en';
  const say = (en: string, po: string) => (pl ? po : en);
  const { isAuthenticated, isLoading: isAuthLoading } = useConvexAuth();
  const workspaceAccess = useQuery(api.workflow.workspaceAccess, isAuthenticated ? {} : 'skip');
  const { user } = useUser();

  const params = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search);
  const role = params.get('role');
  const workspaceRole: WorkspaceRole = role === 'landlord' ? 'landlord' : 'tenant';
  const roleAllowed = workspaceRole === 'landlord' ? workspaceAccess?.landlord === true : workspaceAccess?.tenant === true;
  const enteredFromPlace = params.get('from') === 'place';
  const tab = params.get('tab');
  const [activeTab, setActiveTab] = useState<OSTab>(tab === 'maintenance' || tab === 'documents' || tab === 'ledger' ? tab : 'overview');
  const [requestedListing, setRequestedListing] = useState(params.get('listing'));
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(params.get('property'));
  const gatewayPath = (pl ? '/pl' : '') + (workspaceRole === 'landlord' ? '/landlord' : '/place');
  const gatewayLabel = workspaceRole === 'landlord' ? say('Properties', 'Lokale') : say('My Place', 'Moje miejsce');
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
  const ledgerRequest = useRef<{ payload: string; key: string } | null>(null);
  const begin = () => { if (busyRef.current) return false; busyRef.current = true; setBusy(true); return true; };
  const finish = () => { busyRef.current = false; setBusy(false); };
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'err'; text: string } | null>(null);

  // Add Property DNA form
  const [showCreateProperty, setShowCreateProperty] = useState(false);
  const [newPropKind, setNewPropKind] = useState<'building' | 'apartment' | 'room' | 'house' | 'rental_unit'>('apartment');
  const [newPropParentId, setNewPropParentId] = useState('');
  const [newPropTitle, setNewPropTitle] = useState('');
  const [newPropCity, setNewPropCity] = useState('Lublin');
  const [newPropDistrict, setNewPropDistrict] = useState('');
  const [newPropAddress, setNewPropAddress] = useState('');
  const [newPropArea, setNewPropArea] = useState('');
  const [newPropFloor, setNewPropFloor] = useState('');

  // Maintenance form
  const [ticketTitle, setTicketTitle] = useState('');
  const [ticketDesc, setTicketDesc] = useState('');
  const [ticketCategory, setTicketCategory] = useState<'plumbing' | 'electrical' | 'heating' | 'appliances' | 'access' | 'general'>('general');
  const [ticketPriority, setTicketPriority] = useState<'low' | 'medium' | 'high' | 'urgent'>('medium');

  // Document form
  const [docTitle, setDocTitle] = useState('');
  const [docKind, setDocKind] = useState<'lease_agreement' | 'cesja_addendum' | 'handover_protocol' | 'inventory' | 'receipt' | 'other'>('handover_protocol');
  const [docVisibility, setDocVisibility] = useState<'landlord_only' | 'tenant_only' | 'tenancy_parties'>('tenancy_parties');
  const [docNotes, setDocNotes] = useState('');
  const [docFile, setDocFile] = useState<File | null>(null);
  const [confirmDocumentId, setConfirmDocumentId] = useState<string | null>(null);

  // Ledger schedule form
  const [ledgerKind, setLedgerKind] = useState<'rent' | 'deposit' | 'reservation_fee' | 'landlord_subscription'>('rent');
  const [ledgerAmount, setLedgerAmount] = useState('');
  const [ledgerDueDate, setLedgerDueDate] = useState('');
  const [ledgerDesc, setLedgerDesc] = useState('');

  const propertiesV2 = (api as any).propertiesV2;
  const overviewQuery = useOptionalConvexQuery<any[]>(
    propertiesV2?.getWorkspaceOverview,
    isAuthenticated && roleAllowed && propertiesV2?.getWorkspaceOverview ? { role: workspaceRole } : 'skip',
  );
  const overview = overviewQuery.data;
  const notificationsQuery = useOptionalConvexQuery<any[]>(
    api.domain?.read,
    isAuthenticated && roleAllowed && api.domain?.read ? { operation: 'notifications', input: { workspaceRole } } : 'skip',
  );
  const unreadNotifications = (notificationsQuery.data || []).filter((item) => !item.readAt).length;

  const createProperty = useMutation(propertiesV2.createProperty);
  const createMaintenanceRequest = useMutation(propertiesV2.createMaintenanceRequest);
  const updateMaintenanceStatus = useMutation(propertiesV2.updateMaintenanceStatus);
  const addPropertyDocument = useMutation(propertiesV2.addPropertyDocument);
  const generatePrivateDocumentUploadUrl = useMutation(propertiesV2.generatePrivateDocumentUploadUrl);
  const claimPrivateDocumentUpload = useMutation(propertiesV2.claimPrivateDocumentUpload);
  const issuePrivateDocumentDownload = useMutation(propertiesV2.issuePrivateDocumentDownload);
  const removePropertyDocument = useMutation(propertiesV2.removePropertyDocument);
  const recordRentScheduleEntry = useMutation(propertiesV2.recordRentScheduleEntry);

  const items = useMemo(() => (Array.isArray(overview) ? overview : []), [overview]);
  const selectedItem = useMemo(() => {
    if (!items.length) return null;
    if (selectedPropertyId) return items.find(item => String(item.property._id) === selectedPropertyId) ?? null;
    if (requestedListing) return items.find(item => item.property.legacyLeaseId === requestedListing) ?? null;
    return items[0];
  }, [items, selectedPropertyId, requestedListing]);

  const goToGateway = () => navigateTo(gatewayPath, workspaceRole === 'landlord' && (selectedItem?.property.legacyLeaseId || requestedListing) ? { listing: selectedItem?.property.legacyLeaseId || requestedListing } : {});

  const buildings = useMemo(
    () =>
      items.filter(
        (item) =>
          ['building', 'house'].includes(item.property.kind) &&
          ['landlord', 'manager', 'representative'].includes(item.relationship.relationshipType),
      ),
    [items],
  );

  const stats = useMemo(() => {
    let tenancies = 0;
    let openMaintenance = 0;
    let documents = 0;
    let scheduledTotalMinor = 0;
    for (const item of items) {
      tenancies += (item.tenancies ?? []).filter((t: any) => t.status === 'current').length;
      openMaintenance += (item.maintenance ?? []).filter((m: any) => !['resolved', 'closed'].includes(m.status)).length;
      documents += item.documents?.length ?? 0;
      scheduledTotalMinor += (item.ledgerEntries ?? []).filter((e: any) => ['scheduled', 'awaiting_provider'].includes(e.status) && e.currency === 'PLN').reduce((sum: number, e: any) => sum + (e.direction === 'credit' ? -1 : 1) * (e.amountMinor || 0), 0);
    }
    return { properties: items.length, tenancies, openMaintenance, documents, scheduledTotalMinor };
  }, [items]);

  const isSelectedManager = selectedItem
    ? workspaceRole === 'landlord' && selectedItem.relationship.permissions.includes('manage_handover')
    : false;


  useEffect(() => {
    setTicketTitle(''); setTicketDesc(''); setTicketCategory('general'); setTicketPriority('medium');
    setDocTitle(''); setDocNotes(''); setDocFile(null); setDocVisibility('tenancy_parties'); setConfirmDocumentId(null);
    setLedgerAmount(''); setLedgerDesc(''); setLedgerDueDate(''); setFeedback(null); ledgerRequest.current = null;
  }, [selectedItem?.property._id]);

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

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!begin()) return;
    setFeedback(null);
    try {
      const createdId = await createProperty({
        kind: newPropKind,
        ...(newPropParentId ? { parentPropertyId: newPropParentId as any } : {}),
        title: newPropTitle,
        city: newPropCity,
        ...(newPropDistrict.trim() ? { district: newPropDistrict } : {}),
        addressLine1: newPropAddress,
        ...(newPropArea ? { areaM2: Number(newPropArea) } : {}),
        ...(newPropFloor ? { floor: Number(newPropFloor) } : {}),
      });
      setSelectedPropertyId(String(createdId));
      setNewPropTitle('');
      setNewPropAddress('');
      setNewPropDistrict('');
      setNewPropArea('');
      setNewPropFloor('');
      setNewPropParentId('');
      setShowCreateProperty(false);
      notifyOk(say('Property DNA record created.', 'Rekord Property DNA został utworzony.'));
    } catch (err) {
      notifyErr(err);
    } finally { finish(); }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    if (!begin()) return;
    setFeedback(null);
    try {
      const currentTenancy = selectedItem.tenancies?.find((t: any) => t.status === 'current');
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
      notifyOk(say('Maintenance request recorded.', 'Zgłoszenie serwisowe zostało zapisane.'));
    } catch (err) {
      notifyErr(err);
    } finally { finish(); }
  };

  const handleAddDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    if (!begin()) return;
    setFeedback(null);
    try {
      const currentTenancy = selectedItem.tenancies?.find((t: any) => t.status === 'current');
      let storageId: string | undefined;
      if (docFile) {
        if (!['application/pdf', 'image/jpeg', 'image/png', 'image/webp'].includes(docFile.type) || docFile.size > 10_000_000) throw new Error(say('Use a PDF or image under 10 MB.', 'Użyj pliku PDF lub obrazu poniżej 10 MB.'));
        const uploadUrl = await generatePrivateDocumentUploadUrl({ propertyId: selectedItem.property._id, workspaceRole });
        const response = await fetch(uploadUrl, { method: 'POST', headers: { 'Content-Type': docFile.type }, body: docFile });
        if (!response.ok) throw new Error(say('File upload failed. Try again.', 'Przesyłanie pliku nie powiodło się. Spróbuj ponownie.'));
        storageId = (await response.json()).storageId;
        await claimPrivateDocumentUpload({ propertyId: selectedItem.property._id, workspaceRole, storageId: storageId as any });
      }
      await addPropertyDocument({
        propertyId: selectedItem.property._id,
        workspaceRole,
        ...(currentTenancy ? { tenancyId: currentTenancy._id } : {}),
        kind: docKind,
        title: docTitle,
        visibility: docVisibility,
        ...(docNotes.trim() ? { notes: docNotes } : {}),
        ...(storageId ? { storageId: storageId as any, fileName: docFile?.name } : {}),
      });
      setDocTitle('');
      setDocNotes('');
      setDocFile(null);
      notifyOk(say('Privacy-scoped document added.', 'Dokument z zakresem prywatności dodany.'));
    } catch (err) {
      notifyErr(err);
    } finally { finish(); }
  };

  const handleScheduleLedger = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    if (!begin()) return;
    setFeedback(null);
    try {
      const currentTenancy = selectedItem.tenancies?.find((t: any) => t.status === 'current');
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
      notifyOk(say('Entry saved. No payment has been collected.', 'Zapisano pozycję. Płatność nie została pobrana.'));
    } catch (err) {
      notifyErr(err);
    } finally { finish(); }
  };

  const workspaceTabs = selectedItem
    ? ([
        { id: 'overview' as const, icon: <Building2 className="h-4 w-4" />, label: workspaceRole === 'landlord' ? say('Property overview', 'Przegląd lokalu') : say('My tenancy', 'Mój najem') },
        {
          id: 'maintenance' as const,
          icon: <Wrench className="h-4 w-4" />,
          label: say('Maintenance', 'Serwis'),
          badge: selectedItem.maintenance?.length ?? 0,
        },
        {
          id: 'documents' as const,
          icon: <FileText className="h-4 w-4" />,
          label: say('Documents', 'Dokumenty'),
          badge: selectedItem.documents?.length ?? 0,
        },
        { id: 'ledger' as const, icon: <Banknote className="h-4 w-4" />, label: say('Rent records', 'Rejestr opłat') },
      ] as const)
    : [];

  return (
    <WorkspaceLayout
      className={`r8-os r8-os--${workspaceRole}`}
      domain="io"
      locale={lang}
      workspaceOnly
      showEnvironmentSwitcher={false}
      onBack={goToGateway}
      backLabel={gatewayLabel}
      sectionLabel={workspaceRole === 'landlord' ? say('Landlord workspace', 'Przestrzeń właściciela') : say('Tenant workspace', 'Przestrzeń najemcy')}
      title={workspaceRole === 'landlord' ? say('Manage your properties', 'Zarządzaj lokalami') : say('Manage your home', 'Zarządzaj mieszkaniem')}
      description={say(
        workspaceRole === 'landlord'
          ? 'Properties, tenancies and requests.'
          : 'Your tenancy, documents and requests.',
        workspaceRole === 'landlord'
          ? 'Zarządzaj lokalami, najemcami, zgłoszeniami i dokumentami w jednym miejscu.'
          : 'Zarządzaj najmem, zgłoszeniami i dokumentami w jednej prywatnej przestrzeni.',
      )}
      headerActions={
        <>
          {isAuthenticated && roleAllowed && (
            <Button
              variant="secondary"
              size="md"
              leadingIcon={<Bell className="h-4 w-4" />}
              onClick={() => navigateTo((pl ? '/pl' : '') + '/notifications', { workspace: workspaceRole })}
            >
              {say('Notifications', 'Powiadomienia')}{unreadNotifications > 0 ? ` · ${unreadNotifications}` : ''}
            </Button>
          )}
          {isAuthenticated && roleAllowed && enteredFromPlace && workspaceRole === 'landlord' ? (
            <Button
              variant="primary"
              size="md"
              leadingIcon={<Plus className="h-4 w-4" />}
              aria-expanded={showCreateProperty}
              onClick={() => setShowCreateProperty((prev) => !prev)}
            >
              {say('Add property', 'Dodaj lokal')}
            </Button>
          ) : null}
        </>
      }
      headerFooter={
        <>
          {feedback && (
            <StatusMessage tone={feedback.kind === 'ok' ? 'success' : 'error'}>
              {feedback.text}
            </StatusMessage>
          )}

          {showCreateProperty && isAuthenticated && roleAllowed && workspaceRole === 'landlord' && (
            <Surface as="section" tone="primary" padding="md" className="space-y-4">
              <form onSubmit={handleCreateProperty} className="space-y-4"><fieldset disabled={busy} className="contents">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-base font-bold text-[var(--color-text)]">
                    {say('Register Property or Rentable Unit', 'Zarejestruj nieruchomość lub lokal')}
                  </h2>
                  <Button variant="ghost" size="sm" onClick={() => setShowCreateProperty(false)}>
                    {say('Cancel', 'Anuluj')}
                  </Button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
                  <FormField label={say('Entity kind', 'Typ jednostki')} htmlFor="dna-kind">
                    <Select
                      id="dna-kind"
                      value={newPropKind}
                      onChange={(e) => setNewPropKind(e.target.value as any)}
                    >
                      <option value="apartment">{say('Apartment', 'Mieszkanie')}</option>
                      <option value="room">{say('Private Room / Unit', 'Pokój / jednostka')}</option>
                      <option value="building">{say('Multi-unit Building', 'Budynek wielolokalowy')}</option>
                      <option value="house">{say('House', 'Dom')}</option>
                      <option value="rental_unit">{say('Rental Unit', 'Lokal najmu')}</option>
                    </Select>
                  </FormField>

                  <FormField label={say('Parent Building (optional)', 'Budynek nadrzędny (opcjonalnie)')} htmlFor="dna-parent">
                    <Select
                      id="dna-parent"
                      value={newPropParentId}
                      onChange={(e) => setNewPropParentId(e.target.value)}
                    >
                      <option value="">{say('Standalone record', 'Rekord samodzielny')}</option>
                      {buildings.map((b) => (
                        <option key={b.property._id} value={b.property._id}>
                          {b.property.title || b.property.addressLine1} ({b.property.city})
                        </option>
                      ))}
                    </Select>
                  </FormField>

                  <FormField label={say('City', 'Miasto')} htmlFor="dna-city" required>
                    <Input
                      id="dna-city"
                      type="text"
                      required
                      value={newPropCity}
                      onChange={(e) => setNewPropCity(e.target.value)}
                      placeholder="Lublin"
                    />
                  </FormField>

                  <FormField label={say('Internal title / unit label', 'Nazwa lokalu / jednostki')} htmlFor="dna-title" required>
                    <Input
                      id="dna-title"
                      type="text"
                      required
                      value={newPropTitle}
                      onChange={(e) => setNewPropTitle(e.target.value)}
                      placeholder="Unit 4B · Krakowskie Przedmieście"
                    />
                  </FormField>

                  <FormField label={say('Street address', 'Ulica i numer')} htmlFor="dna-address" required>
                    <Input
                      id="dna-address"
                      type="text"
                      required
                      value={newPropAddress}
                      onChange={(e) => setNewPropAddress(e.target.value)}
                      placeholder="Krakowskie Przedmieście 42/4"
                    />
                  </FormField>

                  <div className="grid grid-cols-2 gap-2.5">
                    <FormField label={say('District', 'Dzielnica')} htmlFor="dna-district">
                      <Input
                        id="dna-district"
                        type="text"
                        value={newPropDistrict}
                        onChange={(e) => setNewPropDistrict(e.target.value)}
                        placeholder={say('Śródmieście', 'Śródmieście')}
                      />
                    </FormField>
                    <FormField label={say('Area (m²)', 'Powierzchnia (m²)')} htmlFor="dna-area">
                      <Input
                        id="dna-area"
                        type="number"
                        min="1"
                        value={newPropArea}
                        onChange={(e) => setNewPropArea(e.target.value)}
                        placeholder="m²"
                      />
                    </FormField>
                  </div>
                </div>

                <div className="flex justify-end">
                  <Button disabled={busy} type="submit" variant="primary" size="md">
                    {say('Create Property DNA', 'Utwórz Property DNA')}
                  </Button>
                </div>
              </fieldset></form>
            </Surface>
          )}
        </>
      }
    >
      {isAuthenticated && !enteredFromPlace ? (
        <Surface padding="lg">
          <EmptyState
            icon={<Lock className="h-8 w-8 text-[var(--color-primary)]" />}
            title={workspaceRole === 'landlord' ? say('Open your properties first', 'Najpierw otwórz swoje lokale') : say('Open My Place first', 'Najpierw otwórz Moje miejsce')}
            description={say(
              'Your workspace is private and is opened from the home connected to your account.',
              'Ta przestrzeń jest prywatna i otwiera się z mieszkania połączonego z Twoim kontem.',
            )}
            action={
              <Button variant="primary" size="md" onClick={goToGateway}>
                {gatewayLabel}
              </Button>
            }
          />
        </Surface>
      ) : !isAuthLoading && !isAuthenticated ? (
        <Surface padding="lg">
          <EmptyState
            icon={<Lock className="h-8 w-8 text-[var(--color-primary)]" />}
            title={say('Sign in to access Relok8 OS', 'Zaloguj się, aby otworzyć Relok8 OS')}
            description={say(
              'Sign in to manage the home or properties connected to your account.',
              'Zaloguj się, aby zarządzać lokalami połączonymi z Twoim kontem.',
            )}
            action={
              <Button variant="primary" size="md" onClick={onRequireLogin}>
                {say('Sign in to Relok8 OS', 'Zaloguj się do Relok8 OS')}
              </Button>
            }
          />
        </Surface>
      ) : isAuthenticated && workspaceAccess === undefined ? (
        <Surface padding="lg"><LoadingState label={say('Checking workspace access…', 'Sprawdzanie dostępu…')} /></Surface>
      ) : isAuthenticated && !roleAllowed ? (
        <Surface padding="lg">
          <EmptyState
            icon={<Lock className="h-8 w-8 text-[var(--color-primary)]" />}
            title={workspaceRole === 'landlord' ? say('Open your landlord workspace first', 'Najpierw otwórz przestrzeń właściciela') : say('Your home is not connected yet', 'Twoje mieszkanie nie jest jeszcze połączone')}
            description={workspaceRole === 'landlord'
              ? say('Set up a landlord workspace or accept a verified invitation before managing properties.', 'Skonfiguruj przestrzeń właściciela lub przyjmij zweryfikowane zaproszenie.')
              : say('My Place shows the home connected to your tenancy.', 'Moje miejsce pokazuje lokal połączony z Twoim najmem.')}
            action={<Button onClick={goToGateway}>{gatewayLabel}</Button>}
          />
        </Surface>
      ) : overviewQuery.isMissingFunction ? (
        <div className="space-y-5">
          <StatusMessage tone="warning">{say('Property records are temporarily unavailable.', 'Dane lokalu są chwilowo niedostępne.')}</StatusMessage>
          <Button onClick={goToGateway}>{say('My Place', 'Moje miejsce')}</Button>
        </div>
      ) : overviewQuery.error ? (
        <StatusMessage tone="error">{overviewQuery.error.message}</StatusMessage>
      ) : overview === undefined ? (
        <Surface padding="lg">
          <LoadingState label={say('Loading Relok8 Operating System…', 'Ładowanie systemu operacyjnego Relok8…')} />
        </Surface>
      ) : (
        <>
          <div className="r8-os__metrics" aria-label={say('Workspace summary', 'Podsumowanie przestrzeni')}>
            <div><Building2 aria-hidden="true" /><strong className="tnum">{workspaceRole === 'landlord' ? stats.properties : items.length}</strong><span>{workspaceRole === 'landlord' ? say('Properties', 'Lokale') : say('My home', 'Mój dom')}</span></div>
            <div><FileText aria-hidden="true" /><strong className="tnum">{stats.tenancies}</strong><span>{workspaceRole === 'landlord' ? say('Current tenancies', 'Aktualne najmy') : say('Current tenancy', 'Aktualny najem')}</span></div>
            <div><Wrench aria-hidden="true" /><strong className="tnum">{stats.openMaintenance}</strong><span>{say('Open repairs', 'Otwarte zgłoszenia')}</span></div>
          </div>

          {(requestedListing || selectedPropertyId) && !selectedItem && <StatusMessage tone="warning">{say('This property is not available for your account.', 'Ten lokal jest niedostępny dla tego konta.')}</StatusMessage>}
          {items.length === 0 && workspaceRole === 'tenant' ? (
            <Button onClick={goToGateway}>{gatewayLabel}</Button>
          ) : items.length === 0 ? (
            <Surface padding="lg">
              <EmptyState
                icon={<Building2 className="h-8 w-8 text-[var(--color-primary)]" />}
                title={say('No connected Property DNA records yet', 'Brak połączonych rekordów Property DNA')}
                description={say(
                  'Add a property you own or manage, or accept the invitation sent by your tenant.',
                  'Dodaj lokal, którego jesteś właścicielem lub zarządcą, albo przyjmij zaproszenie od najemcy.',
                )}
                action={
                  <>
                    <Button variant="primary" size="md" onClick={() => setShowCreateProperty(true)}>
                      {say('Register Property DNA', 'Zarejestruj Property DNA')}
                    </Button>

                  </>
                }
              />
            </Surface>
          ) : (
            <div className={workspaceRole === 'landlord' ? 'grid grid-cols-1 lg:grid-cols-[250px_minmax(0,1fr)] gap-5 items-start' : 'space-y-5'}>
              {/* Left Sidebar: Portfolio */}
              {workspaceRole === 'landlord' && <aside className="space-y-2.5" aria-label={say('Property portfolio', 'Portfel nieruchomości')}>
                <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)] px-1">
                  {say('Properties', 'Lokale')}
                </h2>
                {items.map((item) => {
                  const prop = item.property;
                  const active = Boolean(selectedItem && String(selectedItem.property._id) === String(prop._id));
                  return (
                    <button
                      key={prop._id}
                      type="button"
                      aria-pressed={active}
                      disabled={busy} onClick={() => setSelectedPropertyId(String(prop._id))}
                      className={`w-full text-left rounded-lg border px-3 py-3 transition-colors space-y-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                        active
                          ? 'border-[var(--color-primary)] bg-[var(--color-secondary)]'
                          : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-border-strong)]'
                      }`}
                    >
                      <p className="font-bold text-sm text-[var(--color-text)] truncate">{prop.title || prop.addressLine1}</p>
                      <p className="text-xs text-[var(--color-text-muted)] truncate">{prop.addressLine1} · {prop.city}</p>
                      <div className="text-xs text-[var(--color-text-muted)]">
                        {prop.verificationStatus === 'verified' ? say('Ownership reviewed', 'Własność sprawdzona') : prop.verificationStatus === 'pending' ? say('Review pending', 'Oczekuje na sprawdzenie') : say('Ownership unverified', 'Własność niezweryfikowana')}
                      </div>
                    </button>
                  );
                })}
              </aside>}

              {/* Right Detail Workspace */}
              {selectedItem && (
                <div className={workspaceRole === 'landlord' ? 'space-y-4 min-w-0' : 'space-y-5 min-w-0'}>
                  <Surface padding="md" className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <p className="text-xs font-medium text-[var(--color-text-muted)]">{selectedItem.property.verificationStatus === 'verified' ? say('Ownership reviewed', 'Własność sprawdzona') : selectedItem.property.verificationStatus === 'pending' ? say('Review pending', 'Oczekuje na sprawdzenie') : say('Ownership unverified', 'Własność niezweryfikowana')}</p>
                        <h2 className="text-xl font-bold text-[var(--color-text)] break-words">
                          {selectedItem.property.title || selectedItem.property.addressLine1}
                        </h2>
                        <p className="text-sm text-[var(--color-text-muted)]">
                          {selectedItem.property.addressLine1}, {selectedItem.property.city}
                          {selectedItem.property.areaM2 ? ` · ${selectedItem.property.areaM2} m²` : ''}
                        </p>
                      </div>

                      {selectedItem.listings?.[0]?.legacyLeaseId && selectedItem.listings[0].status === 'published' && (
                        <Button
                          variant="secondary"
                          size="sm"
                          trailingIcon={<ArrowUpRight className="h-4 w-4" />}
                          onClick={() => navigateTo(`${pl ? '/pl' : ''}/listing/${selectedItem.listings[0].legacyLeaseId}`)}
                        >
                          {say('Public listing', 'Ogłoszenie publiczne')}
                        </Button>
                      )}
                    </div>

                    <div className="border-t border-[var(--color-border)] pt-3">
                      <Tabs
                        ariaLabel={say('Property workspace sections', 'Sekcje lokalu')}
                        items={workspaceTabs}
                        value={activeTab}
                        onChange={setActiveTab}
                        idPrefix="os-sub"
                      />
                    </div>
                  </Surface>

                  <TabPanel
                    id="os-sub-panel-overview"
                    labelledBy="os-sub-tab-overview"
                    hidden={activeTab !== 'overview'}
                    className="space-y-4"
                  >
                    <Surface padding="md" className="space-y-3">
                      {workspaceRole === 'landlord' && selectedItem.relationship.permissions.includes('manage_relationships') && !selectedItem.property.legacyLeaseId && !selectedItem.tenancies?.some((t: any) => t.status === 'current' && !leaseHasEnded(t.endDate)) && <NativeTenancyInvite propertyId={selectedItem.property._id} locale={locale} />}
                      {workspaceRole === 'landlord' && selectedItem.relationship.permissions.includes('manage_relationships') && <PropertyVerification propertyId={selectedItem.property._id} status={selectedItem.property.verificationStatus} documents={selectedItem.documents || []} locale={locale} />}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-[var(--color-text)]">
                          {workspaceRole === 'landlord'
                            ? say('Tenancy history', 'Historia najmu')
                            : say('Your tenancy', 'Twój najem')}
                        </h3>

                      </div>

                      <TenancyMobileList tenancies={selectedItem.tenancies ?? []} role={workspaceRole} locale={locale} />
                      <div className={(selectedItem.tenancies?.length ?? 0) > 0 ? 'hidden sm:block' : ''}><Table
                        caption={say('Tenancy history', 'Historia najmu')}
                        rowKey={(t: any) => String(t._id)}
                        rows={selectedItem.tenancies ?? []}
                        emptyState={
                          <EmptyState
                            compact
                            title={say('No active tenancies attached', 'Brak przypisanych umów najmu')}
                            description={say(
                              'No active tenancies attached to this property record yet.',
                              'Brak przypisanych umów najmu do tego lokalu.',
                            )}
                          />
                        }
                        columns={[
                          { key: 'tenant', header: say('Tenant', 'Najemca'), render: (tenancy: any) => workspaceRole === 'tenant' ? say('You', 'Ty') : tenancy.tenantNames?.join(', ') || say('Name not provided', 'Nie podano imienia') },
                          {
                            key: 'status',
                            header: say('Status', 'Status'),
                            render: (tenancy: any) => (
                              <Badge tone={tenancy.status === 'current' ? 'success' : 'neutral'} dot className="capitalize">
                                {String(tenancy.status).replace('_', ' ')}
                              </Badge>
                            ),
                          },
                          {
                            key: 'term',
                            header: say('Term', 'Okres'),
                            numeric: true,
                            render: (tenancy: any) => (
                              <span className="text-xs text-[var(--color-text-muted)]">
                                {tenancy.startDateIsTakeoverEstimate ? say('Proposed takeover: ', 'Proponowana cesja: ') : say('Move-in: ', 'Wprowadzenie: ')}{tenancy.startDate}<br />{say('Lease ends: ', 'Koniec umowy: ')}{tenancy.endDate || say('Not provided', 'Nie podano')}
                              </span>
                            ),
                          },
                          {
                            key: 'rent',
                            header: say('Rent / Deposit', 'Czynsz / Kaucja'),
                            align: 'right',
                            numeric: true,
                            render: (tenancy: any) => (
                              <span className="font-semibold">
                                {formatPLN((tenancy.rentMinor || 0) / 100, locale)}/mo · {say('Deposit', 'Kaucja')}{' '}
                                {formatPLN((tenancy.depositMinor || 0) / 100, locale)}
                              </span>
                            ),
                          },
                        ]}
                      /></div>
                    </Surface>

                  </TabPanel>

                  <TabPanel
                    id="os-sub-panel-maintenance"
                    labelledBy="os-sub-tab-maintenance"
                    hidden={activeTab !== 'maintenance'}
                  >
                    <Surface padding="md" className="space-y-5">
                      <details className="group rounded-lg border border-[var(--color-border)] bg-[var(--color-bg-subtle)] px-4 py-3 [&_summary::-webkit-details-marker]:hidden">
                          <summary className="cursor-pointer list-none text-sm font-semibold text-[var(--color-primary-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]">{say('New maintenance request', 'Nowe zgłoszenie')}</summary>
                          <div className="pt-4">
                        <form onSubmit={handleCreateTicket} className="space-y-3"><fieldset disabled={busy} className="contents">
                          <h3 className="text-sm font-bold text-[var(--color-text)]">
                            {say('Report Maintenance Issue', 'Zgłoś usterkę techniczną')}
                          </h3>
                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                            <FormField label={say('Issue summary', 'Krótki opis usterki')} htmlFor="ticket-title" required>
                              <Input
                                id="ticket-title"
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
                                onChange={(e) => setTicketCategory(e.target.value as any)}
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
                                onChange={(e) => setTicketPriority(e.target.value as any)}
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
                              id="ticket-desc"
                              required
                              rows={2}
                              value={ticketDesc}
                              onChange={(e) => setTicketDesc(e.target.value)}
                              placeholder={say('Describe location, access hours, and urgency…', 'Opisz miejsce, dostępność i pilność…')}
                            />
                          </FormField>

                          <Button disabled={busy} type="submit" variant="primary" size="sm">
                            {say('Submit Ticket', 'Wyślij zgłoszenie')}
                          </Button>
                        </fieldset></form>
                      </div></details>

                      <div className="space-y-3">
                        {selectedItem.maintenance?.length ? (
                          selectedItem.maintenance.map((ticket: any) => (
                            <Surface
                              key={ticket._id}
                              as="article"
                              padding="sm"
                              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3"
                            >
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <Badge tone="primary" className="uppercase tracking-wide">
                                    {ticket.category}
                                  </Badge>
                                  <Badge
                                    tone={ticket.priority === 'urgent' || ticket.priority === 'high' ? 'warning' : 'neutral'}
                                    className="capitalize"
                                  >
                                    {ticket.priority}
                                  </Badge>
                                  <Badge tone={ticket.status === 'resolved' || ticket.status === 'closed' ? 'success' : 'neutral'} dot>
                                    {ticket.status}
                                  </Badge>
                                </div>
                                <p className="font-semibold text-sm text-[var(--color-text)]">{ticket.title}</p>
                                <p className="text-xs sm:text-sm text-[var(--color-text-muted)]">{ticket.description}</p>
                              </div>
                              {isSelectedManager && (
                                <Select
                                  controlSize="sm"
                                  aria-label={`Status for ${ticket.title}`}
                                  value={ticket.status}
                                  disabled={busy}
                                  onChange={async (e) => {
                                    if (!begin()) return;
                                    try { await updateMaintenanceStatus({ requestId: ticket._id, status: e.target.value as any }); notifyOk(say('Ticket updated.', 'Zgłoszenie zaktualizowane.')); }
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
                            title={say('No maintenance tickets recorded', 'Brak zgłoszeń serwisowych')}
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
                          <summary className="cursor-pointer list-none text-sm font-semibold text-[var(--color-primary-text)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]">{say('Add a document', 'Dodaj dokument')}</summary>
                          <div className="pt-4">
                        <form onSubmit={handleAddDocument} className="space-y-3"><fieldset disabled={busy} className="contents">
                          <h3 className="text-sm font-bold text-[var(--color-text)]">
                            {say('Add Scoped Document Record', 'Dodaj dokument z zakresem widoczności')}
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
                                onChange={(e) => setDocKind(e.target.value as any)}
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
                                onChange={(e) => setDocVisibility(e.target.value as any)}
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
                            {say('Save Document Record', 'Zapisz dokument')}
                          </Button>
                        </fieldset></form>
                      </div></details>

                      <div className="space-y-2.5">
                        {selectedItem.documents?.length ? (
                          selectedItem.documents.map((doc: any) => (
                            <Surface
                              key={doc._id}
                              as="article"
                              padding="sm"
                              className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2"
                            >
                              <div className="space-y-1 min-w-0">
                                <div className="flex flex-wrap items-center gap-2 text-xs">
                                  <Badge tone="primary">{String(doc.kind).replace('_', ' ')}</Badge>
                                  <Badge tone="neutral">{doc.visibility}</Badge>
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
                              {doc.storageUrl && (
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
                            title={say('No visible documents for your role', 'Brak dokumentów widocznych dla Twojej roli')}
                            description={say('Documents are scoped per participant role on this property.', 'Dokumenty są przypisywane zgodnie z zakresem prywatności.')}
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
                                  onChange={(e) => setLedgerKind(e.target.value as any)}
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
                        rowKey={(entry: any) => String(entry._id)}
                        rows={selectedItem.ledgerEntries ?? []}
                        emptyState={
                          <EmptyState
                            compact
                            title={say('No ledger entries scheduled yet', 'Brak zaplanowanych pozycji księgowych')}
                            description={say('Scheduled rent, deposit, or fee obligations appear here.', 'Zaplanowane pozycje czynszowe lub kaucje pojawią się tutaj.')}
                          />
                        }
                        columns={[
                          {
                            key: 'description',
                            header: say('Description', 'Opis'),
                            render: (entry: any) => (
                              <div>
                                <div className="font-semibold text-[var(--color-text)]">{entry.description}</div>
                                <div className="text-xs text-[var(--color-text-muted)]">
                                  {entry.kind} {entry.dueDate ? `· ${entry.dueDate}` : ''}
                                </div>
                              </div>
                            ),
                          },
                          {
                            key: 'status',
                            header: say('Status', 'Status'),
                            render: (entry: any) => (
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
                            render: (entry: any) => (
                              <span className="font-bold">
                                {formatPLN((entry.amountMinor || 0) / 100, locale)}
                              </span>
                            ),
                          },
                        ]}
                      />
                    </Surface>
                  </TabPanel>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </WorkspaceLayout>
  );
}
