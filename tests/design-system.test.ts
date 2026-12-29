import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, test, vi } from 'vitest';

vi.stubGlobal('window', { location: { search: '', hostname: 'relok8.online', pathname: '/' } });

const state = vi.hoisted(() => ({ authenticated: true, loading: false, workspaceAccess: undefined as { landlord: boolean } | undefined }));

vi.mock('convex/react', async () => {
  const { getFunctionName } = await import('convex/server');
  return ({
  useConvexAuth: () => ({ isAuthenticated: state.authenticated, isLoading: state.loading }),
  useQuery: (ref: any) => getFunctionName(ref) === 'workflow:workspaceAccess' ? state.workspaceAccess : undefined,
  useQueries: () => ({}),
  useMutation: () => vi.fn(),
  useAction: () => vi.fn(async () => []),
  });
});

vi.mock('@clerk/react', () => ({
  useUser: () => ({ user: state.authenticated ? { id: 'user_1', imageUrl: '' } : null }),
  useClerk: () => ({ signOut: vi.fn(), openUserProfile: vi.fn() }),
}));

vi.mock('../src/lib/convex/client', () => ({
  useConvex: () => ({ db: { listings: [] } }),
}));

vi.mock('../src/lib/api', () => ({
  getNotifications: vi.fn(async () => []),
  markNotificationRead: vi.fn(async () => {}),
  hideNotification: vi.fn(async () => {}),
  restoreNotification: vi.fn(async () => {}),
  getRewards: vi.fn(async () => null),
  getThreads: vi.fn(async () => []),
}));

import {
  Accordion,
  Avatar,
  Badge,
  Breadcrumbs,
  Button,
  CardHeader,
  Checkbox,
  ConfirmDialog,
  Dialog,
  EmptyState,
  FormField,
  IconButton,
  Input,
  LoadingState,
  Pagination,
  RadioGroup,
  SearchInput,
  Select,
  StatusMessage,
  Surface,
  TabPanel,
  Tabs,
  Table,
  Textarea,
  Tooltip,
  WorkspaceLayout,
} from '../src/components/ui';
import { Footer } from '../src/components/Footer';
import { FiltersBar } from '../src/components/FiltersBar';
import { SearchBar } from '../src/components/SearchBar';
import { ListingCard } from '../src/components/ListingCard';
import { EarlyLockModal } from '../src/components/EarlyLockModal';
import { MobileBottomNav } from '../src/components/MobileBottomNav';
import { AccountPage } from '../src/pages/AccountPage';
import { NotificationsPage } from '../src/pages/NotificationsPage';
import { LandlordWorkspacePage } from '../src/pages/LandlordWorkspacePage';
import { DeveloperPortalPage } from '../src/pages/DeveloperPortalPage';
import { Relok8OSPage } from '../src/pages/Relok8OSPage';
import { ServicesPage } from '../src/pages/ServicesPage';

