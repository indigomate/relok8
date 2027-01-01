import { useQuery } from 'convex/react';
import type { FunctionReturnType } from 'convex/server';
import { ArrowUpRight, CalendarDays, CircleCheck, FileText, House, MapPin, WalletCards, Wrench } from 'lucide-react';
import { api } from '../../convex/_generated/api';
import type { PlaceProps } from '../pages/PlacePage';
import { formatDate, formatPLN, type SupportedLocale } from '../utils/formatters';
import { leaseHasEnded, timingLabels } from '../utils/leaseTiming';
import { navigateToListing } from '../utils/router';
import { Tabs, TabPanel } from './ui';
import { TenantWorkspaceShell, openSection, type TenantSection } from './TenantWorkspaceShell';
import { TenantResources } from './TenantResources';
import { WorkspaceRecords, type Workspace } from './WorkspaceRecords';
import { HomeDetails } from './HomeDetails';
import { ListingPhoto } from './ListingPhoto';
import { WorkspaceActivityPanel, activityMessageParams, type WorkspaceActivityItem } from './WorkspaceActivityPanel';

export type RegisteredHome = {
  property: { id: string; title?: string; city: string; addressLine1: string };
  tenancy: { startDate: string; endDate: string; rentMinor: number; depositMinor: number };
};
type Listing = FunctionReturnType<typeof api.leases.myHome>;
type Props = PlaceProps & { locale: SupportedLocale; registered: RegisteredHome | null; listing: Listing };

function tabFromUrl(tab: string | null): Exclude<TenantSection, 'account' | 'messages' | 'notifications'> {
  switch (tab) {
    case 'maintenance': case 'documents': case 'ledger': case 'transfer': case 'services': return tab;
    default: return 'overview';
  }
}

