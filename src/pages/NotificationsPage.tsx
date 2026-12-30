import { navigateTo } from '../utils/router';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  CheckCircle2,
  Clock3,
  FileText,
  Heart,
  Home,
  Mail,
  MessageSquare,
  Settings2,
  Share2,
} from 'lucide-react';
import { useConvexAuth, useMutation, useQuery } from 'convex/react';
import { api } from '../../convex/_generated/api';
import { SwipeToDelete } from '../components/SwipeToDelete';
import { UndoAction, UndoToast } from '../components/UndoToast';
import {
  Badge,
  Button,
  Checkbox,
  Dialog,
  EmptyState,
  FormField,
  IconButton,
  Input,
  Select,
  StatusMessage,
  Surface,
} from '../components/ui';
import { ENABLED_CITIES } from '../data/cities';
import { getNotifications, hideNotification, markNotificationRead, restoreNotification } from '../lib/api';
import { Notification } from '../types/relok8';
import { SupportedLocale } from '../utils/formatters';
import '../styles/workspace-refresh.css';

interface NotificationsPageProps {
  onBack: () => void;
  locale?: SupportedLocale;
  onOpenListing?: (id: string) => void;
  onRequireLogin?: () => void;
  currentUser?: { id?: string; name?: string; email?: string; role?: string } | null;
}

type NotificationCategory = 'all' | 'saved' | 'inquiries' | 'approvals';