describe('Relok8 UI primitives', () => {
  test('Button renders variants, loading state, and aria-busy', () => {
    const html = renderToStaticMarkup(
      createElement(Button, { variant: 'primary', loading: true, loadingText: 'Saving…', children: 'Save' }),
    );
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('disabled=""');
    expect(html).toContain('motion-reduce:animate-none');
    expect(html).toContain('Saving…');
  });

  test('IconButton sets mandatory accessible label and minimum target size', () => {
    const html = renderToStaticMarkup(
      createElement(IconButton, { label: 'Close panel', children: createElement('span', null, 'X') }),
    );
    expect(html).toContain('aria-label="Close panel"');
    expect(html).toContain('min-h-11');
    expect(html).toContain('min-w-11');
  });

  test('Badge, Surface, CardHeader, Avatar, Tooltip, Breadcrumbs, Pagination, Table render semantics', () => {
    const badgeHtml = renderToStaticMarkup(createElement(Badge, { tone: 'success', dot: true, children: 'Verified' }));
    expect(badgeHtml).toContain('Verified');

    const surfaceHtml = renderToStaticMarkup(
      createElement(Surface, {
        tone: 'dark',
        padding: 'lg',
        children: createElement(CardHeader, { title: 'Title', description: 'Desc' }),
      }),
    );
    expect(surfaceHtml).toContain('var(--color-brand-navy)');

    const avatarHtml = renderToStaticMarkup(createElement(Avatar, { name: 'Maria Kowalska' }));
    expect(avatarHtml).toContain('MK');

    const tooltipHtml = renderToStaticMarkup(
      createElement(Tooltip, {
        content: 'API key hint',
        children: createElement('span', { tabIndex: 0 }, 'Info'),
      }),
    );
    expect(tooltipHtml).toContain('Info');

    const crumbsHtml = renderToStaticMarkup(
      createElement(Breadcrumbs, {
        items: [{ label: 'Home', href: '/' }, { label: 'OS' }],
      }),
    );
    expect(crumbsHtml).toContain('<nav');
    expect(crumbsHtml).toContain('aria-current="page"');

    const pageHtml = renderToStaticMarkup(
      createElement(Pagination, { page: 2, totalPages: 4, onPageChange: vi.fn() }),
    );
    expect(pageHtml).toContain('aria-current="page"');

    const tableHtml = renderToStaticMarkup(
      createElement(Table<{ id: string; name: string; count: number }>, {
        caption: 'Keys',
        columns: [
          { key: 'name', header: 'Name', render: (row) => row.name },
          { key: 'count', header: 'Count', numeric: true, render: (row) => row.count },
        ],
        rows: [{ id: '1', name: 'Prod', count: 12 }],
        rowKey: (row) => row.id,
      }),
    );
    expect(tableHtml).toContain('<caption');
    expect(tableHtml).toContain('scope="col"');
    expect(tableHtml).toContain('tnum');
  });

  test('Form controls, SearchInput, Tabs, Accordion, Dialog, ConfirmDialog, WorkspaceLayout render accessible markup', () => {
    const fieldHtml = renderToStaticMarkup(
      createElement(FormField, {
        label: 'Rent',
        htmlFor: 'rent-input',
        hint: 'Monthly PLN',
        error: 'Invalid',
        children: createElement(Input, { id: 'rent-input', type: 'number', trailingAddon: 'PLN' }),
      }),
    );
    expect(fieldHtml).toContain('for="rent-input"');
    expect(fieldHtml).toContain('aria-invalid="true"');
    expect(fieldHtml).toContain('PLN');

    const controlsHtml = renderToStaticMarkup(
      createElement(
        'div',
        null,
        createElement(Textarea, { id: 'notes', 'aria-label': 'Notes' }),
        createElement(Select, { id: 'city', 'aria-label': 'City', children: createElement('option', { value: 'Warsaw' }, 'Warsaw') }),
        createElement(Checkbox, { id: 'agree', label: 'I agree', defaultChecked: true, onChange: vi.fn() }),
        createElement(RadioGroup, {
          name: 'role',
          legend: 'Role',
          value: 'tenant',
          onChange: vi.fn(),
          options: [
            { value: 'tenant', label: 'Tenant' },
            { value: 'landlord', label: 'Landlord' },
          ],
        }),
        createElement(SearchInput, { id: 'q', 'aria-label': 'Search items', value: 'Lublin', onChange: vi.fn(), onClear: vi.fn() }),
      ),
    );
    expect(controlsHtml).toContain('type="search"');
    expect(controlsHtml).toContain('Clear search');

    const tabsHtml = renderToStaticMarkup(
      createElement(
        'div',
        null,
        createElement(Tabs, {
          idPrefix: 'demo',
          ariaLabel: 'Sections',
          value: 'one',
          onChange: vi.fn(),
          items: [
            { id: 'one', label: 'One' },
            { id: 'two', label: 'Two' },
          ],
        }),
        createElement(TabPanel, { id: 'demo-panel-one', labelledBy: 'demo-tab-one', children: 'Panel 1' }),
      ),
    );
    expect(tabsHtml).toContain('role="tablist"');
    expect(tabsHtml).toContain('aria-selected="true"');
    expect(tabsHtml).toContain('role="tabpanel"');

    const accordionHtml = renderToStaticMarkup(
      createElement(Accordion, {
        items: [{ id: 'a1', title: 'Question', content: 'Answer' }],
        defaultExpandedId: 'a1',
      }),
    );
    expect(accordionHtml).toContain('aria-expanded="true"');
    expect(accordionHtml).toContain('role="region"');

    const dialogHtml = renderToStaticMarkup(
      createElement(Dialog, {
        open: true,
        onClose: vi.fn(),
        title: 'Dialog title',
        children: createElement('p', null, 'Body'),
      }),
    );
    expect(dialogHtml).toContain('role="dialog"');
    expect(dialogHtml).toContain('aria-modal="true"');

    const confirmHtml = renderToStaticMarkup(
      createElement(ConfirmDialog, {
        open: true,
        onClose: vi.fn(),
        onConfirm: vi.fn(),
        title: 'Confirm deletion',
        description: 'Permanent action',
      }),
    );
    expect(confirmHtml).toContain('Confirm deletion');

    const layoutHtml = renderToStaticMarkup(
      createElement(WorkspaceLayout, {
        domain: 'io',
        sectionLabel: 'Test',
        title: 'Workspace',
        children: [
          createElement(EmptyState, { key: 'e', title: 'Empty', description: 'No items' }),
          createElement(LoadingState, { key: 'l', label: 'Loading' }),
          createElement(StatusMessage, { key: 's', tone: 'info', children: 'Ready' }),
        ],
      }),
    );
    expect(layoutHtml).toContain('relok8.io');
    expect(layoutHtml).toContain('relok8.online');
    expect(layoutHtml).toContain('relok8.tech');
  });
});

