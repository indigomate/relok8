import React, { useMemo, useState } from 'react';
import { useConvexAuth, useMutation } from 'convex/react';
import {
  Building2,
  FileText,
  Wrench,
  Banknote,
  ShieldCheck,
  Plus,
  CheckCircle2,
  Clock,
  Lock,
  ArrowUpRight,
} from 'lucide-react';
import { api } from '../../convex/_generated/api';
import { isMissingConvexFunctionError, useOptionalConvexQuery } from '../lib/convex/useOptionalQuery';
import { RELOK8_LAUNCH_PRICING } from '../config/pricing';
import { TakeoverProgress } from '../components/TakeoverProgress';
import { RentalLifecycleRail } from '../components/RentalLifecycleRail';
import { PlaceErrorBoundary } from '../components/PlaceErrorBoundary';
import { SupportedLocale, formatPLN } from '../utils/formatters';
import { navigateTo } from '../utils/router';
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

type WorkspaceRoleFilter = 'all' | 'landlord' | 'tenant';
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

  const [roleFilter, setRoleFilter] = useState<WorkspaceRoleFilter>('all');
  const [activeTab, setActiveTab] = useState<OSTab>('overview');
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(null);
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
  const [docUrl, setDocUrl] = useState('');

  // Ledger schedule form
  const [ledgerKind, setLedgerKind] = useState<'rent' | 'deposit' | 'reservation_fee' | 'landlord_subscription'>('rent');
  const [ledgerAmount, setLedgerAmount] = useState('2400');
  const [ledgerDueDate, setLedgerDueDate] = useState('');
  const [ledgerDesc, setLedgerDesc] = useState('');

  const propertiesV2 = (api as any).propertiesV2;
  const overviewQuery = useOptionalConvexQuery<any[]>(
    propertiesV2?.getWorkspaceOverview,
    isAuthenticated && propertiesV2?.getWorkspaceOverview ? { role: roleFilter } : 'skip',
  );
  const overview = overviewQuery.data;
  const myListingsQuery = useOptionalConvexQuery<any[]>(
    api.leases?.mine,
    isAuthenticated && api.leases?.mine ? {} : 'skip',
  );
  const myListings = Array.isArray(myListingsQuery.data) ? myListingsQuery.data : [];

  const launchPricingQuery = useOptionalConvexQuery<{
    tenantReservationConfirmationPLN: number;
    landlordActiveTenancyMonthlyPLN: number;
  }>(api.payments?.getLaunchPricing, api.payments?.getLaunchPricing ? {} : 'skip');
  const launchPricing = launchPricingQuery.data || RELOK8_LAUNCH_PRICING;

  const landlordReadinessQuery = useOptionalConvexQuery<{ status?: string }>(
    api.payments?.getLandlordPaymentReadiness,
    isAuthenticated && api.payments?.getLandlordPaymentReadiness ? {} : 'skip',
  );
  const landlordReadiness = landlordReadinessQuery.data;

  const createProperty = useMutation(propertiesV2.createProperty);
  const createMaintenanceRequest = useMutation(propertiesV2.createMaintenanceRequest);
  const updateMaintenanceStatus = useMutation(propertiesV2.updateMaintenanceStatus);
  const addPropertyDocument = useMutation(propertiesV2.addPropertyDocument);
  const recordRentScheduleEntry = useMutation(propertiesV2.recordRentScheduleEntry);

  const items = useMemo(() => (Array.isArray(overview) ? overview : []), [overview]);
  const selectedItem = useMemo(() => {
    if (!items.length) return null;
    return items.find((item) => String(item.property._id) === selectedPropertyId) ?? items[0];
  }, [items, selectedPropertyId]);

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
      tenancies += item.tenancies?.length ?? 0;
      openMaintenance += (item.maintenance ?? []).filter((m: any) => !['resolved', 'closed'].includes(m.status)).length;
      documents += item.documents?.length ?? 0;
      scheduledTotalMinor += (item.ledgerEntries ?? []).reduce((sum: number, e: any) => sum + (e.amountMinor || 0), 0);
    }
    return { properties: items.length, tenancies, openMaintenance, documents, scheduledTotalMinor };
  }, [items]);

  const isSelectedManager = selectedItem
    ? ['landlord', 'manager', 'representative'].includes(selectedItem.relationship.relationshipType)
    : false;

  const notifyOk = (text: string) => setFeedback({ kind: 'ok', text });
  const notifyErr = (err: unknown) => {
    if (isMissingConvexFunctionError(err)) {
      setFeedback({
        kind: 'err',
        text: say(
          'Deploy the latest Convex functions with npx convex deploy to enable this Property DNA action on your database.',
          'Wdróż najnowsze funkcje Convex poleceniem npx convex deploy, aby włączyć tę akcję Property DNA.',
        ),
      });
      return;
    }
    setFeedback({ kind: 'err', text: err instanceof Error ? err.message : String(err) });
  };

  const handleCreateProperty = async (e: React.FormEvent) => {
    e.preventDefault();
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
    }
  };

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    setFeedback(null);
    try {
      const currentTenancy = selectedItem.tenancies?.find((t: any) => t.status === 'current');
      await createMaintenanceRequest({
        propertyId: selectedItem.property._id,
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
    }
  };

  const handleAddDocument = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    setFeedback(null);
    try {
      const currentTenancy = selectedItem.tenancies?.find((t: any) => t.status === 'current');
      await addPropertyDocument({
        propertyId: selectedItem.property._id,
        ...(currentTenancy ? { tenancyId: currentTenancy._id } : {}),
        kind: docKind,
        title: docTitle,
        visibility: docVisibility,
        ...(docNotes.trim() ? { notes: docNotes } : {}),
        ...(docUrl.trim() ? { storageUrl: docUrl.trim() } : {}),
      });
      setDocTitle('');
      setDocNotes('');
      setDocUrl('');
      notifyOk(say('Privacy-scoped document added.', 'Dokument z zakresem prywatności dodany.'));
    } catch (err) {
      notifyErr(err);
    }
  };

  const handleScheduleLedger = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedItem) return;
    setFeedback(null);
    try {
      const currentTenancy = selectedItem.tenancies?.find((t: any) => t.status === 'current');
      await recordRentScheduleEntry({
        propertyId: selectedItem.property._id,
        ...(currentTenancy ? { tenancyId: currentTenancy._id } : {}),
        kind: ledgerKind,
        amountPLN: Number(ledgerAmount),
        ...(ledgerDueDate ? { dueDate: ledgerDueDate } : {}),
        description: ledgerDesc || `${ledgerKind.replace('_', ' ')} schedule`,
      });
      setLedgerDesc('');
      notifyOk(say('Ledger obligation scheduled (provider billing disabled).', 'Pozycja księgowa zapisana (płatności jeszcze wyłączone).'));
    } catch (err) {
      notifyErr(err);
    }
  };

  const roleTabs = [
    { id: 'all' as const, label: say('Unified OS', 'Pełny OS') },
    { id: 'landlord' as const, label: say('Landlord OS', 'OS Właściciela') },
    { id: 'tenant' as const, label: say('Tenant OS', 'OS Najemcy') },
  ];

  const workspaceTabs = selectedItem
    ? ([
        { id: 'overview' as const, icon: <Building2 className="h-4 w-4" />, label: say('Tenancies & DNA', 'Najmy i DNA') },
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
        { id: 'ledger' as const, icon: <Banknote className="h-4 w-4" />, label: say('Relok8 Pay Ledger', 'Księga Relok8 Pay') },
      ] as const)
    : [];

  return (
    <WorkspaceLayout
      domain="io"
      locale={lang}
      sectionLabel={say('Unified Tenant & Landlord OS', 'Zintegrowany system najemcy i właściciela')}
      title={say('Relok8 Operating System', 'System operacyjny Relok8')}
      description={say(
        'Persistent Property DNA, role-scoped tenancy records, maintenance operations, isolated document vault, and Relok8 Pay readiness on shared identity infrastructure.',
        'Trwała tożsamość Property DNA, rekordy najmu z kontrolą dostępu, operacje serwisowe, prywatny sejf dokumentów oraz księga Relok8 Pay.',
      )}
      headerActions={
        isAuthenticated ? (
          <Button
            variant="primary"
            size="md"
            leadingIcon={<Plus className="h-4 w-4" />}
            aria-expanded={showCreateProperty}
            onClick={() => setShowCreateProperty((prev) => !prev)}
          >
            {say('New Property DNA', 'Nowe Property DNA')}
          </Button>
        ) : undefined
      }
      headerFooter={
        <>
          {feedback && (
            <StatusMessage tone={feedback.kind === 'ok' ? 'success' : 'error'}>
              {feedback.text}
            </StatusMessage>
          )}

          {showCreateProperty && isAuthenticated && (
            <Surface as="section" tone="primary" padding="md" className="space-y-4">
              <form onSubmit={handleCreateProperty} className="space-y-4">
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
                  <Button type="submit" variant="primary" size="md">
                    {say('Create Property DNA', 'Utwórz Property DNA')}
                  </Button>
                </div>
              </form>
            </Surface>
          )}
        </>
      }
    >
      <RentalLifecycleRail locale={locale} activeStage="operate" />
      {isAuthenticated && (
        <Surface padding="md" className="space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
            <div>
              <h2 className="text-base font-bold text-[var(--color-text)]">
                {say('Your marketplace listings', 'Twoje ogłoszenia na marketplace')}
              </h2>
              <p className="text-sm text-[var(--color-text-muted)]">
                {say('Listings you published are available here, with management in My Place.', 'Opublikowane przez Ciebie ogłoszenia są dostępne tutaj, a zarządzanie nimi w Moim Miejscu.')}
              </p>
            </div>
            <Button variant="secondary" size="sm" onClick={() => navigateTo((pl ? '/pl' : '') + '/place')}>
              {say('Open My Place', 'Otwórz Moje Miejsce')}
            </Button>
          </div>
          {myListingsQuery.error ? (
            <StatusMessage tone="error">{myListingsQuery.error.message}</StatusMessage>
          ) : myListingsQuery.data === undefined ? (
            <LoadingState label={say('Loading your listings…', 'Ładowanie ogłoszeń…')} />
          ) : myListings.length === 0 ? (
            <EmptyState
              compact
              title={say('No marketplace listings yet', 'Nie masz jeszcze ogłoszeń')}
              description={say('Listings you publish from the marketplace will appear here.', 'Ogłoszenia opublikowane na marketplace pojawią się tutaj.')}
              action={
                <Button variant="secondary" size="sm" onClick={() => navigateTo((pl ? '/pl' : '') + '/list')}>
                  {say('Create a listing', 'Dodaj ogłoszenie')}
                </Button>
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {myListings.map((listing: any) => (
                <article key={String(listing.id)} className="rounded-xl border border-[var(--color-border)] p-3 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="font-semibold text-sm text-[var(--color-text)] truncate">{listing.title}</h3>
                    <p className="text-xs text-[var(--color-text-muted)]">{[listing.district, listing.city].filter(Boolean).join(', ')}</p>
                    <p className="text-xs text-[var(--color-text-muted)]">{listing.status || 'AVAILABLE'}</p>
                  </div>
                  <Button variant="secondary" size="sm" onClick={() => navigateTo((pl ? '/pl' : '') + '/place', { listing: String(listing.id) })}>
                    {say('Manage listing', 'Zarządzaj ogłoszeniem')}
                  </Button>
                </article>
              ))}
            </div>
          )}
        </Surface>
      )}
      {!isAuthLoading && !isAuthenticated ? (
        <Surface padding="lg">
          <EmptyState
            icon={<Lock className="h-8 w-8 text-[var(--color-primary)]" />}
            title={say('Sign in to access Relok8 OS', 'Zaloguj się, aby otworzyć Relok8 OS')}
            description={say(
              'Tenants and landlords authenticate through shared Clerk identity with role-scoped Property DNA permissions.',
              'Najemcy i właściciele korzystają ze wspólnej tożsamości Clerk z uprawnieniami opartymi o relacje Property DNA.',
            )}
            action={
              <Button variant="primary" size="md" onClick={onRequireLogin}>
                {say('Sign in to Relok8 OS', 'Zaloguj się do Relok8 OS')}
              </Button>
            }
          />
        </Surface>
      ) : overviewQuery.isMissingFunction ? (
        <div className="space-y-5">
          <StatusMessage
            tone="warning"
            title={say('Property DNA V2 backend sync pending', 'Oczekiwana synchronizacja backendu Property DNA V2')}
          >
            {say(
              'Your existing Convex database is connected. Deploy the new schema and Property DNA functions (`npx convex deploy`) to enable Relok8 OS V2 maintenance, documents, and ledger modules; existing place workflows remain active below.',
              'Twoja istniejąca baza Convex jest połączona. Wdróż nowy schemat i funkcje Property DNA (`npx convex deploy`), aby odblokować moduły V2; dotychczasowe procesy najmu działają poniżej.',
            )}
          </StatusMessage>
          <PlaceErrorBoundary pl={pl}>
            <TakeoverProgress
              workspace={roleFilter === 'landlord' ? 'landlord' : 'tenant'}
              locale={locale}
              onRequireLogin={onRequireLogin}
            />
          </PlaceErrorBoundary>
        </div>
      ) : overviewQuery.error ? (
        <StatusMessage tone="error">{overviewQuery.error.message}</StatusMessage>
      ) : overview === undefined ? (
        <Surface padding="lg">
          <LoadingState label={say('Loading Relok8 Operating System…', 'Ładowanie systemu operacyjnego Relok8…')} />
        </Surface>
      ) : (
        <>
          {/* Role Filter & KPI Strip */}
          <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
            <Tabs
              ariaLabel={say('Workspace view', 'Widok systemu')}
              variant="segmented"
              items={roleTabs}
              value={roleFilter}
              onChange={setRoleFilter}
              idPrefix="os-role"
            />

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 flex-1 lg:max-w-2xl">
              <Surface as="div" padding="sm">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                  {say('Properties', 'Lokale')}
                </div>
                <div className="mt-1 text-lg font-bold text-[var(--color-text)] tnum">{stats.properties}</div>
              </Surface>
              <Surface as="div" padding="sm">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                  {say('Tenancies', 'Najmy')}
                </div>
                <div className="mt-1 text-lg font-bold text-[var(--color-text)] tnum">{stats.tenancies}</div>
              </Surface>
              <Surface as="div" padding="sm">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                  {say('Open Tickets', 'Zgłoszenia')}
                </div>
                <div className="mt-1 text-lg font-bold text-[var(--color-text)] tnum">{stats.openMaintenance}</div>
              </Surface>
              <Surface as="div" padding="sm">
                <div className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)]">
                  {say('Scheduled Ledger', 'Księga płatności')}
                </div>
                <div className="mt-1 text-lg font-bold text-[var(--color-text)] tnum">
                  {formatPLN(Math.round(stats.scheduledTotalMinor / 100), locale)}
                </div>
              </Surface>
            </div>
          </div>

          {items.length === 0 ? (
            <Surface padding="lg">
              <EmptyState
                icon={<Building2 className="h-8 w-8 text-[var(--color-primary)]" />}
                title={say('No connected Property DNA records yet', 'Brak połączonych rekordów Property DNA')}
                description={say(
                  'Create a property record directly in Landlord OS, publish a lease transfer from relok8.online, or accept a landlord invitation to manage units here.',
                  'Dodaj nieruchomość bezpośrednio w OS Właściciela, opublikuj ogłoszenie na relok8.online lub przyjmij zaproszenie od najemcy.',
                )}
                action={
                  <>
                    <Button variant="primary" size="md" onClick={() => setShowCreateProperty(true)}>
                      {say('Register Property DNA', 'Zarejestruj Property DNA')}
                    </Button>
                    <Button variant="secondary" size="md" onClick={() => navigateTo((pl ? '/pl' : '') + '/list')}>
                      {say('List a lease transfer', 'Dodaj cesję najmu')}
                    </Button>
                  </>
                }
              />
            </Surface>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              {/* Left Sidebar: Portfolio */}
              <aside className="lg:col-span-4 space-y-2.5" aria-label={say('Property portfolio', 'Portfel nieruchomości')}>
                <h2 className="text-xs font-bold uppercase tracking-wider text-[var(--color-text-muted)] px-1">
                  {say('Authorized Properties & Units', 'Autoryzowane nieruchomości i lokale')}
                </h2>
                {items.map((item) => {
                  const prop = item.property;
                  const active = Boolean(selectedItem && String(selectedItem.property._id) === String(prop._id));
                  return (
                    <button
                      key={prop._id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setSelectedPropertyId(String(prop._id))}
                      className={`w-full text-left rounded-[var(--radius-card)] border p-4 transition-colors space-y-2 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                        active
                          ? 'border-[var(--color-primary)] bg-[var(--color-surface)] ring-2 ring-[var(--color-secondary)]'
                          : 'border-[var(--color-border)] bg-[var(--color-surface)] hover:border-[var(--color-border-strong)]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="font-bold text-sm text-[var(--color-text)] truncate">
                            {prop.title || prop.addressLine1}
                          </p>
                          <p className="text-xs text-[var(--color-text-muted)] truncate">
                            {prop.addressLine1} · {prop.city}
                          </p>
                        </div>
                        <Badge tone={active ? 'primary' : 'neutral'} className="capitalize shrink-0">
                          {item.relationship.relationshipType}
                        </Badge>
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[var(--color-text-muted)]">
                        <span className="font-mono text-[var(--color-text)]">{prop.publicRef.slice(0, 14)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="capitalize">{prop.kind.replace('_', ' ')}</span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          {prop.verificationStatus === 'verified' ? (
                            <CheckCircle2 size={13} className="text-[var(--color-success)]" aria-hidden="true" />
                          ) : (
                            <Clock size={13} className="text-[var(--color-warning)]" aria-hidden="true" />
                          )}
                          <span>{prop.verificationStatus}</span>
                        </span>
                      </div>
                    </button>
                  );
                })}
              </aside>

              {/* Right Detail Workspace */}
              {selectedItem && (
                <div className="lg:col-span-8 space-y-5 min-w-0">
                  <Surface padding="md" className="space-y-4">
                    <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono rounded-[var(--radius-sm)] bg-[var(--color-bg-subtle)] px-2 py-0.5 text-[var(--color-text)] border border-[var(--color-border)]">
                            {selectedItem.property.publicRef}
                          </span>
                          <Badge tone="success" icon={<ShieldCheck className="h-3.5 w-3.5" />}>
                            {selectedItem.relationship.relationshipType}
                          </Badge>
                        </div>
                        <h2 className="text-xl font-bold text-[var(--color-text)] break-words">
                          {selectedItem.property.title || selectedItem.property.addressLine1}
                        </h2>
                        <p className="text-sm text-[var(--color-text-muted)]">
                          {selectedItem.property.addressLine1}, {selectedItem.property.city}
                          {selectedItem.property.areaM2 ? ` · ${selectedItem.property.areaM2} m²` : ''}
                        </p>
                      </div>

                      {selectedItem.listings?.[0]?.legacyLeaseId && (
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
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-[var(--color-text)]">
                          {say('Tenancy History (PII-Isolated)', 'Historia najmu (izolacja danych)')}
                        </h3>
                        <Badge tone="neutral">
                          {isSelectedManager
                            ? say('Landlord portfolio visibility', 'Widok właściciela')
                            : say('Restricted to your tenancy records', 'Widok ograniczony do Twoich umów')}
                        </Badge>
                      </div>

                      <Table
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
                                {tenancy.startDate} → {tenancy.endDate || say('open-ended', 'bezterminowa')}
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
                                {formatPLN(Math.round((tenancy.rentMinor || 0) / 100), locale)}/mo · {say('Deposit', 'Kaucja')}{' '}
                                {formatPLN(Math.round((tenancy.depositMinor || 0) / 100), locale)}
                              </span>
                            ),
                          },
                        ]}
                      />
                    </Surface>

                    <PlaceErrorBoundary pl={pl}>
                      <TakeoverProgress
                        workspace={
                          roleFilter === 'landlord'
                            ? 'landlord'
                            : roleFilter === 'tenant'
                              ? 'tenant'
                              : isSelectedManager
                                ? 'landlord'
                                : 'tenant'
                        }
                        locale={locale}
                        onRequireLogin={onRequireLogin}
                      />
                    </PlaceErrorBoundary>
                  </TabPanel>

                  <TabPanel
                    id="os-sub-panel-maintenance"
                    labelledBy="os-sub-tab-maintenance"
                    hidden={activeTab !== 'maintenance'}
                  >
                    <Surface padding="md" className="space-y-5">
                      <Surface as="div" tone="subtle" padding="md">
                        <form onSubmit={handleCreateTicket} className="space-y-3">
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

                          <Button type="submit" variant="primary" size="sm">
                            {say('Submit Ticket', 'Wyślij zgłoszenie')}
                          </Button>
                        </form>
                      </Surface>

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
                                  onChange={(e) =>
                                    updateMaintenanceStatus({ requestId: ticket._id, status: e.target.value as any })
                                      .then(() => notifyOk(say('Ticket updated.', 'Zgłoszenie zaktualizowane.')))
                                      .catch(notifyErr)
                                  }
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
                      <Surface as="div" tone="subtle" padding="md">
                        <form onSubmit={handleAddDocument} className="space-y-3">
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
                            <FormField label={say('External document link (optional)', 'Link do dokumentu (opcjonalnie)')} htmlFor="doc-url">
                              <Input
                                id="doc-url"
                                type="url"
                                value={docUrl}
                                onChange={(e) => setDocUrl(e.target.value)}
                                placeholder="https://…"
                              />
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

                          <Button type="submit" variant="primary" size="sm">
                            {say('Save Document Record', 'Zapisz dokument')}
                          </Button>
                        </form>
                      </Surface>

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
                              {doc.storageUrl && (
                                <a
                                  href={doc.storageUrl}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="inline-flex min-h-10 items-center text-xs font-semibold text-[var(--color-primary-text)] hover:underline shrink-0"
                                >
                                  {say('Open link', 'Otwórz link')}
                                </a>
                              )}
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
                      <StatusMessage
                        tone="warning"
                        title={`Relok8 Pay · ${landlordReadiness?.status || 'AWAITING_PAYMENT_PROVIDER'}`}
                        action={
                          <Badge tone="neutral" className="tnum">
                            {launchPricing
                              ? `${launchPricing.tenantReservationConfirmationPLN} + ${launchPricing.landlordActiveTenancyMonthlyPLN} PLN`
                              : '49 + 49 PLN'}
                          </Badge>
                        }
                      >
                        {say(
                          'Checkout and automated payouts are disabled. Ledger entries are records only; any 49 PLN fee labels are proposed pricing and do not request or authorize payment.',
                          'Płatności i automatyczne wypłaty są wyłączone. Pozycje w rejestrze są wyłącznie zapisami; oznaczenia opłat 49 PLN to proponowane ceny i nie stanowią żądania ani zgody na płatność.',
                        )}
                      </StatusMessage>

                      {isSelectedManager && (
                        <Surface as="div" tone="subtle" padding="md">
                          <form onSubmit={handleScheduleLedger} className="space-y-3">
                            <h3 className="text-sm font-bold text-[var(--color-text)]">
                              {say('Record Scheduled Obligation (No Charge)', 'Zapisz zaplanowaną pozycję księgową')}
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
                                  <option value="reservation_fee">{say('Proposed takeover fee (49 PLN)', 'Proponowana opłata cesyjna (49 PLN)')}</option>
                                  <option value="landlord_subscription">{say('Proposed landlord plan (49 PLN)', 'Proponowany plan właściciela (49 PLN)')}</option>
                                </Select>
                              </FormField>

                              <FormField label={say('Amount (PLN)', 'Kwota (PLN)')} htmlFor="ledger-amount" required>
                                <Input
                                  id="ledger-amount"
                                  type="number"
                                  min="1"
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

                            <Button type="submit" variant="primary" size="sm">
                              {say('Record Ledger Entry', 'Zapisz w księdze')}
                            </Button>
                          </form>
                        </Surface>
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
                                {entry.status}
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
                                {formatPLN(Math.round((entry.amountMinor || 0) / 100), locale)}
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
