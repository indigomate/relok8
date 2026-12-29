import { describe, expect, it, vi } from 'vitest';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
vi.stubGlobal('window', { location: { search: '' } });
const state = vi.hoisted(() => ({ mode: 'ready', places: [] as any[] }));
vi.mock('convex/react', async () => {
  const { getFunctionName } = await import('convex/server');
  return {
    useConvexAuth: () => ({ isAuthenticated: state.mode !== 'guest', isLoading: state.mode === 'loading' }),
    useQuery: (ref: any, args: any) => {
      if (args === 'skip') return undefined;
      const name = getFunctionName(ref);
      if (name === 'leases:myHome')
        return state.mode === 'fetching' ? undefined : state.places.find((p) => p.owner || p.incoming) || null;
      if (name === 'nativeTenancy:myCurrentHome') return null;
      if (name === 'propertiesV2:getWorkspaceOverview') return [];
      if (name === 'workflow:activity') return state.mode === 'fetching' ? undefined : state.places;
      if (name === 'workflow:myReports') return [];
      if (args.operation === 'place')
        return { id: args.input.id, status: 'available_for_takeover', rentPLN: 1800, czynszPLN: 300, rules: '' };
      return undefined;
    },
    useMutation: () => vi.fn(),
    useAction: () => vi.fn(async (_args: unknown) => []),
  };
});
import { PlacePage } from '../src/pages/PlacePage';
import { HomeDetails } from '../src/components/HomeDetails';
import { requestsForConversation } from '../src/components/ConversationApplications';
import { estimateMoveIn } from '../src/pages/ServicesPage';
const listing = (id: string, title: string, owner = true, landlord = false) => ({
  id,
  title,
  city: 'Warsaw',
  owner,
  landlord,
  status: 'AVAILABLE',
  permission: false,
  applications: [],
});
function render(mode: string, places: any[] = []) {
  state.mode = mode;
  state.places = places;
  return renderToStaticMarkup(createElement(PlacePage, { onRequireLogin: vi.fn() }));
}