describe('Refactored domain views & shared components accessibility', () => {
  const sampleListing = {
    id: 'l1',
    title: 'Bright Studio near Politechnika',
    city: 'Warsaw',
    district: 'Śródmieście',
    address: 'ul. Mokotowska 10',
    roomType: 'Studio',
    monthlyRentPLN: 2400,
    depositPLN: 2400,
    squareMeters: 28,
    isFurnished: true,
    billsIncluded: true,
    meldunekAllowed: true,
    availableDate: '2026-10-01',
    leaseEndDate: '2027-06-30',
    terms: {
      currency: 'PLN',
      rentMinor: 240000,
      administrationMinor: 0,
      depositMinor: 240000,
      billsMode: 'included',
      availableFrom: '2026-10-01',
      leaseEndDate: '2027-06-30',
      advertisedNotes: 'Studio',
    },
    images: ['/images/listing_warsaw_mokotow_1790621438299.jpg'],
    amenities: ['Wi-Fi'],
    universitiesNearby: ['PW'],
    transitNearby: 'Metro Politechnika',
    description: 'Studio',
  } as any;

  test('Footer uses proper h2 headings (no skipped h4)', () => {
    const html = renderToStaticMarkup(createElement(Footer, { locale: 'en' }));
    expect(html).toContain('<h2');
    expect(html).not.toContain('<h4');
  });

  test('FiltersBar exposes aria-pressed on filter pills', () => {
    const html = renderToStaticMarkup(
      createElement(FiltersBar, {
        filters: {
          maxRent: 4000,
          moveInDate: '',
          roomType: 'All room types',
          isFurnishedOnly: true,
          billsIncludedOnly: false,
          meldunekOnly: false,
          maxFlatmates: null,
          sortBy: 'soonest',
        },
        onFilterChange: vi.fn(),
        onResetFilters: vi.fn(),
        resultsCount: 4,
      }),
    );
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('aria-pressed="false"');
  });

  test('SearchBar exposes aria-expanded on desktop triggers and range slider label', () => {
    const html = renderToStaticMarkup(
      createElement(SearchBar, {
        mode: 'expanded',
        searchState: { city: 'Warsaw', moveInDate: '', roomType: 'All room types', minRent: 0, maxRent: 4000 },
        onSearchChange: vi.fn(),
      }),
    );
    expect(html).toContain('aria-expanded="false"');
    expect(html).toContain('aria-label="Maximum monthly budget (PLN)"');
  });

  test('ListingCard avoids nested interactive elements while keeping action buttons', () => {
    const html = renderToStaticMarkup(
      createElement(ListingCard, {
        listing: sampleListing,
        onSelectListing: vi.fn(),
        isSaved: true,
      }),
    );
    expect(html).not.toContain('<article role="link"');
    expect(html).toContain('aria-pressed="true"');
    expect(html).toContain('motion-reduce:animate-none');
  });

  test('EarlyLockModal renders accessible dialog with payment-status-title', () => {
    const html = renderToStaticMarkup(
      createElement(EarlyLockModal, {
        isOpen: true,
        onClose: vi.fn(),
        listing: sampleListing,
        locale: 'en',
      }),
    );
    expect(html).toContain('id="payment-status-title"');
    expect(html).toContain('role="dialog"');
    expect(html).toContain('Known monthly cost');
    expect(html).toContain('I have reviewed the advertised housing terms.');
  });

  test('MobileBottomNav renders 44px targets and legible labels', () => {
    const html = renderToStaticMarkup(
      createElement(MobileBottomNav, {
        currentPath: 'home',
        locale: 'en',
      }),
    );
    expect(html).toContain('aria-current="page"');
    expect(html).toContain('min-h-12');
  });

  test('AccountPage connects form labels explicitly with htmlFor', () => {
    const html = renderToStaticMarkup(
      createElement(AccountPage, {
        currentUser: { id: 'u1', name: 'Maria Kowalska', email: 'maria@example.com' },
        onBack: vi.fn(),
        locale: 'en',
        onRequireLogin: vi.fn(),
        onUpdateUser: vi.fn(),
        onLogout: vi.fn(),
      }),
    );
    expect(html).toContain('for="account-full-name"');
    expect(html).toContain('id="account-full-name"');
    expect(html).toContain('for="account-email"');
    expect(html).toContain('for="account-phone"');
    expect(html).toContain('for="account-university"');
  });

  test('NotificationsPage, LandlordWorkspacePage, DeveloperPortalPage, Relok8OSPage, ServicesPage render cleanly', () => {
    const notifHtml = renderToStaticMarkup(createElement(NotificationsPage, { onBack: vi.fn(), locale: 'en' }));
    expect(notifHtml).toContain('Notifications');

    const landlordHtml = renderToStaticMarkup(
      createElement(LandlordWorkspacePage, { locale: 'en', onRequireLogin: vi.fn() }),
    );
    expect(landlordHtml).toContain('/relok8-logo-for-light.svg');
    expect(landlordHtml).not.toContain('!text-');

    const devHtml = renderToStaticMarkup(createElement(DeveloperPortalPage, { locale: 'en', onRequireLogin: vi.fn() }));
    expect(devHtml).toContain('relok8.tech');
    expect(devHtml).toContain('Quickstart &amp; Signature Verification');

    const renderOS = () => renderToStaticMarkup(createElement(Relok8OSPage, { locale: 'en', onRequireLogin: vi.fn() }));
    expect(renderOS()).toContain('Checking workspace access');
    state.workspaceAccess = { landlord: false };
    expect(renderOS()).toContain('Landlord access required');
    expect(renderOS()).not.toContain('Manage your properties');
    state.workspaceAccess = { landlord: true };
    expect(renderOS()).toContain('Manage your properties');
    state.workspaceAccess = undefined;

    const svcHtml = renderToStaticMarkup(
      createElement(ServicesPage, { locale: 'en', onBack: vi.fn(), onNavigate: vi.fn() }),
    );
    expect(svcHtml).toContain('Services');
    expect(svcHtml).not.toContain('!text-');
  });
});