export function TenantHome({ locale, registered, listing, destination, children, avatar, userName, onRequireLogin, onDeleteListing }: Props) {
  const say = (en: string, po: string) => locale === 'pl' ? po : en;
  const params = new URLSearchParams(typeof window === 'undefined' ? '' : window.location.search);
  const section = tabFromUrl(params.get('tab'));
  const ended = !!listing?.leaseEndDate && leaseHasEnded(listing.leaseEndDate);
  const current = !!registered || (!!listing && !ended && (listing.status === 'TRANSFERRED' || listing.occupancyStatus === 'occupied' || (listing.workspaceAvailable && listing.occupancyStatus !== 'vacant')));
  const connected = !!registered || (!!listing?.workspaceAvailable && current);
  // Bookmarks can select a view, never a property or an identity.
  const rows = useQuery((api as any).propertiesV2.getWorkspaceOverview, connected ? { role: 'tenant' } : 'skip') as Workspace[] | undefined;
  const workflow = useQuery(api.workflow.activity, connected ? { workspace: 'tenant' } : 'skip') as WorkspaceActivityItem[] | undefined;
  const item = connected ? rows?.find(row => row.relationship.relationshipType === 'tenant' &&
    (listing ? row.property.legacyLeaseId === listing.id : row.property._id === registered?.property.id)) : undefined;
  const tenancy = item?.tenancies.find(t => t.status === 'current' && !leaseHasEnded(t.endDate));
  const repairs = item?.maintenance.filter(ticket => (!ticket.tenancyId || ticket.tenancyId === tenancy?._id) &&
    !['resolved', 'closed'].includes(ticket.status)).length;
  const loading = connected && rows === undefined;
  const wrongHome = !destination && ((params.has('listing') && params.get('listing') !== listing?.id) ||
    (params.has('property') && params.get('property') !== (registered?.property.id || item?.property._id)));
  const title = listing?.title || registered?.property.title || registered?.property.addressLine1;
  const address = Array.from(new Set([item?.property.addressLine1 || registered?.property.addressLine1 || listing?.district,
    listing?.city || registered?.property.city].map(part => part?.trim()).filter(Boolean))).join(', ');
  const area = listing?.areaM2 ?? item?.property.areaM2;
  const start = listing?.moveInDate || registered?.tenancy.startDate;
  const end = listing?.leaseEndDate || registered?.tenancy.endDate;
  const rent = listing?.rentPLN ?? (registered ? registered.tenancy.rentMinor / 100 : undefined);
  const deposit = listing?.depositPLN ?? (registered ? registered.tenancy.depositMinor / 100 : undefined);
  const funds = [
    [say('Monthly rent', 'Czynsz miesięczny'), rent == null ? '—' : formatPLN(rent, locale)],
    [say('Deposit', 'Kaucja'), deposit == null ? '—' : formatPLN(deposit, locale)],
  ];
  const dates = [
    [listing?.owner ? timingLabels(listing.occupancyStatus, locale).date : say('Lease starts', 'Początek najmu'), start ? formatDate(start, locale) : '—'],
    [timingLabels(listing?.occupancyStatus, locale).end, end ? formatDate(end, locale) : '—'],
  ];
  const status = ended ? say('Lease ended', 'Umowa zakończona') : !listing?.owner ? say('Current home', 'Obecne mieszkanie') :
    listing.status === 'PAUSED' ? say('Listing paused', 'Ogłoszenie wstrzymane') : listing.status === 'AVAILABLE' ? say('Listed', 'Opublikowano') :
    say('In progress', 'W toku');
  const facts = (values: string[][]) => <dl className="tp-facts">{values.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}</dl>;
  const homeActions = listing && <HomeDetails home={listing} workspace="tenant" locale={locale} onDeleteListing={onDeleteListing} onRequireLogin={onRequireLogin}/>;
  const tabs = [
    { id: 'overview', icon: <House/>, label: say('My tenancy', 'Mój najem') },
    { id: 'maintenance', icon: <Wrench/>, label: say('Maintenance', 'Naprawy'), badge: repairs || undefined },
    { id: 'documents', icon: <FileText/>, label: say('Documents', 'Dokumenty'), badge: item?.documents.length || undefined },
    { id: 'ledger', icon: <WalletCards/>, label: say('Rent records', 'Rozliczenia') },
  ] as const;
  const available = !!tenancy && !!item && item.relationship.permissions.includes('view_tenancy');
  const activeLeaseId = listing?.id || item?.property.legacyLeaseId;
  const activityItem = workflow?.find(place => activeLeaseId && String(place.id) === String(activeLeaseId));
  const Header = section === 'overview' ? 'h2' : 'h1';
  return <TenantWorkspaceShell locale={locale} name={userName?.trim().split(/\s+/)[0]} avatar={avatar}
    showOverview={!wrongHome} current={current} repairs={repairs} section={destination || section}>
    {destination ? children : <main className="tp-main">
      {wrongHome ? <section className="tp-message">
        {loading ? <p role="status">{say('Checking this home…', 'Sprawdzanie lokalu…')}</p> : <>
          <h1>{say('This link is no longer available', 'Ten link jest już niedostępny')}</h1>
          <button className="tp-primary" onClick={() => openSection(locale, 'overview')}>{say('Return to My Place', 'Wróć do Mojego miejsca')}</button>
        </>}
      </section> : section === 'transfer' || section === 'services' ?
        <TenantResources locale={locale} section={section} owner={!!listing?.owner} title={title} dates={dates}/> :
        <article className="r8-tenant-home-card">
          <header className="tp-home-head" id="tenant-home" tabIndex={-1}>
            {listing?.photo ? <div className="tp-photo"><ListingPhoto src={listing.photo} locale={locale} alt=""/></div> : <span className="tp-building"><House size={32} aria-hidden="true"/></span>}
            <div className="tp-identity">
              <div className="tp-status"><span>{status}</span>
                {item?.property.verificationStatus === 'verified' && <span><CircleCheck size={14} aria-hidden="true"/>{say('Ownership reviewed', 'Własność sprawdzona')}</span>}</div>
              <Header>{title}</Header>
              <p><MapPin size={16} aria-hidden="true"/>{address}{area ? ' · ' + area + ' m²' : ''}</p>
            </div>
            {listing?.owner && !ended && listing.status === 'AVAILABLE' &&
              <button type="button" className="tp-secondary" onClick={() => navigateToListing(listing.id, listing.title, locale)}>
                {say('Public listing', 'Ogłoszenie')}<ArrowUpRight size={16} aria-hidden="true"/>
              </button>}
          </header>
          <Tabs items={[...tabs]} idPrefix="os-sub" className="tp-tabs" value={section}
            ariaLabel={say('Home sections', 'Sekcje mieszkania')} onChange={tab => openSection(locale, tab)} />
          {section === 'overview' ? <TabPanel id="os-sub-panel-overview" labelledBy="os-sub-tab-overview">
            <section id="tenant-term" className="tp-term" tabIndex={-1}>
              <h3><CalendarDays size={18} aria-hidden="true"/>{say('Your tenancy', 'Twój najem')}</h3>
              {facts([...dates, ...funds])}
            </section>
            {connected && <WorkspaceActivityPanel
              locale={locale}
              role="tenant"
              items={activityItem ? [activityItem] : []}
              loading={workflow === undefined}
              onOpen={(place, application) => {
                if (!application) return;
                const targetId = application.nextAction === 'connect_landlord' ? 'tenant-landlord' :
                  application.nextAction === 'update_listing' ? 'tenant-listing-settings' : '';
                if (targetId) {
                  const target = document.getElementById(targetId);
                  target?.scrollIntoView({ block: 'center', behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
                  target?.focus({ preventScroll: true });
                } else openSection(locale, 'messages', activityMessageParams('tenant', place, application));
              }}
            />}
            {homeActions}
          </TabPanel> : <>
            {section === 'ledger' && <div className="tp-term">{facts(funds)}</div>}
            {available ? <WorkspaceRecords key={tenancy._id + section} selectedItem={item} workspaceRole="tenant" activeTab={section} locale={locale} /> :
              <TabPanel id={'os-sub-panel-' + section} labelledBy={'os-sub-tab-' + section}>
                {loading ? <p role="status" className="tp-message">{say('Loading records…', 'Ładowanie danych…')}</p> : <>
                  <div className="tp-message">
                    <h2>{say('Connect your tenancy', 'Połącz najem')}</h2>
                    {connected && <p>{say('We couldn’t find active access to these records.', 'Brak aktywnego dostępu do tych danych.')}</p>}
                    {connected && <button className="tp-secondary" onClick={() => openSection(locale, 'services')}>{say('Find support', 'Znajdź pomoc')}</button>}
                  </div>
                  {homeActions}
                </>}
              </TabPanel>}
          </>}
        </article>}
    </main>}
  </TenantWorkspaceShell>;
}