export const NotificationsPage: React.FC<NotificationsPageProps> = ({
  onBack,
  locale = 'en',
  onOpenListing,
  onRequireLogin,
}) => {
  const workspaceRole = new URLSearchParams(window.location.search).get('workspace') === 'landlord' ? 'landlord' : 'tenant';
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [activeFilter, setActiveFilter] = useState<NotificationCategory>('all');
  const [markingAll, setMarkingAll] = useState(false);
  const [activityError, setActivityError] = useState('');
  const [undoAction, setUndoAction] = useState<UndoAction | null>(null);
  const clearUndo = useCallback(() => setUndoAction(null), []);
  useEffect(() => {
    setActiveFilter('all');
    setPreferencesOpen(false);
  }, [workspaceRole]);

  const { isAuthenticated, isLoading } = useConvexAuth();
  const workspaceAccess = useQuery(api.workflow.workspaceAccess, isAuthenticated && workspaceRole === 'landlord' ? {} : 'skip');
  const roleAllowed = workspaceRole === 'tenant' || workspaceAccess?.landlord === true;
  const whatsappPreferences = useQuery(api.whatsapp.getPreferences, isAuthenticated && workspaceRole === 'tenant' ? {} : 'skip');
  const recentWhatsappDeliveries = useQuery(api.whatsapp.getRecentDeliveries, isAuthenticated && workspaceRole === 'tenant' ? {} : 'skip');
  const configureWhatsapp = useMutation(api.whatsapp.configurePreferences);
  const pauseWhatsapp = useMutation(api.whatsapp.pausePreferences);
  const emailPreferences = useQuery((api as any).emailPreferences.getMine, isAuthenticated && workspaceRole === 'tenant' ? {} : 'skip') as any;
  const updateEmailPreferences = useMutation((api as any).emailPreferences.updateMine);
  const [whatsappPhone, setWhatsappPhone] = useState('');
  const [whatsappCity, setWhatsappCity] = useState('All Poland');
  const [whatsappRoomType, setWhatsappRoomType] = useState('All room types');
  const [whatsappMaxRent, setWhatsappMaxRent] = useState('');
  const [whatsappHour, setWhatsappHour] = useState('8');
  const [whatsappConsent, setWhatsappConsent] = useState(false);
  const [whatsappDigestEnabled, setWhatsappDigestEnabled] = useState(true);
  const [whatsappMessagesEnabled, setWhatsappMessagesEnabled] = useState(false);
  const [whatsappSaving, setWhatsappSaving] = useState(false);
  const [whatsappStatus, setWhatsappStatus] = useState<{ kind: 'success' | 'error'; message: string } | null>(null);
  const [emailUnread, setEmailUnread] = useState(true);
  const [emailListingReminders, setEmailListingReminders] = useState(true);
  const [emailDigest, setEmailDigest] = useState(false);
  const [emailConsent, setEmailConsent] = useState(false);
  const [emailCity, setEmailCity] = useState('');
  const [emailMaxRent, setEmailMaxRent] = useState('');
  const [emailSaving, setEmailSaving] = useState(false);
  const [emailStatus, setEmailStatus] = useState<string | null>(null);

  useEffect(() => {
    if (!whatsappPreferences) return;
    setWhatsappCity(whatsappPreferences.cities[0] || 'All Poland');
    setWhatsappRoomType(whatsappPreferences.roomTypes[0] || 'All room types');
    setWhatsappMaxRent(whatsappPreferences.maxMonthlyRent ? String(whatsappPreferences.maxMonthlyRent) : '');
    setWhatsappHour(String(whatsappPreferences.sendHourLocal));
    setWhatsappConsent(whatsappPreferences.active);
    setWhatsappDigestEnabled(whatsappPreferences.dailyDigestEnabled !== false);
    setWhatsappMessagesEnabled(whatsappPreferences.messageNotificationsEnabled === true);
  }, [whatsappPreferences]);

  useEffect(() => {
    if (!emailPreferences) return;
    setEmailUnread(emailPreferences.unreadMessages);
    setEmailListingReminders(emailPreferences.listingReminders);
    setEmailDigest(emailPreferences.weeklyDigest);
    setEmailConsent(emailPreferences.marketingConsent);
    setEmailCity(emailPreferences.digestCities[0] || '');
    setEmailMaxRent(emailPreferences.digestMaxMonthlyRent ? String(emailPreferences.digestMaxMonthlyRent) : '');
  }, [emailPreferences]);

  const handleEmailSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isAuthenticated) {
      setPreferencesOpen(false);
      onRequireLogin?.();
      return;
    }
    setEmailSaving(true);
    setEmailStatus(null);
    try {
      await updateEmailPreferences({
        locale: locale === 'pl' ? 'pl' : 'en',
        unreadMessages: emailUnread,
        listingReminders: emailListingReminders,
        weeklyDigest: emailDigest && emailConsent,
        marketingConsent: emailConsent,
        digestCities: emailCity ? [emailCity] : [],
        digestRoomTypes: [],
        digestMaxMonthlyRent: emailMaxRent ? Number(emailMaxRent) : undefined,
      });
      setEmailStatus(locale === 'pl' ? 'Ustawienia e-mail zapisane.' : 'Email preferences saved.');
    } catch (error) {
      setEmailStatus(
        error instanceof Error ? error.message : locale === 'pl' ? 'Nie udało się zapisać ustawień.' : 'Could not save email preferences.',
      );
    } finally {
      setEmailSaving(false);
    }
  };

  const handleWhatsappSave = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!isAuthenticated) {
      setPreferencesOpen(false);
      onRequireLogin?.();
      return;
    }
    setWhatsappSaving(true);
    setWhatsappStatus(null);
    try {
      const maxMonthlyRent = whatsappMaxRent.trim() ? Number(whatsappMaxRent) : undefined;
      await configureWhatsapp({
        phoneE164: whatsappPhone.trim() || undefined,
        cities: whatsappCity === 'All Poland' ? [] : [whatsappCity],
        roomTypes: whatsappRoomType === 'All room types' ? [] : [whatsappRoomType],
        maxMonthlyRent,
        locale: locale === 'pl' ? 'pl' : 'en',
        sendHourLocal: Number(whatsappHour),
        consent: whatsappConsent,
        dailyDigestEnabled: whatsappDigestEnabled,
        messageNotificationsEnabled: whatsappMessagesEnabled,
      });
      setWhatsappPhone('');
      setWhatsappStatus({
        kind: 'success',
        message: locale === 'pl' ? 'Zapisano wybrane powiadomienia WhatsApp.' : 'Your WhatsApp notification choices are saved.',
      });
    } catch (error) {
      setWhatsappStatus({
        kind: 'error',
        message: error instanceof Error ? error.message : locale === 'pl' ? 'Nie udało się zapisać alertu.' : 'Could not save the alert.',
      });
    } finally {
      setWhatsappSaving(false);
    }
  };

  const handleWhatsappPause = async () => {
    setWhatsappSaving(true);
    setWhatsappStatus(null);
    try {
      await pauseWhatsapp({});
      setWhatsappConsent(false);
      setWhatsappStatus({
        kind: 'success',
        message: locale === 'pl' ? 'Alerty WhatsApp zostały wstrzymane.' : 'WhatsApp alerts are paused.',
      });
    } catch (error) {
      setWhatsappStatus({ kind: 'error', message: error instanceof Error ? error.message : 'Could not pause alerts.' });
    } finally {
      setWhatsappSaving(false);
    }
  };

  useEffect(() => {
    setNotifications([]);
    if (!isAuthenticated || !roleAllowed) return;
    let active = true;
    const refresh = async () => {
      try {
        const notifs = await getNotifications(workspaceRole);
        if (active) setNotifications([...notifs].sort((a, b) => b.createdAt - a.createdAt));
      } catch (e) {
        // Keep the last known stream visible during a transient network failure.
        console.warn('Failed to load notifications:', e);
      }
    };
    void refresh();
    const timer = window.setInterval(() => void refresh(), 8_000);
    const handleNotificationEvent = () => void refresh();
    window.addEventListener('relok8:notifications', handleNotificationEvent);
    return () => {
      active = false;
      window.clearInterval(timer);
      window.removeEventListener('relok8:notifications', handleNotificationEvent);
    };
  }, [isAuthenticated, workspaceRole, roleAllowed]);

  const handleMarkAsRead = async (id: string) => {
    try {
      await markNotificationRead(id);
      setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, readAt: Date.now() } : n)));
      setActivityError('');
    } catch {
      setActivityError(locale === 'pl' ? 'Nie udało się oznaczyć powiadomienia jako przeczytanego.' : 'Could not mark the notification as read. Try again.');
    }
  };

  const handleMarkAllAsRead = async () => {
    if (markingAll) return;
    const unread = notifications.filter((n) => !n.readAt);
    setMarkingAll(true);
    setActivityError('');
    try {
      const results = await Promise.allSettled(unread.map((n) => markNotificationRead(n.id)));
      const completed = new Set(unread.filter((_, index) => results[index].status === 'fulfilled').map((n) => n.id));
      setNotifications((prev) => prev.map((n) => completed.has(n.id) ? { ...n, readAt: Date.now() } : n));
      if (results.some((result) => result.status === 'rejected')) {
        setActivityError(locale === 'pl' ? 'Niektórych powiadomień nie udało się oznaczyć. Spróbuj ponownie.' : 'Some notifications could not be marked as read. Try again.');
      }
    } finally {
      setMarkingAll(false);
    }
  };

  const handleDelete = async (notification: Notification) => {
    const snapshot = notifications;
    setNotifications((current) => current.filter((item) => item.id !== notification.id));
    try {
      await hideNotification(notification.id);
      setUndoAction({
        id: `notification:${notification.id}`,
        message: locale === 'pl' ? 'Powiadomienie zostało usunięte.' : 'Notification deleted.',
        onUndo: async () => {
          await restoreNotification(notification.id);
          setNotifications((current) =>
            [...current.filter((item) => item.id !== notification.id), notification].sort((a, b) => b.createdAt - a.createdAt),
          );
        },
      });
    } catch {
      setNotifications(snapshot);
    }
  };

  const filteredNotifications = useMemo(() => {
    return notifications.filter((n) => {
      if (activeFilter === 'all') return true;
      if (activeFilter === 'saved') {
        return n.type === 'saved_available' || (n.body && n.body.toLowerCase().includes('saved'));
      }
      if (activeFilter === 'inquiries') {
        return n.type === 'message' || (n.body && n.body.toLowerCase().includes('inquiry'));
      }
      if (activeFilter === 'approvals') {
        return n.type === 'exit_request' || (n.body && (n.body.toLowerCase().includes('consent') || n.body.toLowerCase().includes('approved')));
      }
      return true;
    });
  }, [notifications, activeFilter]);

  const unreadCount = notifications.filter((n) => !n.readAt).length;

  if (!isLoading && !isAuthenticated) {
    return (
      <main className="min-h-screen bg-[var(--color-bg)] px-4 py-16 text-[var(--color-text)]">
        <Surface padding="lg" elevation="xs" className="mx-auto max-w-lg text-center space-y-4">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[var(--color-secondary)] text-[var(--color-primary)]">
            <Bell className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold">{locale === 'pl' ? 'Powiadomienia' : 'Notifications'}</h1>
          <p className="text-sm leading-relaxed text-[var(--color-text-muted)]">
            {locale === 'pl' ? 'Zaloguj się, aby zobaczyć wiadomości, wnioski i alerty dotyczące lokali.' : 'Sign in to see messages, applications and alerts about your homes.'}
          </p>
          <div className="flex flex-col gap-2 sm:flex-row sm:justify-center">
            <Button variant="primary" onClick={() => onRequireLogin?.()}>{locale === 'pl' ? 'Zaloguj się' : 'Sign in'}</Button>
            <Button variant="secondary" onClick={onBack}>{locale === 'pl' ? 'Wróć' : 'Back'}</Button>
          </div>
        </Surface>
      </main>
    );
  }

  if (isAuthenticated && workspaceRole === 'landlord' && workspaceAccess !== undefined && !roleAllowed) {
    return <main className="r8-notifications min-h-screen px-4 py-16"><Surface padding="lg" className="mx-auto max-w-lg space-y-4"><h1 className="text-xl font-bold">{locale === 'pl' ? 'Przestrzeń właściciela' : 'Landlord workspace'}</h1><p className="text-sm text-[var(--color-text-muted)]">{locale === 'pl' ? 'Najpierw skonfiguruj przestrzeń właściciela.' : 'Set up your landlord workspace first.'}</p><Button onClick={() => navigateTo((locale === 'pl' ? '/pl' : '') + '/landlord')}>{locale === 'pl' ? 'Przejdź do lokali' : 'Go to properties'}</Button></Surface></main>;
  }

  return (
    <main className="r8-notifications flex-1 w-full bg-[var(--color-bg)] text-[var(--color-text)] text-left pb-24">
      <div className="max-w-[var(--container-workspace)] mx-auto px-4 sm:px-6 py-6 sm:py-10 space-y-6">
        <Button variant="ghost" size="md" leadingIcon={<ArrowLeft size={18} />} onClick={onBack}>
          {locale === 'pl' ? 'Wróć' : 'Back'}
        </Button>

        <div className="r8-notifications__header flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[var(--color-text)]">
              {locale === 'pl' ? 'Powiadomienia' : 'Notifications'}
            </h1>
            <p className="mt-1.5 text-sm text-[var(--color-text-muted)]">
              {workspaceRole === 'landlord' ? (locale === 'pl' ? 'Aktualizacje Twoich lokali.' : 'Updates from your properties.') : (locale === 'pl' ? 'Aktualizacje Twojego miejsca.' : 'Updates from your place.')}
            </p>
          </div>
          {workspaceRole === 'tenant' && <IconButton
            variant="outline"
            size="md"
            label={locale === 'pl' ? 'Ustawienia powiadomień' : 'Notification settings'}
            onClick={() => setPreferencesOpen(true)}
            className="shrink-0"
          >
            <Settings2 size={20} />
          </IconButton>}
        </div>

        <div className={`grid gap-2 sm:gap-4 ${workspaceRole === 'landlord' ? 'grid-cols-2' : 'grid-cols-3'}`}>
          {[
            { label: locale === 'pl' ? 'Nieprzeczytane' : 'Unread', count: unreadCount, Icon: Bell },
            { label: locale === 'pl' ? 'Wiadomości' : 'Messages', count: notifications.filter((n) => n.type === 'message').length, Icon: MessageSquare },
            ...(workspaceRole === 'tenant' ? [{ label: locale === 'pl' ? 'Zapisane pokoje' : 'Saved rooms', count: notifications.filter((n) => n.type === 'saved_available').length, Icon: Heart }] : []),
          ].map(({ label, count, Icon }) => (
            <Surface key={label} padding="sm" elevation="xs" className="min-w-0 sm:p-5">
              <Icon size={20} className="text-[var(--color-primary)]" aria-hidden="true" />
              <div className="mt-3 text-2xl font-bold tnum text-[var(--color-text)]">{count}</div>
              <div className="text-xs sm:text-sm text-[var(--color-text-muted)] break-words">{label}</div>
            </Surface>
          ))}
        </div>

        <section aria-label={locale === 'pl' ? 'Aktywność' : 'Activity'} className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-semibold text-[var(--color-text)]">
                {locale === 'pl' ? 'Aktywność' : 'Activity'}
              </h2>
              <p className="mt-1 text-xs text-[var(--color-text-muted)] sm:hidden">
                {locale === 'pl' ? 'Przesuń w lewo, aby wyświetlić opcje.' : 'Swipe left for actions.'}
              </p>
            </div>
            {unreadCount > 0 && (
              <Button variant="ghost" disabled={markingAll} onClick={handleMarkAllAsRead} className="text-[var(--color-primary-text)]">
                {markingAll ? (locale === 'pl' ? 'Oznaczanie…' : 'Marking…') : (locale === 'pl' ? 'Oznacz wszystkie jako przeczytane' : 'Mark all as read')}
              </Button>
            )}
          </div>

          {activityError && <StatusMessage tone="error">{activityError}</StatusMessage>}

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--color-border)] pb-3">
            <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
              {(
                [
                  { id: 'all', label: locale === 'pl' ? 'Wszystkie' : 'All', count: notifications.length },
                  ...(workspaceRole === 'tenant' ? [{ id: 'saved' as const, label: locale === 'pl' ? 'Zapisane pokoje' : 'Saved rooms' }] : []),
                  { id: 'inquiries', label: locale === 'pl' ? 'Zapytania' : 'Inquiries' },
                  { id: 'approvals', label: locale === 'pl' ? 'Zgody i umowy' : 'Approvals' },
                ] as const
              ).map((tab) => {
                const active = activeFilter === tab.id;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setActiveFilter(tab.id)}
                    className={`min-h-11 px-3 py-2 text-sm font-semibold rounded-lg transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] ${
                      active
                        ? 'bg-white text-[var(--color-text)] shadow-2xs'
                        : 'text-[var(--color-text-muted)] hover:text-[var(--color-text)]'
                    }`}
                  >
                    {tab.label}
                    {'count' in tab && tab.count > 0 && (
                      <span className="ml-1.5 text-xs text-[var(--color-text-subtle)] font-normal tnum">
                        ({tab.count})
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            <span className="text-xs text-[var(--color-text-muted)]">
              {unreadCount > 0 ? (
                <span className="font-semibold text-[var(--color-primary-text)] tnum">
                  {unreadCount} {locale === 'pl' ? 'nieprzeczytane' : 'unread'}
                </span>
              ) : (
                locale === 'pl' ? 'Wszystko przeczytane' : 'All caught up'
              )}
            </span>
          </div>

          <div key={activeFilter} className="r8-notifications__results">
          {filteredNotifications.length === 0 ? (
            <EmptyState
              icon={<Bell className="w-6 h-6" />}
              title={locale === 'pl' ? 'Brak powiadomień w tej kategorii' : 'No notifications in this category'}
              description={
                activeFilter === 'saved'
                  ? locale === 'pl'
                    ? 'Zapisz pokój na liście, aby otrzymywać powiadomienia o jego dostępności.'
                    : 'Save rooms to your wishlist to get immediate takeover alerts.'
                  : locale === 'pl'
                    ? 'Wszystkie najnowsze wiadomości i alerty będą widoczne w tym miejscu.'
                    : 'New messages, takeover approvals, and saved room updates will appear here.'
              }
            />
          ) : (
            <Surface padding="none" elevation="xs" className="overflow-hidden divide-y divide-[var(--color-border)]">
              {filteredNotifications.map((n) => {
                const isUnread = !n.readAt;
                return (
                  <SwipeToDelete
                    key={n.id}
                    deleteLabel={locale === 'pl' ? 'Usuń' : 'Delete'}
                    onDelete={() => handleDelete(n)}
                    contentClassName={isUnread ? 'bg-[var(--color-secondary)]' : 'bg-[var(--color-surface)]'}
                  >
                    <div
                      className={`p-4 sm:p-5 flex flex-wrap sm:flex-nowrap items-start justify-between gap-3 transition-colors ${
                        isUnread ? 'bg-[var(--color-secondary)]/40' : 'bg-[var(--color-surface)] hover:bg-[var(--color-bg-subtle)]'
                      }`}
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        <div
                          className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 mt-0.5 border ${
                            n.type === 'saved_available'
                              ? 'bg-[var(--color-warning-bg)] text-[var(--color-warning)] border-[var(--color-warning-border)]'
                              : n.type === 'exit_request'
                                ? 'bg-[var(--color-success-bg)] text-[var(--color-success)] border-[var(--color-success-border)]'
                                : 'bg-[var(--color-secondary)] text-[var(--color-primary-text)] border-[var(--color-info-border)]'
                          }`}
                        >
                          {n.type === 'saved_available' ? (
                            <Home className="w-4 h-4" aria-hidden="true" />
                          ) : n.type === 'exit_request' ? (
                            <FileText className="w-4 h-4" aria-hidden="true" />
                          ) : (
                            <Bell className="w-4 h-4" aria-hidden="true" />
                          )}
                        </div>

                        <div className="min-w-0">
                          <div className="text-sm text-[var(--color-text)] font-semibold leading-relaxed break-words">
                            {n.body}
                          </div>
                          <div className="text-xs text-[var(--color-text-muted)] mt-1 flex flex-wrap items-center gap-2 tnum">
                            <span>{new Date(n.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                            <span aria-hidden="true">·</span>
                            <span>{new Date(n.createdAt).toLocaleDateString()}</span>
                            {isUnread && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-semibold text-[var(--color-primary-text)]">
                                  {locale === 'pl' ? 'Nowe' : 'New'}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0 self-center sm:self-start">
                        {isUnread && (
                          <Button variant="ghost" size="md" onClick={() => handleMarkAsRead(n.id)}>
                            {locale === 'pl' ? 'Oznacz' : 'Read'}
                          </Button>
                        )}
                        {(n.actionUrl?.startsWith('/os?') || n.actionUrl?.startsWith('/place?')) ? (
                          <Button variant="tertiary" size="md" onClick={() => {
                            void handleMarkAsRead(n.id);
                            navigateTo((locale === 'pl' ? '/pl' : '') + n.actionUrl);
                          }}>{locale === 'pl' ? 'Otwórz przestrzeń' : 'Open workspace'}</Button>
                        ) : n.conversation?.startsWith('/messages?') ? (
                          <Button variant="tertiary" size="md" onClick={() => {
                            void handleMarkAsRead(n.id);
                            navigateTo((locale === 'pl' ? '/pl' : '') + n.conversation + (n.conversation?.includes('workspace=') ? '' : '&workspace=' + workspaceRole) + (workspaceRole === 'tenant' && new URLSearchParams(window.location.search).get('from') === 'place' ? '&from=place' : ''));
                          }}>
                            {locale === 'pl' ? 'Otwórz rozmowę' : 'Open conversation'}
                          </Button>
                        ) : n.placeId && onOpenListing && (
                          <Button variant="tertiary" size="md" onClick={() => onOpenListing(n.placeId!)}>
                            {locale === 'pl' ? 'Zobacz pokój' : 'View room'}
                          </Button>
                        )}
                      </div>
                    </div>
                  </SwipeToDelete>
                );
              })}
            </Surface>
          )}
          </div>
        </section>

        <Dialog
          open={workspaceRole === 'tenant' && preferencesOpen}
          onClose={() => setPreferencesOpen(false)}
          title={locale === 'pl' ? 'Ustawienia powiadomień' : 'Notification settings'}
          closeLabel={locale === 'pl' ? 'Zamknij' : 'Close'}
          size="md"
        >
          <div className="space-y-4">
            <Surface padding="md" elevation="xs" className="space-y-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div className="p-2.5 rounded-xl bg-[var(--color-success-bg)] text-[var(--color-success)] border border-[var(--color-success-border)] shrink-0">
                    <Share2 className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--color-text)]">
                      {locale === 'pl' ? 'Powiadomienia WhatsApp' : 'WhatsApp notifications'}
                    </h3>
                    <p className="text-xs text-[var(--color-text-muted)] mt-0.5 leading-relaxed">
                      {locale === 'pl'
                        ? 'Wybierz codzienny przegląd mieszkań, powiadomienia o nowych wiadomościach lub oba.'
                        : 'Choose a daily apartment digest, new-message notifications, or both.'}
                    </p>
                  </div>
                </div>
                {whatsappPreferences?.active && (
                  <Badge tone="success" icon={<CheckCircle2 className="w-3.5 h-3.5" />}>
                    {locale === 'pl' ? 'Aktywny' : 'Active'}
                  </Badge>
                )}
              </div>

              {!isAuthenticated ? (
                <Surface tone="primary" padding="md" className="space-y-3">
                  <p className="text-xs leading-5 text-[var(--color-text)]">
                    {locale === 'pl'
                      ? 'Zaloguj się, aby połączyć numer WhatsApp z własnymi filtrami mieszkań.'
                      : 'Sign in to connect your WhatsApp number to your apartment filters.'}
                  </p>
                  <Button
                    variant="primary"
                    size="md"
                    onClick={() => {
                      setPreferencesOpen(false);
                      onRequireLogin?.();
                    }}
                  >
                    {locale === 'pl' ? 'Zaloguj się' : 'Sign in'}
                  </Button>
                </Surface>
              ) : (
                <form onSubmit={handleWhatsappSave} className="space-y-4">
                  <fieldset className="space-y-2">
                    <legend className="text-xs font-bold text-[var(--color-text)]">
                      {locale === 'pl' ? 'Co wysyłać' : 'What to send'}
                    </legend>
                    <Checkbox
                      id="whatsapp-new-messages"
                      checked={whatsappMessagesEnabled}
                      onChange={(event) => setWhatsappMessagesEnabled(event.target.checked)}
                      label={locale === 'pl' ? 'Nowe wiadomości' : 'New messages'}
                      description={
                        locale === 'pl'
                          ? 'Wyślemy nazwę nadawcy, nazwę ogłoszenia i bezpieczny link. Treść rozmowy pozostaje w Relok8.'
                          : 'We send the sender name, listing name, and a secure link. Message content stays inside Relok8.'
                      }
                    />
                    <Checkbox
                      id="whatsapp-daily-digest"
                      checked={whatsappDigestEnabled}
                      onChange={(event) => setWhatsappDigestEnabled(event.target.checked)}
                      label={locale === 'pl' ? 'Codzienny przegląd mieszkań' : 'Daily apartment digest'}
                      description={
                        locale === 'pl'
                          ? 'Jedna wiadomość dziennie z nowymi ofertami pasującymi do filtrów.'
                          : 'One daily message with new listings matching your filters.'
                      }
                    />
                  </fieldset>

                  <FormField
                    label={locale === 'pl' ? 'Numer WhatsApp' : 'WhatsApp number'}
                    htmlFor="whatsapp-phone"
                    hint={locale === 'pl' ? 'Użyj formatu międzynarodowego z kodem kraju.' : 'Use international format with the country code.'}
                  >
                    <Input
                      id="whatsapp-phone"
                      type="tel"
                      inputMode="tel"
                      autoComplete="tel"
                      value={whatsappPhone}
                      onChange={(event) => setWhatsappPhone(event.target.value)}
                      placeholder={
                        whatsappPreferences
                          ? `${whatsappPreferences.maskedPhone} · ${locale === 'pl' ? 'pozostaw puste, aby zachować' : 'leave blank to keep'}`
                          : '+48 123 456 789'
                      }
                    />
                  </FormField>

                  {whatsappDigestEnabled && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <FormField label={locale === 'pl' ? 'Miasto' : 'City'} htmlFor="whatsapp-city">
                        <Select
                          id="whatsapp-city"
                          value={whatsappCity}
                          onChange={(event) => setWhatsappCity(event.target.value)}
                        >
                          <option value="All Poland">{locale === 'pl' ? 'Cała Polska' : 'All Poland'}</option>
                          {ENABLED_CITIES.map((city) => (
                            <option key={city.slug} value={city.name}>
                              {city.name}
                            </option>
                          ))}
                        </Select>
                      </FormField>

                      <FormField label={locale === 'pl' ? 'Typ lokalu' : 'Room type'} htmlFor="whatsapp-room-type">
                        <Select
                          id="whatsapp-room-type"
                          value={whatsappRoomType}
                          onChange={(event) => setWhatsappRoomType(event.target.value)}
                        >
                          <option value="All room types">{locale === 'pl' ? 'Wszystkie typy' : 'All room types'}</option>
                          <option value="Private room">{locale === 'pl' ? 'Pokój prywatny' : 'Private room'}</option>
                          <option value="Studio">Studio</option>
                          <option value="Shared room">{locale === 'pl' ? 'Pokój współdzielony' : 'Shared room'}</option>
                          <option value="Entire apartment">{locale === 'pl' ? 'Całe mieszkanie' : 'Entire apartment'}</option>
                        </Select>
                      </FormField>

                      <FormField
                        label={locale === 'pl' ? 'Maksymalny koszt miesięczny' : 'Maximum monthly cost'}
                        htmlFor="whatsapp-max-rent"
                      >
                        <Input
                          id="whatsapp-max-rent"
                          type="number"
                          min="500"
                          max="100000"
                          step="50"
                          value={whatsappMaxRent}
                          onChange={(event) => setWhatsappMaxRent(event.target.value)}
                          placeholder={locale === 'pl' ? 'Bez limitu' : 'No limit'}
                          trailingAddon="PLN"
                        />
                      </FormField>

                      <FormField label={locale === 'pl' ? 'Godzina wysyłki' : 'Delivery time'} htmlFor="whatsapp-hour">
                        <div className="relative">
                          <Clock3
                            aria-hidden="true"
                            className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--color-text-subtle)]"
                          />
                          <Select
                            id="whatsapp-hour"
                            value={whatsappHour}
                            onChange={(event) => setWhatsappHour(event.target.value)}
                            className="pl-9"
                          >
                            {[7, 8, 9, 10, 12, 18, 20].map((hour) => (
                              <option key={hour} value={hour}>
                                {String(hour).padStart(2, '0')}:00 · Europe/Warsaw
                              </option>
                            ))}
                          </Select>
                        </div>
                      </FormField>
                    </div>
                  )}

                  <Checkbox
                    id="whatsapp-consent"
                    checked={whatsappConsent}
                    onChange={(event) => setWhatsappConsent(event.target.checked)}
                    label={
                      locale === 'pl'
                        ? 'Wyrażam zgodę na wybrane powiadomienia WhatsApp od Relok8. Mogę w każdej chwili odpowiedzieć STOP lub wyłączyć je tutaj.'
                        : 'I agree to receive the selected WhatsApp notifications from Relok8. I can reply STOP or pause them here at any time.'
                    }
                  />

                  {whatsappStatus && (
                    <StatusMessage tone={whatsappStatus.kind === 'success' ? 'success' : 'error'}>
                      {whatsappStatus.message}
                    </StatusMessage>
                  )}

                  <div className="flex flex-col sm:flex-row gap-2">
                    <Button
                      type="submit"
                      variant="primary"
                      loading={whatsappSaving}
                      loadingText={locale === 'pl' ? 'Zapisywanie…' : 'Saving…'}
                      disabled={!whatsappConsent || (!whatsappDigestEnabled && !whatsappMessagesEnabled)}
                      className="flex-1"
                    >
                      {whatsappPreferences
                        ? locale === 'pl'
                          ? 'Zapisz ustawienia'
                          : 'Save settings'
                        : locale === 'pl'
                          ? 'Włącz powiadomienia'
                          : 'Enable notifications'}
                    </Button>
                    {whatsappPreferences?.active && (
                      <Button variant="secondary" onClick={handleWhatsappPause} disabled={whatsappSaving}>
                        {locale === 'pl' ? 'Wstrzymaj' : 'Pause'}
                      </Button>
                    )}
                  </div>

                  {recentWhatsappDeliveries?.[0] && (
                    <p className="text-xs text-[var(--color-text-muted)]">
                      {locale === 'pl' ? 'Ostatnia dostawa' : 'Latest delivery'}:{' '}
                      <span className="font-semibold text-[var(--color-text)] capitalize">
                        {recentWhatsappDeliveries[0].status}
                      </span>{' '}
                      · {recentWhatsappDeliveries[0].digestDate}
                    </p>
                  )}
                  <p className="text-xs leading-4 text-[var(--color-text-muted)]">
                    {locale === 'pl'
                      ? 'Wiadomości są wysyłane przez oficjalny interfejs WhatsApp Business po zatwierdzeniu szablonu Meta.'
                      : 'Messages are sent through the official WhatsApp Business API after Meta approves the message template.'}
                  </p>
                </form>
              )}
            </Surface>

            <Surface as="div" padding="md" elevation="xs">
              <form onSubmit={handleEmailSave} className="space-y-4">
                <div className="flex items-start gap-3">
                  <div className="p-2.5 rounded-xl bg-[var(--color-secondary)] text-[var(--color-primary-text)] border border-[var(--color-info-border)] shrink-0">
                    <Mail className="w-5 h-5" aria-hidden="true" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-[var(--color-text)]">
                      {locale === 'pl' ? 'Alerty e-mail' : 'Email alerts'}
                    </h3>
                    <p className="mt-0.5 text-xs leading-5 text-[var(--color-text-muted)]">
                      {locale === 'pl'
                        ? 'Wybierz wiadomości produktowe i dobrowolny przegląd ofert.'
                        : 'Choose product notifications and the optional property digest.'}
                    </p>
                  </div>
                </div>

                {!isAuthenticated ? (
                  <Button
                    variant="primary"
                    fullWidth
                    onClick={() => {
                      setPreferencesOpen(false);
                      onRequireLogin?.();
                    }}
                  >
                    {locale === 'pl' ? 'Zaloguj się' : 'Sign in'}
                  </Button>
                ) : (
                  <div className="space-y-3">
                    <Checkbox
                      id="email-unread-messages"
                      checked={emailUnread}
                      onChange={(e) => setEmailUnread(e.target.checked)}
                      label={locale === 'pl' ? 'Nieprzeczytane wiadomości' : 'Unread-message summaries'}
                    />
                    <Checkbox
                      id="email-listing-reminders"
                      checked={emailListingReminders}
                      onChange={(e) => setEmailListingReminders(e.target.checked)}
                      label={locale === 'pl' ? 'Wygaśnięcie ogłoszenia' : 'Listing-expiry reminders'}
                    />
                    <Checkbox
                      id="email-marketing-consent"
                      checked={emailConsent}
                      onChange={(e) => {
                        setEmailConsent(e.target.checked);
                        if (!e.target.checked) setEmailDigest(false);
                      }}
                      label={
                        locale === 'pl'
                          ? 'Zgadzam się na cotygodniowe oferty oraz maksymalnie dwa przypomnienia o dodaniu własnego ogłoszenia, jeśli jeszcze go nie mam. Zgodę mogę wycofać w każdej chwili.'
                          : 'I agree to weekly property matches and at most two reminders to list my own place if I have not published one. I can withdraw consent at any time.'
                      }
                    />
                    <Checkbox
                      id="email-weekly-digest"
                      disabled={!emailConsent}
                      checked={emailDigest}
                      onChange={(e) => setEmailDigest(e.target.checked)}
                      label={locale === 'pl' ? 'Cotygodniowy przegląd' : 'Weekly property digest'}
                    />

                    {emailConsent && emailDigest && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        <FormField
                          label={locale === 'pl' ? 'Miasto dla przeglądu e-mail' : 'Email digest city'}
                          htmlFor="email-digest-city"
                          srOnlyLabel
                        >
                          <Select
                            id="email-digest-city"
                            value={emailCity}
                            onChange={(e) => setEmailCity(e.target.value)}
                          >
                            <option value="">{locale === 'pl' ? 'Cała Polska' : 'All Poland'}</option>
                            {ENABLED_CITIES.map((city) => (
                              <option key={city.slug} value={city.name}>
                                {city.name}
                              </option>
                            ))}
                          </Select>
                        </FormField>

                        <FormField
                          label={locale === 'pl' ? 'Maksymalny czynsz dla przeglądu e-mail' : 'Email digest maximum monthly rent'}
                          htmlFor="email-digest-max-rent"
                          srOnlyLabel
                        >
                          <Input
                            id="email-digest-max-rent"
                            type="number"
                            min="500"
                            max="100000"
                            value={emailMaxRent}
                            onChange={(e) => setEmailMaxRent(e.target.value)}
                            placeholder={locale === 'pl' ? 'Maks. czynsz' : 'Max rent'}
                            trailingAddon="PLN"
                          />
                        </FormField>
                      </div>
                    )}

                    {emailStatus && <StatusMessage tone="info">{emailStatus}</StatusMessage>}

                    <Button
                      type="submit"
                      variant="primary"
                      fullWidth
                      loading={emailSaving}
                      loadingText={locale === 'pl' ? 'Zapisywanie…' : 'Saving…'}
                    >
                      {locale === 'pl' ? 'Zapisz e-mail' : 'Save email settings'}
                    </Button>
                  </div>
                )}
              </form>
            </Surface>
          </div>
        </Dialog>

        <UndoToast
          action={undoAction}
          onClear={clearUndo}
          undoLabel={locale === 'pl' ? 'Cofnij' : 'Undo'}
          closeLabel={locale === 'pl' ? 'Zamknij' : 'Close'}
        />
      </div>
    </main>
  );
};
