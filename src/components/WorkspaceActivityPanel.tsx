import { ArrowRight, Check, Clock3, MessageCircle, UserRound } from 'lucide-react';
import type { SupportedLocale } from '../utils/formatters';
import './workspace-activity.css';

export type WorkspaceActivityEntry = {
  type: string;
  role?: 'applicant' | 'tenant' | 'landlord';
  step?: 'documents' | 'deposit' | 'keys';
  confirmed?: boolean;
  createdAt: number;
};

export type WorkspaceActivityApplication = {
  id: string;
  applicantId?: string;
  threadId?: string;
  name?: string;
  status: string;
  nextAction?: string;
  updatedAt?: number;
  timeline?: WorkspaceActivityEntry[];
};

/** Messages uses a property room for landlords and a request thread for tenants. */
export function activityMessageParams(role: 'tenant' | 'landlord', item: WorkspaceActivityItem, application: WorkspaceActivityApplication): Record<string, string> {
  const request = application.id;
  if (role === 'landlord') return { workspace: role, place: item.id, request };
  return { workspace: role, thread: application.threadId || `${item.id}:${application.applicantId || ''}`, request };
}

export type WorkspaceActivityItem = {
  id: string;
  title?: string;
  city?: string;
  owner?: boolean;
  landlord?: boolean;
  applications?: WorkspaceActivityApplication[];
};

type Props = {
  locale: SupportedLocale;
  role: 'tenant' | 'landlord';
  items?: WorkspaceActivityItem[];
  loading?: boolean;
  onOpen: (item: WorkspaceActivityItem, application?: WorkspaceActivityApplication) => void;
};

const actionable = new Set([
  'review_request',
  'confirm_terms',
  'connect_landlord',
  'update_listing',
  'confirm_documents',
  'confirm_deposit',
  'confirm_keys',
]);

function dateLabel(timestamp: number | undefined, locale: SupportedLocale) {
  if (!timestamp) return '';
  return new Intl.DateTimeFormat(locale === 'pl' ? 'pl-PL' : 'en-GB', {
    day: 'numeric',
    month: 'short',
  }).format(new Date(timestamp));
}

function copy(locale: SupportedLocale, action: string | undefined) {
  const en: Record<string, string> = {
    review_request: 'Review takeover request',
    confirm_terms: 'Review updated terms',
    connect_landlord: 'Connect your landlord',
    update_listing: 'Update and publish your listing',
    confirm_documents: 'Confirm the signed agreement',
    confirm_deposit: 'Confirm the deposit arrangements',
    confirm_keys: 'Confirm inspection and keys',
    wait_for_listing: 'Waiting for the listing to reopen',
    wait_for_terms: 'Waiting for terms confirmation',
    wait_for_landlord: 'Waiting for the landlord',
    wait_for_participants: 'Waiting for the other participants',
    complete: 'Handover complete',
    closed: 'No further action',
  };
  const pl: Record<string, string> = {
    review_request: 'Sprawdź wniosek o przejęcie',
    confirm_terms: 'Sprawdź zaktualizowane warunki',
    connect_landlord: 'Połącz się z właścicielem',
    update_listing: 'Zaktualizuj i opublikuj ogłoszenie',
    confirm_documents: 'Potwierdź podpisaną umowę',
    confirm_deposit: 'Potwierdź ustalenia dotyczące kaucji',
    confirm_keys: 'Potwierdź odbiór i klucze',
    wait_for_listing: 'Oczekiwanie na ponowne otwarcie ogłoszenia',
    wait_for_terms: 'Oczekiwanie na potwierdzenie warunków',
    wait_for_landlord: 'Oczekiwanie na właściciela',
    wait_for_participants: 'Oczekiwanie na pozostałych uczestników',
    complete: 'Przekazanie zakończone',
    closed: 'Brak dalszych działań',
  };
  return (locale === 'pl' ? pl : en)[action || ''] || (locale === 'pl' ? 'Sprawdź aktualny etap' : 'Review the current step');
}

