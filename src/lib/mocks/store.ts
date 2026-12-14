import type { Message, Notification, Place, Relok8User, Thread } from '../../types/relok8';
import type { ConvexAIMessageDoc, ConvexListingDoc } from '../convex/client';

export interface MockAuthUser {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: string;
  phone?: string;
  university?: string;
  isVerified: boolean;
}

interface MockApplication {
  id: string;
  listingId: string;
  applicantId: string;
  name: string;
  message: string;
  status: 'requested' | 'approved' | 'declined' | 'withdrawn' | 'cancelled' | 'expired' | 'completed';
  reason?: string;
  threadId?: string;
  createdAt: number;
  updatedAt: number;
  expiresAt: number;
  confirmations: Record<string, Record<string, { confirmed: boolean; at?: number }>>;
}

interface MockReport {
  id: string;
  userId: string;
  listingId: string;
  reason: string;
  status: 'received' | 'reviewed';
  resolution?: string;
  createdAt: number;
}

interface MockOnloSession {
  id: string;
  userId: string;
  messages: Array<{
    _id: string;
    role: 'user' | 'onlo';
    content: string;
    createdAt: number;
    runId?: string;
    sources?: Array<{ id: string; label: string; url?: string; kind: 'official' | 'internal' }>;
  }>;
}

interface MockState {
  leases: ConvexListingDoc[];
  profiles: Record<string, {
    userId: string;
    fullName: string;
    email: string;
    phoneNumber?: string;
    university?: string;
    role: string;
    isVerified: boolean;
    isAvailable: boolean;
    quietHours?: { enabled: boolean; start: string; end: string };
  }>;
  favorites: Record<string, string[]>;
  threads: Thread[];
  hiddenThreads: Record<string, string[]>;
  messages: Message[];
  hiddenMessages: Record<string, string[]>;
  roomMessages: Record<string, Message[]>;
  notifications: Notification[];
  hiddenNotifications: Record<string, string[]>;
  applications: MockApplication[];
  aiMessages: ConvexAIMessageDoc[];
  onloSessions: Record<string, MockOnloSession>;
  onloPreferences: Record<string, { memoryEnabled: boolean; locale: 'en' | 'pl' }>;
  whatsappPreferences: Record<string, {
    id: string;
    maskedPhone: string;
    phoneE164: string;
    cities: string[];
    roomTypes: string[];
    maxMonthlyRent?: number;
    locale: 'en' | 'pl';
    sendHourLocal: number;
    dailyDigestEnabled: boolean;
    messageNotificationsEnabled: boolean;
    timeZone: string;
    active: boolean;
    consentedAt: number;
    lastDigestAt?: number;
  }>;
  emailPreferences: Record<string, {
    email: string;
    unreadMessages: boolean;
    listingReminders: boolean;
    weeklyDigest: boolean;
    marketingConsent: boolean;
    digestCities: string[];
    digestRoomTypes: string[];
    digestMaxMonthlyRent?: number;
  }>;
  reports: MockReport[];
  uploads: Record<string, string>;
}

const STORAGE_KEY = 'r8_mock_backend_v1';