describe('My Place', () => {
  it('only shows the home, with private management and no application feed', () => {
    const home = { ...listing('one', 'My flat'), landlordConnected: true, workspaceAvailable: true };
    const html = render('ready', [listing('other', 'Applied home', false), home]);
    expect(html).toContain('My flat');
    expect(html).toContain('<strong>1</strong><small>My home');
    expect(html).toContain('<strong>1</strong><small>Current tenancy');
    expect(html).toContain('data-tenant-workspace="overview"');
    expect(html).toContain('My tenancy');
    expect(html).not.toContain('Manage my place');
    expect(html).toContain('Open home chat');
    expect(html).toContain('Advertising permission pending');
    expect(html).toContain('Your landlord can review this in their property workspace.');
    expect(html).toContain('Manage listing');
    expect(html).toContain('tp-listing-details');
    expect(html).not.toMatch(/Applied home|[Aa]pplication|Add my home|<details[^>]*\sopen[\s=>]/);
    expect(html).toContain('Delete listing');
    expect(html).toContain('aria-controls="delete-listing-one"');
    expect(html).not.toContain('Permanently delete this listing?');
    expect(html).toContain('Pause listing');
  });
  it('keeps landlord onboarding and home creation distinct', () => {
    const html = render('ready', [listing('one', 'My flat')]);
    expect(html).toContain('Add landlord email');
    expect(html).not.toMatch(/<button[^>]*><span>Manage my place/);
    const applicant = render('ready', [listing('one', 'Applied home', false)]);
    expect(applicant).toContain('Add your home');
    expect(applicant).not.toMatch(/Applied home|Delete listing|Edit property details/);
  });
  it('gives the incoming tenant workspace access without edit rights on the historical listing', () => {
    const html = render('ready', [
      {
        ...listing('one', 'Transferred home', false),
        incoming: true,
        landlordConnected: true,
        workspaceAvailable: true,
        status: 'TRANSFERRED',
      },
    ]);
    expect(html).toContain('data-tenant-workspace="overview"');
    expect(html).toContain('My tenancy');
    expect(html).not.toContain('Manage my place');
    expect(html).toContain('Open home chat');
    expect(html).not.toMatch(/Delete listing|Edit property details|Add my home/);
  });
  it('distinguishes sign-in, loading and empty states', () => {
    expect(render('guest')).toContain('Sign in');
    expect(render('loading')).toContain('Loading your home');
    expect(render('fetching')).not.toContain('Add my home');
    expect(render('ready')).toContain('Add your home');
    for (const mode of ['guest', 'loading', 'fetching', 'ready']) {
      expect(render(mode, [listing('fake', 'Applied home', false)])).not.toMatch(/data-tenant-workspace|Open requests|Applied home/);
    }
  });
  it('explains vacant occupancy and offers a correction instead of denying current tenancy', () => {
    const home = { ...listing('one', 'My flat'), landlordConnected: true,
      occupancyStatus: 'vacant', workspaceAvailable: false, workspaceCanPrepare: true };
    const html = render('ready', [home]);
    expect(html).toContain('This home is marked as vacant');
    expect(html).toContain('I still live here');
    expect(html).not.toContain('An active tenancy is required');
    expect(html).not.toMatch(/<button[^>]*><span>Manage my place/);
    const occupied = render('ready', [{ ...home, occupancyStatus: 'occupied' }]);
    expect(occupied).toContain('Connect tenancy');
    expect(occupied).not.toContain('I still live here');
    const restricted = render('ready', [{ ...home, workspaceCanPrepare: false }]);
    expect(restricted).not.toContain('I still live here');
    expect(restricted).toContain('Contact support');
  });
  it('never renders a linked page or its data without a confirmed home', () => {
    state.mode = 'ready';
    state.places = [listing('a', 'Landlord listing', false, true)];
    const linked = () => renderToStaticMarkup(createElement(PlacePage, { onRequireLogin: vi.fn(), destination: 'messages' }, 'Restricted conversation'));
    expect(linked()).not.toContain('Restricted conversation');
    state.places = [listing('b', 'Tenant listing')];
    expect(linked()).toContain('Restricted conversation');
    expect(renderToStaticMarkup(createElement(PlacePage, { onRequireLogin: vi.fn(), session: 'guest' }))).not.toContain('Tenant listing');
  });
  it('keeps linked landlord properties separate', () => {
    state.mode = 'ready';
    state.places = [listing('one', 'Managed home', false, true), listing('two', 'Other home', false, true)];
    const html = renderToStaticMarkup(
      createElement(HomeDetails, { workspace: 'landlord', onRequireLogin: vi.fn() }),
    );
    expect(html).toContain('Confirm permission to advertise');
    expect(html).toContain('Other home');
    expect(html).not.toMatch(/Delete listing|Edit property details|[Aa]pplication/);
  });
  it('scopes application panels to the matching conversation', () => {
    const p = {
      id: '1',
      owner: true,
      landlord: false,
      applications: [{ applicantId: 'a' }, { applicantId: 'b', threadId: '1:b' }],
    } as any;
    expect(requestsForConversation(p, '1:a')).toEqual([p.applications[0]]);
    expect(requestsForConversation(p)).toEqual([]);
    const landlord = { ...p, owner: false, landlord: true };
    expect(requestsForConversation(landlord, '1:b')).toEqual([]);
    expect(requestsForConversation(landlord)).toHaveLength(2);
  });
});
it('estimates monthly costs and a single deposit in PLN', () => {
  expect(estimateMoveIn('1000,10', '150.20', '500')).toMatchObject({ monthly: 1150.3, upfront: 1650.3 });
  expect(estimateMoveIn('1500', '', '')).toMatchObject({ monthly: 1500, upfront: 1500 });
  for (const value of ['', '-1', '0', '1.345', 'NaN', '1e9'])
    expect(estimateMoveIn(value, '', '').monthly).toBeNull();
});