function eventCopy(locale: SupportedLocale, entry: WorkspaceActivityEntry) {
  const role = entry.role === 'landlord'
    ? (locale === 'pl' ? 'Właściciel' : 'Landlord')
    : entry.role === 'tenant'
      ? (locale === 'pl' ? 'Najemca' : 'Tenant')
      : (locale === 'pl' ? 'Kandydat' : 'Applicant');
  const events: Record<string, [string, string]> = {
    requested: ['Request sent', 'Wniosek wysłany'],
    approved: ['Request approved', 'Wniosek zatwierdzony'],
    declined: ['Request declined', 'Wniosek odrzucony'],
    withdrawn: ['Request withdrawn', 'Wniosek wycofany'],
    cancelled: ['Approval cancelled', 'Zatwierdzenie anulowane'],
    expired: ['Request expired', 'Wniosek wygasł'],
    completed: ['Handover completed', 'Przekazanie zakończone'],
    terms_confirmed: ['Terms confirmed', 'Warunki potwierdzone'],
    confirmation_updated: [
      `${entry.step === 'documents' ? 'Agreement' : entry.step === 'deposit' ? 'Deposit' : 'Keys'} ${entry.confirmed ? 'confirmed' : 'confirmation removed'}`,
      `${entry.step === 'documents' ? 'Umowa' : entry.step === 'deposit' ? 'Kaucja' : 'Klucze'} ${entry.confirmed ? 'potwierdzone' : '— potwierdzenie cofnięte'}`,
    ],
  };
  const label = events[entry.type] || [entry.type, entry.type];
  return `${role} · ${locale === 'pl' ? label[1] : label[0]}`;
}

export function WorkspaceActivityPanel({ locale, role, items = [], loading = false, onOpen }: Props) {
  const say = (en: string, po: string) => locale === 'pl' ? po : en;
  const rows = items.flatMap(item => (item.applications || [])
    .filter(application => application.nextAction && actionable.has(application.nextAction))
    .map(application => ({ item, application }))
  ).sort((a, b) => (b.application.updatedAt || 0) - (a.application.updatedAt || 0)).slice(0, 4);

  return <section className="r8-workspace-activity" aria-labelledby="workspace-activity-title">
    <div className="r8-workspace-activity__header">
      <div>
        <p className="r8-workspace-activity__eyebrow">{say('Workflow', 'Przebieg')}</p>
        <h2 id="workspace-activity-title">{say('Next steps', 'Następne kroki')}</h2>
        <p>{role === 'landlord'
          ? say('Keep every takeover moving from one queue.', 'Prowadź każde przejęcie z jednej kolejki.')
          : say('Your active handovers and tenancy actions.', 'Twoje aktywne przejęcia i sprawy najmu.')}</p>
      </div>
      <Clock3 aria-hidden="true" />
    </div>
    {loading ? <p className="r8-workspace-activity__empty" role="status">{say('Loading your workflow…', 'Ładowanie przebiegu…')}</p> : rows.length === 0 ?
      <div className="r8-workspace-activity__empty"><Check aria-hidden="true" /><span>{say('No handover steps need your action.', 'Brak kroków przekazania wymagających działania.')}</span></div> :
      <div className="r8-workspace-activity__list">
        {rows.map(({ item, application }) => {
          const events = (application.timeline || []).slice(-3).reverse();
          return <article className="r8-workspace-activity__item" key={`${item.id}:${application.id}`}>
            <div className="r8-workspace-activity__item-main">
              <span className="r8-workspace-activity__icon"><MessageCircle aria-hidden="true" /></span>
              <div>
                <p className="r8-workspace-activity__property">{item.title || (locale === 'pl' ? 'Lokal' : 'Property')}{item.city ? ` · ${item.city}` : ''}</p>
                <h3>{copy(locale, application.nextAction)}</h3>
                <p className="r8-workspace-activity__person"><UserRound aria-hidden="true" />{application.name || say('Takeover request', 'Wniosek o przejęcie')}</p>
              </div>
            </div>
            <div className="r8-workspace-activity__history" aria-label={say('Recent activity', 'Ostatnia aktywność')}>
              {events.map((entry, index) => <span key={`${entry.type}:${entry.createdAt}:${index}`}>
                <i aria-hidden="true" />{eventCopy(locale, entry)}<time>{dateLabel(entry.createdAt, locale)}</time>
              </span>)}
            </div>
            <button type="button" className="r8-workspace-activity__open" onClick={() => onOpen(item, application)}>
              {application.nextAction === 'connect_landlord' ? say('Manage landlord', 'Zarządzaj właścicielem') :
                application.nextAction === 'update_listing' ? say('Manage listing', 'Zarządzaj ogłoszeniem') :
                  say('Open in Messages', 'Otwórz w Wiadomościach')}<ArrowRight aria-hidden="true" />
            </button>
          </article>;
        })}
      </div>}
  </section>;
}