const SEED_LEASES: ConvexListingDoc[] = [
  {
    _id: 'lease_warsaw_mokotow_1',
    _creationTime: Date.now() - 86400000 * 5,
    title: 'Sunny private room near Metro Racławicka',
    address: 'ul. Wiktorska 42, Mokotów',
    city: 'Warsaw',
    district: 'Mokotów',
    monthlyRent: 2150,
    czynszAdmin: 350,
    billsIncluded: true,
    billsMode: 'included',
    deposit: 2500,
    roomType: 'Private room',
    areaM2: 16,
    floor: 3,
    occupancyStatus: 'occupied',
    moveInDate: '2027-02-01',
    leaseEndDate: '2027-09-30',
    coordinates: { lat: 52.1985, lng: 21.0123 },
    currentTenant: {
      name: 'Zuzanna K.',
      status: 'Medical University student',
      avatar: '',
    },
    isLocked: false,
    amenities: ['Wi-Fi', 'Washing machine', 'Desk & chair', 'Balcony', 'Bike storage'],
    universitiesNearby: ['Warsaw School of Economics (SGH)', 'Medical University of Warsaw (WUM)', 'Warsaw University of Technology (PW)'],
    distanceToCampus: '12 min by metro',
    transitNearby: 'Metro M1 Racławicka (4 min walk)',
    description: 'Bright furnished room in a calm 3-bedroom apartment in Górny Mokotów. Looking for a replacement tenant with landlord approval for a clean lease takeover.',
    images: ['/images/listing_warsaw_mokotow_1790621438299.jpg'],
    isFurnished: true,
    flatmatesCount: 2,
    meldunekAllowed: true,
    landlordName: 'Marek Kowalski',
    status: 'AVAILABLE',
    ...( { ownerId: 'user_seed_tenant_1', landlordUserId: 'user_seed_landlord_1', advertisingPermission: true } as any ),
  },
  {
    _id: 'lease_warsaw_center_2',
    _creationTime: Date.now() - 86400000 * 4,
    title: 'Modern studio steps from Politechnika',
    address: 'ul. Noakowskiego 14, Śródmieście',
    city: 'Warsaw',
    district: 'Śródmieście',
    monthlyRent: 3100,
    czynszAdmin: 450,
    billsIncluded: false,
    billsMode: 'fixed',
    fixedBillsPLN: 280,
    deposit: 3500,
    roomType: 'Studio',
    areaM2: 29,
    floor: 4,
    occupancyStatus: 'vacant',
    moveInDate: '2027-01-15',
    leaseEndDate: '2027-08-31',
    coordinates: { lat: 52.2211, lng: 21.0102 },
    currentTenant: {
      name: 'Daniel M.',
      status: 'Erasmus student',
      avatar: '',
    },
    isLocked: false,
    amenities: ['Wi-Fi', 'Dishwasher', 'Washing machine', 'Elevator', 'Kitchenette'],
    universitiesNearby: ['Warsaw University of Technology (PW)', 'University of Warsaw (UW)'],
    distanceToCampus: '3 min walk',
    transitNearby: 'Metro M1 Politechnika & Pl. Konstytucji trams',
    description: 'Independent studio apartment right next to PW main campus. Full kitchen, workspace, and fast fiber internet. Landlord is ready to sign a direct takeover.',
    images: ['/images/listing_warsaw_center_1790621476399.jpg'],
    isFurnished: true,
    flatmatesCount: 0,
    meldunekAllowed: true,
    landlordName: 'Ewa Zielińska',
    status: 'AVAILABLE',
    ...( { ownerId: 'user_seed_tenant_2', advertisingPermission: true } as any ),
  },
  {
    _id: 'lease_krakow_loft_3',
    _creationTime: Date.now() - 86400000 * 3,
    title: 'Bright loft room in Kazimierz',
    address: 'ul. Józefa 18, Kazimierz',
    city: 'Kraków',
    district: 'Kazimierz',
    monthlyRent: 1950,
    czynszAdmin: 300,
    billsIncluded: false,
    billsMode: 'usage',
    deposit: 2200,
    roomType: 'Private room',
    areaM2: 19,
    floor: 2,
    occupancyStatus: 'occupied',
    moveInDate: '2027-02-15',
    leaseEndDate: '2027-09-15',
    coordinates: { lat: 50.0512, lng: 19.9456 },
    currentTenant: {
      name: 'Mateusz W.',
      status: 'UJ Master student',
      avatar: '',
    },
    isLocked: false,
    amenities: ['Wi-Fi', 'Washing machine', 'High ceilings', 'Fully equipped kitchen'],
    universitiesNearby: ['Jagiellonian University (UJ)', 'Kraków University of Economics (UEK)'],
    distanceToCampus: '14 min by tram',
    transitNearby: 'Plac Wolnica tram stop (3 min walk)',
    description: 'Spacious high-ceiling room in historic Kazimierz with quiet courtyard windows. Looking for a friendly student or young professional to take over the lease.',
    images: ['/images/listing_krakow_loft_1790621454348.jpg'],
    isFurnished: true,
    flatmatesCount: 2,
    meldunekAllowed: true,
    landlordName: 'Tomasz Nowak',
    status: 'AVAILABLE',
    ...( { ownerId: 'user_seed_tenant_3', advertisingPermission: true } as any ),
  },
  {
    _id: 'lease_wroclaw_nordic_4',
    _creationTime: Date.now() - 86400000 * 2,
    title: 'Nordic 1-bedroom apartment near Grunwaldzki',
    address: 'ul. Curie-Skłodowskiej 55, Śródmieście',
    city: 'Wrocław',
    district: 'Śródmieście',
    monthlyRent: 2650,
    czynszAdmin: 420,
    billsIncluded: true,
    billsMode: 'included',
    deposit: 3000,
    roomType: '1-bedroom',
    areaM2: 38,
    floor: 1,
    occupancyStatus: 'occupied',
    moveInDate: '2027-03-01',
    leaseEndDate: '2027-10-31',
    coordinates: { lat: 51.1095, lng: 17.0615 },
    currentTenant: {
      name: 'Karolina P.',
      status: 'PWr researcher',
      avatar: '',
    },
    isLocked: false,
    amenities: ['Wi-Fi', 'Dishwasher', 'Washing machine', 'Balcony', 'Workspace'],
    universitiesNearby: ['Wrocław University of Science and Technology (PWr)', 'University of Wrocław (UWr)'],
    distanceToCampus: '6 min walk',
    transitNearby: 'Plac Grunwaldzki hub (4 min walk)',
    description: 'Scandinavian-style 1-bedroom apartment minutes from PWr campus and the Odra riverfront. Ideal for a single tenant or couple seeking a smooth cesja.',
    images: ['/images/listing_wroclaw_nordic_1790621466153.jpg'],
    isFurnished: true,
    flatmatesCount: 0,
    meldunekAllowed: true,
    landlordName: 'Agnieszka Wiśniewska',
    status: 'AVAILABLE',
    ...( { ownerId: 'user_seed_tenant_4', advertisingPermission: true } as any ),
  },
];

function createInitialState(): MockState {
  const now = Date.now();
  return {
    leases: SEED_LEASES,
    profiles: {},
    favorites: {},
    threads: [],
    hiddenThreads: {},
    messages: [],
    hiddenMessages: {},
    roomMessages: {},
    notifications: [
      {
        id: 'notif_welcome_1',
        userId: 'system',
        type: 'system',
        body: 'Welcome to Relok8! Browse landlord-approved rooms or list your lease for takeover with zero broker fees.',
        createdAt: now - 3600_000,
      },
    ],
    hiddenNotifications: {},
    applications: [],
    aiMessages: [],
    onloSessions: {},
    onloPreferences: {},
    whatsappPreferences: {},
    emailPreferences: {},
    reports: [],
    uploads: {},
  };
}

function loadState(): MockState {
  if (typeof window === 'undefined') return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as Partial<MockState>;
    const initial = createInitialState();
    return {
      ...initial,
      ...parsed,
      leases: Array.isArray(parsed.leases) && parsed.leases.length > 0 ? parsed.leases : initial.leases,
    };
  } catch {
    return createInitialState();
  }
}

