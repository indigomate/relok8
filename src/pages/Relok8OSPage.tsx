import React, { useMemo, useRef, useState } from 'react';
import { WorkspaceRecords } from '../components/WorkspaceRecords';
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
  WorkspaceLayout,
} from '../components/ui';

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

  const params = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search);
  const workspaceRole = 'landlord';
  const roleAllowed = workspaceAccess?.landlord === true;
  const enteredFromPlace = params.get('from') === 'place';
  const tab = params.get('tab');
  const [activeTab, setActiveTab] = useState<OSTab>(tab === 'maintenance' || tab === 'documents' || tab === 'ledger' ? tab : 'overview');
  const [requestedListing, setRequestedListing] = useState(params.get('listing'));
  const [selectedPropertyId, setSelectedPropertyId] = useState<string | null>(params.get('property'));
  const gatewayPath = (pl ? '/pl' : '') + '/landlord';
  const gatewayLabel = say('Properties', 'Lokale');
  const busyRef = useRef(false);
  const [busy, setBusy] = useState(false);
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
  const items = useMemo(() => (Array.isArray(overview) ? overview : []), [overview]);
  const selectedItem = useMemo(() => {
    if (!items.length) return null;
    if (selectedPropertyId) return items.find(item => String(item.property._id) === selectedPropertyId) ?? null;
    if (requestedListing) return items.find(item => item.property.legacyLeaseId === requestedListing) ?? null;
    return items[0];
  }, [items, selectedPropertyId, requestedListing]);

  const goToGateway = () => navigateTo(gatewayPath, (selectedItem?.property.legacyLeaseId || requestedListing) ? { listing: selectedItem?.property.legacyLeaseId || requestedListing } : {});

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
      tenancies += (item.tenancies ?? []).filter((t: any) => t.status === 'current' && !leaseHasEnded(t.endDate)).length;
      openMaintenance += (item.maintenance ?? []).filter((m: any) => !['resolved', 'closed'].includes(m.status)).length;
      documents += item.documents?.length ?? 0;
      scheduledTotalMinor += (item.ledgerEntries ?? []).filter((e: any) => ['scheduled', 'awaiting_provider'].includes(e.status) && e.currency === 'PLN').reduce((sum: number, e: any) => sum + (e.direction === 'credit' ? -1 : 1) * (e.amountMinor || 0), 0);
    }
    return { properties: items.length, tenancies, openMaintenance, documents, scheduledTotalMinor };
  }, [items]);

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

  const workspaceTabs = selectedItem
    ? ([
        { id: 'overview' as const, icon: <Building2 className="h-4 w-4" />, label: say('Property overview', 'Przegląd lokalu') },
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

  if (isAuthLoading || (isAuthenticated && workspaceAccess === undefined)) {
    return <main className="p-8"><LoadingState label={say('Checking workspace access…', 'Sprawdzanie dostępu…')} /></main>;
  }
  if (isAuthenticated && !roleAllowed) {
    return (
      <main className="mx-auto w-full max-w-lg px-5 py-16">
        <Surface padding="lg">
          <EmptyState
            icon={<Lock className="h-8 w-8 text-[var(--color-primary)]" />}
            title={say('Landlord access required', 'Wymagany dostęp właściciela')}
            description={say('Use My Place to manage your own home.', 'Przejdź do Mojego miejsca, aby zarządzać swoim lokalem.')}
            action={<Button onClick={() => navigateTo(pl ? '/pl/place' : '/place')}>{say('My Place', 'Moje miejsce')}</Button>}
          />
        </Surface>
      </main>
    );
  }

  return (
    <WorkspaceLayout
      className={`r8-os r8-os--${workspaceRole}`}
      domain="io"
      locale={lang}
      workspaceOnly
      showEnvironmentSwitcher={false}
      onBack={goToGateway}
      backLabel={gatewayLabel}
      sectionLabel={say('Landlord workspace', 'Przestrzeń właściciela')}
      title={say('Manage your properties', 'Zarządzaj lokalami')}
      description={say('Properties, tenancies and requests.', 'Zarządzaj lokalami, najemcami, zgłoszeniami i dokumentami w jednym miejscu.')}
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
          {isAuthenticated && roleAllowed && enteredFromPlace ? (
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

          {showCreateProperty && isAuthenticated && roleAllowed && (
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
            title={say('Open your properties first', 'Najpierw otwórz swoje lokale')}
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
            <div><Building2 aria-hidden="true" /><strong className="tnum">{stats.properties}</strong><span>{say('Properties', 'Lokale')}</span></div>
            <div><FileText aria-hidden="true" /><strong className="tnum">{stats.tenancies}</strong><span>{say('Current tenancies', 'Aktualne najmy')}</span></div>
            <div><Wrench aria-hidden="true" /><strong className="tnum">{stats.openMaintenance}</strong><span>{say('Open repairs', 'Otwarte zgłoszenia')}</span></div>
          </div>

          {(requestedListing || selectedPropertyId) && !selectedItem && <StatusMessage tone="warning">{say('This property is not available for your account.', 'Ten lokal jest niedostępny dla tego konta.')}</StatusMessage>}
          {items.length === 0 ? (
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
            <div className={'grid grid-cols-1 lg:grid-cols-[250px_minmax(0,1fr)] gap-5 items-start'}>
              {/* Left Sidebar: Portfolio */}
              {<aside className="space-y-2.5" aria-label={say('Property portfolio', 'Portfel nieruchomości')}>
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
                <div className={'space-y-4 min-w-0'}>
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
                      {selectedItem.relationship.permissions.includes('manage_relationships') && !selectedItem.property.legacyLeaseId && !selectedItem.tenancies?.some((t: any) => t.status === 'current' && !leaseHasEnded(t.endDate)) && <NativeTenancyInvite propertyId={selectedItem.property._id} locale={locale} />}
                      {selectedItem.relationship.permissions.includes('manage_relationships') && <PropertyVerification propertyId={selectedItem.property._id} status={selectedItem.property.verificationStatus} documents={selectedItem.documents || []} locale={locale} />}
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <h3 className="text-base font-bold text-[var(--color-text)]">
                          {say('Tenancy history', 'Historia najmu')}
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
                          { key: 'tenant', header: say('Tenant', 'Najemca'), render: (tenancy: any) => tenancy.tenantNames?.join(', ') || say('Name not provided', 'Nie podano imienia') },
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

                  {activeTab !== 'overview' && (
                    <WorkspaceRecords key={selectedItem.property._id + ':' + activeTab}
                      selectedItem={selectedItem} workspaceRole="landlord" activeTab={activeTab} locale={locale} />
                  )}
                </div>
              )}
            </div>
          )}
        </>
      )}
    </WorkspaceLayout>
  );
}