let state: MockState = loadState();
let currentUser: MockAuthUser | null = null;
const listeners = new Set<() => void>();

function saveAndNotify() {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage quota errors in ephemeral preview environments
    }
  }
  listeners.forEach((listener) => listener());
}

export function setMockCurrentUser(user: MockAuthUser | null) {
  currentUser = user;
  if (user && !state.profiles[user.id]) {
    state.profiles[user.id] = {
      userId: user.id,
      fullName: user.name,
      email: user.email,
      phoneNumber: user.phone,
      university: user.university,
      role: user.role,
      isVerified: user.isVerified,
      isAvailable: true,
    };
    saveAndNotify();
  } else {
    listeners.forEach((listener) => listener());
  }
}

export function getMockCurrentUser(): MockAuthUser | null {
  return currentUser;
}

export function subscribeMockStore(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

function requireUser(): MockAuthUser {
  if (!currentUser) throw new Error('Sign in to continue.');
  return currentUser;
}

function leaseToPlace(lease: ConvexListingDoc): Place {
  const anyLease = lease as any;
  return {
    id: lease._id,
    title: lease.title,
    address: lease.address,
    city: lease.city,
    district: lease.district || '',
    rentPLN: lease.monthlyRent,
    czynszPLN: lease.czynszAdmin || 0,
    billsIncluded: Boolean(lease.billsIncluded),
    billsMode: lease.billsMode || (lease.billsIncluded ? 'included' : 'usage'),
    fixedBillsPLN: lease.fixedBillsPLN,
    depositPLN: lease.deposit,
    availableFrom: lease.moveInDate,
    leaseEndDate: lease.leaseEndDate,
    occupancyStatus: lease.occupancyStatus,
    roomType: lease.roomType,
    flatmates: lease.flatmatesCount ?? 0,
    furnished: Boolean(lease.isFurnished),
    meldunekOk: Boolean(lease.meldunekAllowed),
    nearInstitutions: lease.universitiesNearby || [],
    photos: lease.images || [],
    rules: lease.description || '',
    commuteNote: lease.transitNearby || lease.distanceToCampus || '',
    tenantId: anyLease.ownerId || 'tenant_seed',
    tenantName: lease.currentTenant?.name,
    landlordId: anyLease.landlordUserId || 'landlord_seed',
    landlordName: lease.landlordName,
    status: lease.status === 'AVAILABLE' ? 'occupied' : 'reserved',
    leaveDate: anyLease.leaveDate,
    exitNotes: anyLease.exitNotes,
  };
}

function buildOnloAnswer(question: string, locale: 'en' | 'pl', listing?: ConvexListingDoc) {
  const q = question.toLowerCase();
  const pl = locale === 'pl';
  if (listing && (q.includes('czynsz') || q.includes('rent') || q.includes('bill') || q.includes('rachun') || q.includes('cost'))) {
    const admin = listing.czynszAdmin || 0;
    const bills = listing.billsMode === 'included'
      ? (pl ? 'media są wliczone w cenę' : 'utilities are included')
      : listing.billsMode === 'fixed'
        ? (pl ? `stałe rachunki wynoszą ${listing.fixedBillsPLN || 0} PLN` : `fixed utilities are ${listing.fixedBillsPLN || 0} PLN`)
        : (pl ? 'media rozliczane są według zużycia' : 'utilities are billed by usage');
    return {
      answer: pl
        ? `Dla oferty „${listing.title}” miesięczny najem wynosi ${listing.monthlyRent} PLN, czynsz administracyjny ${admin} PLN, a ${bills}. Kaucja zwrotna wynosi ${listing.deposit} PLN. Zawsze potwierdź aktualne rozliczenie z najemcą.`
        : `For "${listing.title}", monthly rent is ${listing.monthlyRent} PLN, administration fee (czynsz) is ${admin} PLN, and ${bills}. Deposit is ${listing.deposit} PLN. Confirm the latest breakdown with the current tenant.`,
      confidence: 'verified' as const,
      sources: [{ id: 'listing', label: pl ? 'Dane ogłoszenia Relok8' : 'Relok8 listing data', kind: 'internal' as const }],
    };
  }
  if (listing && (q.includes('campus') || q.includes('commute') || q.includes('dojazd') || q.includes('uczelni') || q.includes('transit'))) {
    return {
      answer: pl
        ? `Lokalizacja: ${listing.address} (${listing.city}). ${listing.distanceToCampus ? `Szacowany czas dojazdu na uczelnię: ${listing.distanceToCampus}. ` : ''}${listing.transitNearby ? `Komunikacja w pobliżu: ${listing.transitNearby}.` : ''}`
        : `Location: ${listing.address} (${listing.city}). ${listing.distanceToCampus ? `Estimated campus commute: ${listing.distanceToCampus}. ` : ''}${listing.transitNearby ? `Nearby transit: ${listing.transitNearby}.` : ''}`,
      confidence: 'verified' as const,
      sources: [{ id: 'listing', label: pl ? 'Dane ogłoszenia Relok8' : 'Relok8 listing data', kind: 'internal' as const }],
    };
  }
  if (q.includes('meldunek') || q.includes('pesel') || q.includes('register')) {
    return {
      answer: pl
        ? `${listing ? (listing.meldunekAllowed ? 'Autor zaznaczył, że meldunek jest możliwy. ' : 'Autor nie potwierdził meldunku w ogłoszeniu — zapytaj bezpośrednio. ') : ''}Cudzoziemiec mieszkający w Polsce może zameldować się na pobyt czasowy lub stały w urzędzie gminy/miasta na podstawie umowy najmu. Przy pobycie powyżej 30 dni numer PESEL nadawany jest automatycznie przy meldunku.`
        : `${listing ? (listing.meldunekAllowed ? 'The listing author marked meldunek as allowed. ' : 'Meldunek is not marked as allowed — ask the tenant and landlord directly. ') : ''}Foreigners living in Poland can register temporary or permanent residence (meldunek) at the municipal office with a valid lease agreement. For stays over 30 days, a PESEL number is assigned automatically upon registration.`,
      confidence: 'verified' as const,
      sources: [{ id: 'govpl', label: 'Gov.pl — Meldunek & PESEL', url: 'https://www.gov.pl/web/gov/uzyskaj-numer-pesel-dla-cudzoziemcow', kind: 'official' as const }],
    };
  }
  if (q.includes('deposit') || q.includes('kaucj')) {
    return {
      answer: pl
        ? 'Kaucja zwrotna w Polsce podlega co do zasady zwrotowi w ciągu miesiąca od opuszczenia lokalu (po ewentualnych uzasadnionych potrąceniach). Przy przejęciu najmu spiszcie protokół zdawczo-odbiorczy ze stanem liczników i kluczy oraz uzgodnijcie rozliczenie kaucji z właścicielem. Relok8 nie pobiera ani nie przechowuje kaucji.'
        : 'Under Polish rental rules, the security deposit is generally returnable within one month after vacating, minus lawful deductions. Always sign a handover protocol with meter readings and key count, and agree deposit settlement directly with the landlord. Relok8 never collects or holds deposits.',
      confidence: 'verified' as const,
      sources: [{ id: 'act', label: pl ? 'Ustawa o ochronie praw lokatorów' : 'Tenants Rights Act', kind: 'official' as const }],
    };
  }
  if (q.includes('takeover') || q.includes('cesj') || q.includes('przej') || q.includes('work')) {
    return {
      answer: pl
        ? 'Przejęcie najmu (cesja) wymaga pisemnej zgody wynajmującego zgodnie z art. 688² i 519 Kodeksu cywilnego. Na Relok8 omawiasz warunki z najemcą, składasz bezpłatny wniosek o akceptację właściciela, a po zgodzie wspólnie podpisujecie dokumenty i przekazujecie klucze.'
        : 'A lease takeover (cesja) requires the landlord’s written consent under Polish Civil Code Articles 688² and 519. On Relok8, you discuss terms with the current tenant, submit a free takeover request for landlord review, and once approved, sign the agreement and complete key handover directly.',
      confidence: 'verified' as const,
      sources: [{ id: 'kc', label: pl ? 'Kodeks cywilny (art. 519, 688²)' : 'Polish Civil Code', kind: 'official' as const }],
    };
  }
  return {
    answer: pl
      ? 'Chętnie pomogę! Możesz zapytać mnie o czynsz i rachunki, meldunek i PESEL, zwrot kaucji, bezpieczny najem oraz zasady przejęcia umowy najmu (cesji) w Polsce.'
      : 'Happy to help! Ask me about czynsz and utility bills, meldunek and PESEL registration, deposit return rules, rental safety, or how landlord-approved lease takeovers work in Poland.',
    confidence: 'partial' as const,
    sources: [{ id: 'help', label: pl ? 'Centrum pomocy Relok8' : 'Relok8 Help Center', kind: 'internal' as const }],
  };
}

export const mockStore = {
  query(name: string, args: any = {}): any {
    switch (name) {
      case 'leases:get': {
        let items = [...state.leases];
        if (args.city && args.city !== 'All Poland' && args.city !== 'Anywhere in Poland') {
          items = items.filter((l) => l.city.toLowerCase() === String(args.city).toLowerCase());
        }
        if (args.roomType && args.roomType !== 'All room types') {
          items = items.filter((l) => l.roomType.toLowerCase() === String(args.roomType).toLowerCase());
        }
        return items.filter((l) => !['PAUSED', 'TRANSFERRED', 'APPROVED', 'LEASED'].includes(l.status || ''));
      }
      case 'leases:getById': {
        return state.leases.find((l) => l._id === args.id) || null;
      }
      case 'leases:mine': {
        if (!currentUser) return [];
        return state.leases.filter((l: any) => l.ownerId === currentUser!.id);
      }
      case 'profiles:getProfile': {
        if (!args.userId) return null;
        return state.profiles[args.userId] || null;
      }
      case 'favorites:getUserFavorites': {
        if (!args.userId) return [];
        return state.favorites[args.userId] || [];
      }
      case 'workflow:workspaceAccess': {
        if (!currentUser) return { landlord: false };
        return { landlord: currentUser.role === 'landlord' };
      }
      case 'workflow:activity': {
        if (!currentUser) return [];
        const uid = currentUser.id;
        const result: any[] = [];
        for (const lease of state.leases) {
          const anyLease = lease as any;
          const isOwner = anyLease.ownerId === uid;
          const isLandlord = anyLease.landlordUserId === uid || (currentUser.role === 'landlord' && lease.landlordName);
          const apps = state.applications.filter((a) => a.listingId === lease._id);
          const myApps = apps.filter((a) => a.applicantId === uid);
          if (args.workspace === 'landlord' && !isLandlord) continue;
          if (!isOwner && !isLandlord && myApps.length === 0) continue;
          result.push({
            id: lease._id,
            title: lease.title,
            city: lease.city,
            address: lease.address,
            status: lease.status || 'AVAILABLE',
            occupancyStatus: lease.occupancyStatus,
            moveInDate: lease.moveInDate,
            leaseEndDate: lease.leaseEndDate,
            rentPLN: lease.monthlyRent,
            owner: isOwner,
            landlord: isLandlord && !isOwner,
            landlordConnected: Boolean(anyLease.landlordUserId),
            landlordEmail: lease.landlordContactEmail,
            landlordEmailPending: anyLease.landlordEmailPending,
            landlordPhone: anyLease.landlordContactPhone,
            tenantDisplayName: lease.currentTenant?.name,
            permission: anyLease.advertisingPermission === true,
            applications: isOwner || isLandlord ? apps : myApps,
          });
        }
        return result;
      }
      case 'workflow:myReports': {
        if (!currentUser) return [];
        return state.reports.filter((r) => r.userId === currentUser!.id);
      }
      case 'aiMessages:mine': {
        return state.aiMessages;
      }
      case 'onloSessions:messages': {
        const session = args.sessionId ? state.onloSessions[args.sessionId] : undefined;
        return session ? session.messages : [];
      }
      case 'onloSessions:myPreferences': {
        if (!currentUser) return { memoryEnabled: false, locale: 'en' };
        return state.onloPreferences[currentUser.id] || { memoryEnabled: false, locale: 'en' };
      }
      case 'whatsapp:getPreferences': {
        if (!currentUser) return null;
        return state.whatsappPreferences[currentUser.id] || null;
      }
      case 'whatsapp:getRecentDeliveries': {
        return [];
      }
      case 'emailPreferences:getMine': {
        if (!currentUser) return null;
        return state.emailPreferences[currentUser.id] || {
          email: currentUser.email,
          unreadMessages: true,
          listingReminders: true,
          weeklyDigest: false,
          marketingConsent: false,
          digestCities: [],
          digestRoomTypes: [],
        };
      }
      case 'payments:getLandlordPaymentReadiness': {
        return { status: 'AWAITING_PAYMENT_PROVIDER' };
      }
      case 'domain:read': {
        const op = args.operation;
        const input = args.input || {};
        if (op === 'places') {
          return state.leases.map(leaseToPlace);
        }
        if (op === 'place') {
          const lease = state.leases.find((l) => l._id === input.id);
          return lease ? leaseToPlace(lease) : null;
        }
        if (op === 'threads') {
          if (!currentUser) return [];
          const hidden = new Set(state.hiddenThreads[currentUser.id] || []);
          let list = state.threads.filter((t) => !hidden.has(t.id));
          if (input.placeId) list = list.filter((t) => t.placeId === input.placeId);
          return list;
        }
        if (op === 'messages') {
          if (!currentUser) return [];
          const hidden = new Set(state.hiddenMessages[currentUser.id] || []);
          return state.messages.filter((m) => m.threadId === input.threadId && !hidden.has(m.id));
        }
        if (op === 'roomMessages') {
          return state.roomMessages[input.placeId] || [];
        }
        if (op === 'notifications') {
          if (!currentUser) return [];
          const hidden = new Set(state.hiddenNotifications[currentUser.id] || []);
          return state.notifications.filter((n) => !hidden.has(n.id));
        }
        if (op === 'rewards') {
          return { points: 120, level: 'Explorer', referrals: 0 };
        }
        if (op === 'currentUser') {
          if (!currentUser) return null;
          const profile = state.profiles[currentUser.id];
          const role =
            currentUser.role === 'landlord' || currentUser.role === 'tenant' || currentUser.role === 'prospect'
              ? currentUser.role
              : 'tenant';
          return {
            id: currentUser.id,
            name: profile?.fullName || currentUser.name,
            email: currentUser.email,
            role,
            avatar: currentUser.avatar || '',
            isVerified: profile?.isVerified ?? currentUser.isVerified,
            university: profile?.university ?? currentUser.university,
            isAvailable: profile?.isAvailable ?? true,
            quietHours: profile?.quietHours,
          } satisfies Relok8User;
        }
        return null;
      }
      default:
        return null;
    }
  },

  async mutation(name: string, args: any = {}): Promise<any> {
    switch (name) {
      case 'leases:create': {
        const user = requireUser();
        const id = `lease_${crypto.randomUUID().slice(0, 8)}`;
        const newLease: ConvexListingDoc = {
          _id: id,
          _creationTime: Date.now(),
          title: args.title,
          address: args.address,
          city: args.city,
          district: args.district || '',
          monthlyRent: args.monthlyRent,
          czynszAdmin: args.czynszAdmin || 0,
          billsIncluded: Boolean(args.billsIncluded || args.billsMode === 'included'),
          billsMode: args.billsMode || 'usage',
          fixedBillsPLN: args.fixedBillsPLN,
          deposit: args.deposit,
          roomType: args.roomType,
          areaM2: args.areaM2,
          floor: args.floor ?? 1,
          occupancyStatus: args.occupancyStatus || 'occupied',
          moveInDate: args.moveInDate,
          leaseEndDate: args.leaseEndDate,
          coordinates: args.coordinates || { lat: 52.2297, lng: 21.0122 },
          currentTenant: args.currentTenant || { name: user.name, status: 'Listing author', avatar: user.avatar || '' },
          isLocked: false,
          amenities: args.amenities || [],
          description: args.description || '',
          images: args.images?.length ? args.images : ['/images/listing_warsaw_center_1790621476399.jpg'],
          isFurnished: Boolean(args.isFurnished),
          flatmatesCount: args.flatmatesCount || 0,
          distanceToCampus: args.distanceToCampus || '',
          meldunekAllowed: Boolean(args.meldunekAllowed),
          landlordName: args.landlordName || 'Property owner',
          landlordContactEmail: args.landlordContactEmail,
          status: 'AVAILABLE',
          ...( {
            ownerId: user.id,
            landlordContactPhone: args.landlordContactPhone,
            landlordEmailPending: args.landlordEmailPending,
            advertisingPermission: false,
          } as any ),
        };
        state.leases = [newLease, ...state.leases];
        state.notifications.unshift({
          id: `notif_${crypto.randomUUID().slice(0, 8)}`,
          userId: user.id,
          type: 'system',
          placeId: id,
          body: `Your listing "${args.title}" is now live in ${args.city}.`,
          createdAt: Date.now(),
        });
        saveAndNotify();
        return id;
      }
      case 'leases:deleteLease': {
        requireUser();
        const exists = state.leases.some((l) => l._id === args.id);
        state.leases = state.leases.filter((l) => l._id !== args.id);
        saveAndNotify();
        return { success: exists, message: exists ? undefined : 'Not found' };
      }
      case 'leases:reserve': {
        const user = requireUser();
        const lease = state.leases.find((l) => l._id === args.leaseId);
        if (!lease) throw new Error('Listing not found');
        const lockedUntil = Date.now() + 15 * 60 * 1000;
        lease.isLocked = true;
        lease.lockedUntil = lockedUntil;
        lease.lockedByUserId = user.id;
        lease.reservedByName = user.name;
        lease.status = 'PENDING_HOLD';
        saveAndNotify();
        return { success: true, lockedUntil, leaseId: lease._id };
      }
      case 'leases:release': {
        requireUser();
        const lease = state.leases.find((l) => l._id === args.leaseId);
        if (!lease) return false;
        lease.isLocked = false;
        lease.lockedUntil = undefined;
        lease.lockedByUserId = undefined;
        lease.reservedByName = undefined;
        lease.status = 'AVAILABLE';
        saveAndNotify();
        return true;
      }
      case 'profiles:upsertProfile': {
        const user = requireUser();
        const existing = state.profiles[user.id] || {
          userId: user.id,
          fullName: user.name,
          email: user.email,
          role: user.role,
          isVerified: user.isVerified,
          isAvailable: true,
        };
        state.profiles[user.id] = {
          ...existing,
          fullName: args.fullName || existing.fullName,
          phoneNumber: args.phoneNumber ?? existing.phoneNumber,
          university: args.university ?? existing.university,
        };
        saveAndNotify();
        return { success: true };
      }
      case 'favorites:addFavorite': {
        const user = requireUser();
        const current = state.favorites[user.id] || [];
        if (!current.includes(args.listingId)) {
          state.favorites[user.id] = [...current, args.listingId];
          saveAndNotify();
        }
        return { success: true };
      }
      case 'favorites:removeFavorite': {
        const user = requireUser();
        const current = state.favorites[user.id] || [];
        state.favorites[user.id] = current.filter((id) => id !== args.listingId);
        saveAndNotify();
        return { success: true };
      }
      case 'workflow:request': {
        const user = requireUser();
        const now = Date.now();
        const id = `app_${crypto.randomUUID().slice(0, 8)}`;
        state.applications.push({
          id,
          listingId: args.listingId,
          applicantId: user.id,
          name: user.name,
          message: args.message || 'Takeover request submitted.',
          status: 'requested',
          createdAt: now,
          updatedAt: now,
          expiresAt: now + 7 * 86400_000,
          confirmations: {},
        });
        state.notifications.unshift({
          id: `notif_${crypto.randomUUID().slice(0, 8)}`,
          userId: user.id,
          type: 'exit_request',
          placeId: args.listingId,
          body: `Takeover request sent for listing ${args.listingId}.`,
          createdAt: now,
        });
        saveAndNotify();
        return { id, status: 'requested' };
      }
      case 'workflow:decide': {
        requireUser();
        const app = state.applications.find((a) => a.id === args.applicationId);
        if (app) {
          app.status = args.decision === 'approve' ? 'approved' : args.decision === 'decline' ? 'declined' : args.decision;
          app.reason = args.reason;
          app.updatedAt = Date.now();
          saveAndNotify();
        }
        return { success: true };
      }
      case 'workflow:confirm': {
        requireUser();
        const app = state.applications.find((a) => a.id === args.applicationId);
        if (app) {
          app.confirmations[args.step] = app.confirmations[args.step] || {};
          app.confirmations[args.step].applicant = { confirmed: Boolean(args.confirmed), at: Date.now() };
          app.updatedAt = Date.now();
          saveAndNotify();
        }
        return { success: true };
      }
      case 'workflow:publication': {
        requireUser();
        const lease = state.leases.find((l) => l._id === args.listingId);
        if (lease) {
          lease.status = args.published ? 'AVAILABLE' : 'PAUSED';
          saveAndNotify();
        }
        return { success: true };
      }
      case 'workflow:permission': {
        requireUser();
        const lease = state.leases.find((l) => l._id === args.listingId) as any;
        if (lease) {
          lease.advertisingPermission = Boolean(args.approved);
          saveAndNotify();
        }
        return { success: true };
      }
      case 'workflow:report': {
        const user = requireUser();
        const id = `RPT-${Math.floor(10000 + Math.random() * 90000)}`;
        state.reports.unshift({
          id,
          userId: user.id,
          listingId: args.listingId,
          reason: args.reason,
          status: 'received',
          createdAt: Date.now(),
        });
        saveAndNotify();
        return id;
      }
      case 'onloSessions:rateRun': {
        return { success: true };
      }
      case 'onloSessions:updatePreferences': {
        const user = requireUser();
        state.onloPreferences[user.id] = {
          memoryEnabled: Boolean(args.memoryEnabled),
          locale: args.locale === 'pl' ? 'pl' : 'en',
        };
        saveAndNotify();
        return state.onloPreferences[user.id];
      }
      case 'onloSessions:deleteSession': {
        if (args.sessionId) delete state.onloSessions[args.sessionId];
        saveAndNotify();
        return { success: true };
      }
      case 'whatsapp:configurePreferences': {
        const user = requireUser();
        const phone = args.phoneE164 || state.whatsappPreferences[user.id]?.phoneE164 || '+48123456789';
        const maskedPhone = `${phone.slice(0, 4)}•••${phone.slice(-3)}`;
        state.whatsappPreferences[user.id] = {
          id: `wa_${user.id}`,
          phoneE164: phone,
          maskedPhone,
          cities: args.cities || [],
          roomTypes: args.roomTypes || [],
          maxMonthlyRent: args.maxMonthlyRent,
          locale: args.locale === 'pl' ? 'pl' : 'en',
          sendHourLocal: args.sendHourLocal ?? 8,
          dailyDigestEnabled: args.dailyDigestEnabled ?? true,
          messageNotificationsEnabled: args.messageNotificationsEnabled ?? false,
          timeZone: 'Europe/Warsaw',
          active: true,
          consentedAt: Date.now(),
        };
        saveAndNotify();
        return { id: `wa_${user.id}`, active: true, maskedPhone };
      }
      case 'whatsapp:pausePreferences': {
        const user = requireUser();
        if (state.whatsappPreferences[user.id]) {
          state.whatsappPreferences[user.id].active = false;
          saveAndNotify();
        }
        return { success: true };
      }
      case 'emailPreferences:updateMine': {
        const user = requireUser();
        state.emailPreferences[user.id] = {
          email: user.email,
          unreadMessages: Boolean(args.unreadMessages),
          listingReminders: Boolean(args.listingReminders),
          weeklyDigest: Boolean(args.weeklyDigest),
          marketingConsent: Boolean(args.marketingConsent),
          digestCities: args.digestCities || [],
          digestRoomTypes: args.digestRoomTypes || [],
          digestMaxMonthlyRent: args.digestMaxMonthlyRent,
        };
        saveAndNotify();
        return state.emailPreferences[user.id];
      }
      case 'uploads:generateUploadUrl': {
        requireUser();
        const storageId = `storage_${crypto.randomUUID().slice(0, 10)}`;
        return `mock://upload/${storageId}`;
      }
      case 'uploads:claim': {
        requireUser();
        return state.uploads[args.storageId] || '/images/listing_warsaw_center_1790621476399.jpg';
      }
      case 'domain:write': {
        const user = requireUser();
        const op = args.operation;
        const input = args.input || {};
        const now = Date.now();
        if (op === 'createThread') {
          let thread = state.threads.find((t) => t.placeId === input.placeId && t.prospectId === user.id);
          if (!thread) {
            const created: Thread = {
              id: `thr_${crypto.randomUUID().slice(0, 8)}`,
              placeId: input.placeId,
              prospectId: user.id,
              prospectName: user.name,
              status: 'open',
              handledBy: 'tenant',
              unreadFor: [],
              lastMessageAt: now,
            };
            state.threads.unshift(created);
            thread = created;
            saveAndNotify();
          }
          return thread;
        }
        if (op === 'sendMessage') {
          const msg: Message = {
            id: `msg_${crypto.randomUUID().slice(0, 8)}`,
            threadId: input.threadId,
            authorId: user.id,
            authorName: user.name,
            authorType: 'prospect',
            body: input.body,
            createdAt: now,
          };
          state.messages.push(msg);
          const thread = state.threads.find((t) => t.id === input.threadId);
          if (thread) thread.lastMessageAt = now;
          saveAndNotify();
          return { message: msg, thread };
        }
        if (op === 'markThreadRead') {
          const thread = state.threads.find((t) => t.id === input.threadId);
          if (thread?.unreadFor) {
            thread.unreadFor = thread.unreadFor.filter((id) => id !== user.id);
            saveAndNotify();
          }
          return { success: true };
        }
        if (op === 'takeover') {
          const thread = state.threads.find((t) => t.id === input.threadId);
          if (thread) {
            thread.handledBy = 'tenant';
            thread.status = 'open';
            saveAndNotify();
          }
          return thread;
        }
        if (op === 'hideThread') {
          state.hiddenThreads[user.id] = [...(state.hiddenThreads[user.id] || []), input.threadId];
          saveAndNotify();
          return state.threads.find((t) => t.id === input.threadId);
        }
        if (op === 'restoreThread') {
          state.hiddenThreads[user.id] = (state.hiddenThreads[user.id] || []).filter((id) => id !== input.threadId);
          saveAndNotify();
          return state.threads.find((t) => t.id === input.threadId);
        }
        if (op === 'hideMessage') {
          state.hiddenMessages[user.id] = [...(state.hiddenMessages[user.id] || []), input.messageId];
          saveAndNotify();
          return state.messages.find((m) => m.id === input.messageId);
        }
        if (op === 'restoreMessage') {
          state.hiddenMessages[user.id] = (state.hiddenMessages[user.id] || []).filter((id) => id !== input.messageId);
          saveAndNotify();
          return state.messages.find((m) => m.id === input.messageId);
        }
        if (op === 'roomMessage') {
          const msg: Message = {
            id: `rmsg_${crypto.randomUUID().slice(0, 8)}`,
            threadId: String(input.placeId || ''),
            authorId: user.id,
            authorName: user.name,
            authorType: user.role === 'landlord' ? 'landlord' : 'tenant',
            body: input.body,
            createdAt: now,
          };
          state.roomMessages[input.placeId] = [...(state.roomMessages[input.placeId] || []), msg];
          saveAndNotify();
          return msg;
        }
        if (op === 'markRoomRead') return { success: true };
        if (op === 'markRead') {
          const notif = state.notifications.find((n) => n.id === input.id);
          if (notif) {
            notif.readAt = now;
            saveAndNotify();
          }
          return { success: true };
        }
        if (op === 'hideNotification') {
          state.hiddenNotifications[user.id] = [...(state.hiddenNotifications[user.id] || []), input.id];
          saveAndNotify();
          return state.notifications.find((n) => n.id === input.id);
        }
        if (op === 'restoreNotification') {
          state.hiddenNotifications[user.id] = (state.hiddenNotifications[user.id] || []).filter((id) => id !== input.id);
          saveAndNotify();
          return state.notifications.find((n) => n.id === input.id);
        }
        if (op === 'availability') {
          if (state.profiles[user.id]) {
            state.profiles[user.id].isAvailable = Boolean(input.isAvailable);
            if (input.quietHours) state.profiles[user.id].quietHours = input.quietHours;
            saveAndNotify();
          }
          return {
            id: user.id,
            name: user.name,
            email: user.email,
            role: user.role,
            isAvailable: Boolean(input.isAvailable),
            quietHours: input.quietHours,
          };
        }
        if (op === 'updatePlace') {
          const lease = state.leases.find((l) => l._id === input.placeId);
          if (lease && input.updates) {
            if (typeof input.updates.rentPLN === 'number') lease.monthlyRent = input.updates.rentPLN;
            if (typeof input.updates.czynszPLN === 'number') lease.czynszAdmin = input.updates.czynszPLN;
            if (typeof input.updates.depositPLN === 'number') lease.deposit = input.updates.depositPLN;
            if (input.updates.occupancyStatus) lease.occupancyStatus = input.updates.occupancyStatus;
            if (input.updates.availableFrom) lease.moveInDate = input.updates.availableFrom;
            if (input.updates.leaseEndDate) lease.leaseEndDate = input.updates.leaseEndDate;
            if (typeof input.updates.rules === 'string') lease.description = input.updates.rules;
            saveAndNotify();
          }
          return { success: true };
        }
        if (op === 'invitation') {
          return { token: `inv_${crypto.randomUUID().slice(0, 12)}` };
        }
        return { success: true };
      }
      default:
        return { success: true };
    }
  },

  async action(name: string, args: any = {}): Promise<any> {
    switch (name) {
      case 'services:translatePublicListings': {
        return {};
      }
      case 'services:translateBatch': {
        return Array.isArray(args.texts) ? args.texts : [];
      }
      case 'services:helper': {
        return args.text || '';
      }
      case 'services:contact': {
        return { ticketId: `R8-${Math.floor(10000 + Math.random() * 90000)}`, sent: true };
      }
      case 'services:ask': {
        const user = requireUser();
        const sessionId = args.sessionId || `sess_${crypto.randomUUID().slice(0, 8)}`;
        const locale = args.locale === 'pl' ? 'pl' : 'en';
        const reply = buildOnloAnswer(args.question || '', locale);
        const runId = `run_${crypto.randomUUID().slice(0, 8)}`;
        const session = state.onloSessions[sessionId] || { id: sessionId, userId: user.id, messages: [] };
        session.messages.push(
          { _id: `m_${crypto.randomUUID().slice(0, 8)}`, role: 'user', content: args.question || '', createdAt: Date.now() },
          { _id: `m_${crypto.randomUUID().slice(0, 8)}`, role: 'onlo', content: reply.answer, createdAt: Date.now(), sources: reply.sources, runId },
        );
        state.onloSessions[sessionId] = session;
        saveAndNotify();
        return { sessionId, runId, ...reply };
      }
      case 'aiMessages:generateAIProxyResponse': {
        requireUser();
        const listing = state.leases.find((l) => l._id === args.listingId);
        const locale = args.locale === 'pl' ? 'pl' : 'en';
        const reply = buildOnloAnswer(args.userPrompt || '', locale, listing);
        const now = Date.now();
        state.aiMessages.push(
          { _id: `aim_${crypto.randomUUID().slice(0, 8)}`, _creationTime: now, timestamp: now, listingId: args.listingId, sender: 'user', content: args.userPrompt },
          { _id: `aim_${crypto.randomUUID().slice(0, 8)}`, _creationTime: now + 1, timestamp: now + 1, listingId: args.listingId, sender: 'ai', content: reply.answer, sources: reply.sources, confidence: reply.confidence },
        );
        saveAndNotify();
        return { replyText: reply.answer, sources: reply.sources, assistant: { confidence: reply.confidence } };
      }
      case 'services:threadAssistant': {
        const locale = args.locale === 'pl' ? 'pl' : 'en';
        const thread = state.threads.find((t) => t.id === args.threadId);
        const content = locale === 'pl'
          ? 'Dzień dobry! Tak, mieszkanie jest dostępne. Czy możemy umówić się na obejrzenie w tym tygodniu i potwierdzić datę przejęcia?'
          : 'Hi! Thanks for reaching out — the room is available for a landlord-approved takeover. Would you like to schedule a viewing this week and confirm your preferred move-in date?';
        return { draft: { id: `draft_${Date.now()}`, content }, thread };
      }
      case 'emailPreferences:syncAccountVerified': {
        return { synced: true };
      }
      case 'emailPreferences:getPublic': {
        return null;
      }
      case 'emailPreferences:updatePublic': {
        return null;
      }
      case 'workflow:invitationPreviewVerified': {
        const lease = state.leases[0];
        return lease ? { title: lease.title, address: lease.address, city: lease.city } : { error: 'Invitation not found.' };
      }
      case 'domain:acceptInvitationVerified': {
        return { success: true };
      }
      default:
        return {};
    }
  },

  saveUploadedPhoto(storageId: string, dataUrl: string) {
    state.uploads[storageId] = dataUrl;
    saveAndNotify();
  },
};
