import { api } from '../../convex/_generated/api';
import { ConversationApplications, requestsForConversation } from '../components/ConversationApplications';
import { useQuery, useConvexAuth } from 'convex/react';
import { billsLabel } from '../utils/listingFlow';
import React, { useState, useEffect, useMemo, useRef, useLayoutEffect, useCallback } from 'react';
import { ArrowLeft, Send, Clock, Lock, MessageSquare, Globe, Shield, ExternalLink, MapPin, Search, ChevronUp, ChevronDown, House, Pin, Trash2 } from 'lucide-react';
import { SupportedLocale, formatPLN } from '../utils/formatters';
import { Thread, Message, Place, Relok8User } from '../types/relok8';
import {
  getThreads,
  getThreadMessages,
  sendThreadMessage,
  takeOverThread,
  askOnloNow,
  getPlaces,
  getCurrentDevUser,
  updateUserAvailability,
  getPlaceRoomMessages,
  sendPlaceRoomMessage,
  startPolling,
  hideThread,
  restoreThread,
  hideMessage,
  restoreMessage,
} from '../lib/api';
import { useLiveTranslations } from '../hooks/useLiveTranslations';
import { StatusMessage } from '../components/ui/StatusMessage';
import { SwipeToDelete } from '../components/SwipeToDelete';
import { UndoAction, UndoToast } from '../components/UndoToast';

interface MessagesPageProps {
  onBack: () => void;
  locale?: SupportedLocale;
  currentUser?: { name: string; email: string; avatar?: string } | null;
  onOpenListing?: (id: string) => void;
  initialRequestId?: string;
  initialThreadId?: string;
  initialPlaceId?: string;
}

// Deterministic initials avatar generator (No generic person icons)
const getInitials = (name: string): string => {
  const parts = name.trim().split(/\s+/);
  if (parts.length === 0 || !parts[0]) return '?';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
};

const getAvatarStyle = (name: string): string => {
  const palettes = [
    'bg-indigo-100 text-indigo-700 border-indigo-200',
    'bg-emerald-100 text-emerald-700 border-emerald-200',
    'bg-amber-100 text-amber-700 border-amber-200',
    'bg-sky-100 text-sky-700 border-sky-200',
    'bg-rose-100 text-rose-700 border-rose-200',
    'bg-violet-100 text-violet-700 border-violet-200',
    'bg-teal-100 text-teal-700 border-teal-200'
  ];
  let hash = 0;
  for (let i = 0; i < name.length; i++) {
    hash = (hash << 5) - hash + name.charCodeAt(i);
  }
  return palettes[Math.abs(hash) % palettes.length];
};

export const MessagesPage: React.FC<MessagesPageProps> = ({
  onBack,
  locale = 'en',
  currentUser,
  onOpenListing,
  initialRequestId,
  initialThreadId,
  initialPlaceId,
}) => {
  const { isAuthenticated, isLoading } = useConvexAuth();
  const [inboxError, setInboxError] = useState('');
  const [inboxRetryKey, setInboxRetryKey] = useState(0);
  const [isInboxRetrying, setIsInboxRetrying] = useState(false);
  const [devUser, setDevUser] = useState<Relok8User | null>(null);
  const access = useQuery(api.workflow.workspaceAccess, isAuthenticated ? {} : 'skip');
  const context = new URLSearchParams(window.location.search).get('workspace');
  const landlordWorkspace = access?.landlord === true && (context === 'landlord' || (!context && !new URLSearchParams(window.location.search).has('thread') && !access.tenant));
  const activity = useQuery(api.workflow.activity, isAuthenticated && access !== undefined ? { workspace: landlordWorkspace ? 'landlord' : 'tenant' } : 'skip');
  const byPlace = useMemo(() => new Map(activity?.map(p => [String(p.id), p])), [activity]);
  const [threads, setThreads] = useState<Thread[]>([]);
  const [places, setPlaces] = useState<Place[]>([]);
  const [activeThreadId, setActiveThreadId] = useState<string | null>(initialThreadId || null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [activeTab, setActiveTab] = useState<'prospects' | 'place_room'>(initialPlaceId ? 'place_room' : 'prospects');
  const [filter, setFilter] = useState<'all' | 'unread' | 'needs_human' | 'onlo'>('all');
  const [roomPlaceId, setRoomPlaceId] = useState<string | null>(initialPlaceId || null);
  const [showDetails, setShowDetails] = useState(false);
  const [threadSearch, setThreadSearch] = useState('');
  const [isThreadListExpanded, setIsThreadListExpanded] = useState(true);
  const [isComposerToolsExpanded, setIsComposerToolsExpanded] = useState(false);
  const [undoAction, setUndoAction] = useState<UndoAction | null>(null);
  const clearUndo = useCallback(() => setUndoAction(null), []);

  const [showOriginal, setShowOriginal] = useState<Record<string, boolean>>({});

  // Composer state
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isHelperLoading, setIsHelperLoading] = useState(false);
  const [isTakingOver, setIsTakingOver] = useState(false);
  const [composerStatus, setComposerStatus] = useState<{ tone: 'error' | 'success'; message: string; source?: 'onlo' | 'send' } | null>(null);

  // Mobile responsive pane state ('list' vs 'chat')
  const [mobilePane, setMobilePane] = useState<'list' | 'chat'>(initialThreadId || initialPlaceId ? 'chat' : 'list');

  const composerRef = useRef<HTMLTextAreaElement>(null);
  const messagesContainerRef = useRef<HTMLDivElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const isUserNearBottomRef = useRef<boolean>(true);
  const prevMessageCountRef = useRef<number>(0);
  const activeThreadOrTabRef = useRef<string>('');

  // Fit the draft to its content, with a bounded height on small screens.
  useLayoutEffect(() => {
    const field = composerRef.current;
    if (!field) return;
    const resize = () => {
      const keepBottom = isUserNearBottomRef.current;
      field.style.height = '44px';
      field.style.overflowY = 'hidden';
      const maxHeight = Math.min(168, Math.max(44, window.innerHeight * 0.28));
      const height = field.value ? Math.max(44, Math.min(field.scrollHeight + 2, maxHeight)) : 44;
      field.style.height = `${height}px`;
      field.style.overflowY = field.value && field.scrollHeight + 2 > height ? 'auto' : 'hidden';
      const messages = messagesContainerRef.current;
      if (keepBottom && messages) messages.scrollTop = messages.scrollHeight;
    };
    resize();
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, [inputText, activeTab, activeThreadId, mobilePane]);

  // Track container scroll position to prevent disruptive jumps while reading earlier messages
  const handleContainerScroll = () => {
    if (!messagesContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } = messagesContainerRef.current;
    isUserNearBottomRef.current = scrollHeight - scrollTop - clientHeight < 90;
  };

  const scrollToBottom = (behavior: ScrollBehavior = 'smooth') => {
    if (!messagesContainerRef.current) return;
    messagesContainerRef.current.scrollTo({
      top: messagesContainerRef.current.scrollHeight,
      behavior
    });
  };

  useEffect(() => {
    if (initialPlaceId) {
      setRoomPlaceId(initialPlaceId);
      setActiveTab('place_room');
      setMobilePane('chat');
    } else if (initialThreadId) {
      setActiveThreadId(initialThreadId);
      setActiveTab('prospects');
      setMobilePane('chat');
    }
  }, [initialThreadId, initialPlaceId]);

  const activeThread = threads.find(t => t.id === activeThreadId);
  const privatePlaces = places.filter(p => devUser && p.tenantId && p.landlordId && p.tenantId !== p.landlordId && (p.tenantId === devUser.id || p.landlordId === devUser.id));
  const activePlace = activeTab === 'place_room'
    ? privatePlaces.find(p => p.id === roomPlaceId)
    : places.find(p => p.id === activeThread?.placeId);
  const roomTenant = activeTab === 'place_room' ? activePlace?.tenantId : undefined;
  const recipient = activeTab === 'place_room'
    ? roomTenant && JSON.stringify([activePlace?.id, roomTenant, activePlace?.landlordId])
    : activeThread?.id;
  const recipientRef = useRef(recipient);
  useLayoutEffect(() => {
    // A handover can change the recipient while the landlord has a draft open.
    recipientRef.current = recipient;
    setMessages([]);
    setInputText('');
    setComposerStatus(null);
  }, [recipient]);
  useEffect(() => { clearUndo(); }, [roomTenant, clearUndo]);
  // Swiping away a chat is personal. It must not strand an active request.
  const hiddenRequests = useMemo(() => {
    const ids = new Set(threads.map(t => t.id));
    const missing = new Map<string,string>();
    if (devUser) for (const p of activity || []) {
      if (p.landlord) continue;
      for (const request of p.applications) {
        const id = request.threadId || p.id + ':' + request.applicantId;
        if (!ids.has(id)) {
          missing.set(id, p.owner ? request.name + ' · ' + p.title : p.title);
        }
      }
    }
    return [...missing];
  }, [threads, activity, devUser]);
  const reopen = async (id: string) => {
    try {
      const thread = await restoreThread(id);
      setThreads(current => [thread, ...current.filter(t => t.id !== id)]);
      setActiveTab('prospects');
      setActiveThreadId(thread.id);
      setInputText('');
      setMobilePane('chat');
      setFilter('all');
      clearUndo();
    } catch {
      setInboxError(locale === 'pl' ? 'Nie udało się przywrócić rozmowy.' : 'Could not restore the conversation.');
    }
  };
  const chatMissing = !!devUser && (activeTab === 'place_room' ? !activePlace : !!activeThreadId && !activeThread);
  const canRestore = activeTab === 'prospects' && !!activeThreadId && hiddenRequests.some(([id]) => id === activeThreadId);
  const translationItems = useMemo(() => activeTab === 'place_room' ? [] : [
    ...messages.map((message) => ({ key: `message:${message.id}`, text: message.body })),
    ...(activePlace?.title ? [{ key: `place:${activePlace.id}:title`, text: activePlace.title }] : []),
    ...(activePlace?.rules ? [{ key: `place:${activePlace.id}:rules`, text: activePlace.rules }] : []),
    ...(activePlace?.commuteNote ? [{ key: `place:${activePlace.id}:commute`, text: activePlace.commuteNote }] : []),
  ], [activeTab, messages, activePlace?.id, activePlace?.title, activePlace?.rules, activePlace?.commuteNote]);
  const { translations: liveTranslations, isTranslating } = useLiveTranslations(translationItems, locale, isAuthenticated && activeTab !== 'place_room');
  const activePlaceTitle = activePlace
    ? liveTranslations[`place:${activePlace.id}:title`] || activePlace.title
    : '';

  useEffect(() => {
    setPlaces([]);
    setThreads([]);
    setMessages([]);
    setActiveThreadId(initialThreadId || null);
    setRoomPlaceId(initialPlaceId || null);
  }, [landlordWorkspace, isAuthenticated, initialThreadId, initialPlaceId]);

  useEffect(() => {
    if (!isAuthenticated || access === undefined) return;
    let current = true;
    const refresh = async () => {
      try {
        const [user, allListings, allConversations] = await Promise.all([
          getCurrentDevUser(), getPlaces({ includeProspects: true }), getThreads()
        ]);
        if (!current) return;
        const conversations = landlordWorkspace ? [] : allConversations;
        const listings = allListings.filter(p => landlordWorkspace ? p.landlordId === user?.id : p.tenantId === user?.id || conversations.some(t => t.placeId === p.id));
        setDevUser(user);
        setPlaces(listings);
        setThreads(conversations);
        if (activeTab === 'prospects' && !activeThreadId && !conversations.length && user) {
          const room = listings.find(p => p.tenantId && p.landlordId && p.tenantId !== p.landlordId && (p.tenantId === user.id || p.landlordId === user.id));
          if (room) { setRoomPlaceId(room.id); setActiveTab('place_room'); }
        }
        setActiveThreadId(id => id || conversations[0]?.id || null);
        const selected = activeTab === 'prospects' && activeThreadId
          ? conversations.find(t => t.id === activeThreadId)
          : undefined;
        if (selected || (activeTab === 'place_room' && activePlace)) {
          const history = selected ? await getThreadMessages(selected.id) : await getPlaceRoomMessages(activePlace!.id, activePlace!.tenantId);
          if (current) setMessages(history);
        }
        if (current) {
          setInboxError('');
          setIsInboxRetrying(false);
        }
      } catch {
        if (current) {
          setInboxError(locale === 'pl' ? 'Nie udało się wczytać wiadomości.' : 'Could not load messages.');
          setIsInboxRetrying(false);
        }
      }
    };
    setMessages([]);
    void refresh();
    const cancel = startPolling(refresh, 3000);
    return () => { current = false; cancel(); };
  }, [landlordWorkspace, isAuthenticated, access === undefined, activeThreadId, activeTab, activePlace?.id, roomTenant, locale, inboxRetryKey]);

  const retryInbox = () => {
    setIsInboxRetrying(true);
    setInboxError('');
    setInboxRetryKey((current) => current + 1);
  };

  // Scoped scrolling: Only scroll when user changes thread/tab, or when new message arrives and user is at bottom
  useEffect(() => {
    const threadKey = `${activeTab}:${activeTab === 'place_room' ? roomPlaceId : activeThreadId || ''}`;
    const isNewThread = activeThreadOrTabRef.current !== threadKey;
    activeThreadOrTabRef.current = threadKey;

    if (isNewThread) {
      // Switched thread or tab: snap to bottom inside container
      scrollToBottom('auto');
      isUserNearBottomRef.current = true;
      prevMessageCountRef.current = messages.length;
      return;
    }

    const messageCountChanged = messages.length !== prevMessageCountRef.current;
    prevMessageCountRef.current = messages.length;

    // Background 3s polling must NOT jump screen if user scrolled up
    if (messageCountChanged || isHelperLoading) {
      if (isUserNearBottomRef.current) {
        scrollToBottom('smooth');
      }
    }
  }, [messages, isHelperLoading, activeThreadId, activeTab, roomPlaceId]);

  const isLandlord = Boolean(landlordWorkspace && devUser && activePlace?.landlordId === devUser.id);
  const isTenant = Boolean(devUser && activePlace?.tenantId === devUser.id);

  const unavailableName = locale === 'pl' ? 'Imię niedostępne' : 'Name unavailable';
  const tenantName = (activeTab === 'place_room' && activePlace?.publicationStatus === 'TRANSFERRED'
    ? activePlace.roomTenantName : activePlace?.tenantName) || (isTenant ? currentUser?.name || devUser?.name : '') || unavailableName;
  const landlordName = activePlace?.landlordName || (isLandlord ? currentUser?.name || devUser?.name : '') || unavailableName;

  // Resolve the person's profile name rather than displaying a generated alias.
  const getProspectName = (prospectId: string): string => threads.find((thread) => thread.prospectId === prospectId)?.prospectName?.trim() || unavailableName;
  const getMessageAuthorName = (message: Message): string => {
    if (message.authorName?.trim()) return message.authorName.trim();
    if (message.authorId === devUser?.id) return currentUser?.name || devUser.name || unavailableName;
    if (message.authorType === 'prospect') return getProspectName(activeThread?.prospectId || message.authorId);
    if (message.authorType === 'tenant') return tenantName;
    if (message.authorType === 'landlord') return landlordName;
    if (message.authorType === 'system') return 'Relok8';
    return unavailableName;
  };
  const peerName = (thread?: Thread) => thread && thread.prospectId === devUser?.id
    ? places.find(p => p.id === thread.placeId)?.tenantName || unavailableName
    : getProspectName(thread?.prospectId || '');
  const getThreadPreview = (thread: Thread): string => {
    const request = requestsForConversation(byPlace.get(thread.placeId), thread.id)[0];
    if (request?.status === 'requested' && byPlace.get(thread.placeId)?.landlordConnected === false)
      return locale === 'pl' ? 'Oczekiwanie na połączenie z właścicielem' : 'Waiting for landlord connection';
    if (request?.status === 'requested') return locale === 'pl' ? 'Oczekuje na decyzję' : 'Awaiting landlord review';
    if (request?.status === 'approved') return locale === 'pl' ? 'Ustal przekazanie' : 'Arrange handover';
    if (thread.status === 'needs_human') return locale === 'pl' ? 'Czeka na Twoją odpowiedź' : 'Waiting for your reply';
    if (thread.handledBy === 'onlo') return locale === 'pl' ? 'Onlo pomógł w rozmowie' : 'Onlo helped in this conversation';
    if (thread.status === 'reserved') return locale === 'pl' ? 'Następca wybrany' : 'Replacement selected';
    return locale === 'pl' ? 'Otwórz rozmowę' : 'Open conversation';
  };

  const hideConversationForMe = async (thread: Thread) => {
    const snapshot = threads;
    const remaining = threads.filter((item) => item.id !== thread.id);
    setThreads(remaining);
    if (activeThreadId === thread.id) {
      setActiveThreadId(remaining[0]?.id || null);
      setMessages([]);
      setMobilePane('list');
    }
    try {
      await hideThread(thread.id);
      setUndoAction({
        id: `thread:${thread.id}`,
        message: locale === 'pl' ? 'Rozmowa została usunięta tylko z Twojej listy.' : 'Conversation removed from your list only.',
        onUndo: async () => {
          await restoreThread(thread.id);
          setThreads((current) => [...current.filter((item) => item.id !== thread.id), thread].sort((a, b) => b.lastMessageAt - a.lastMessageAt));
        },
      });
    } catch {
      setThreads(snapshot);
      setComposerStatus({ tone: 'error', message: locale === 'pl' ? 'Nie udało się usunąć rozmowy.' : 'Could not remove the conversation.' });
    }
  };

  const hideMessageForMe = async (message: Message) => {
    const snapshot = messages;
    setMessages((current) => current.filter((item) => item.id !== message.id));
    try {
      await hideMessage(message.id);
      setUndoAction({
        id: `message:${message.id}`,
        message: locale === 'pl' ? 'Wiadomość została usunięta tylko dla Ciebie.' : 'Message deleted for you only.',
        onUndo: async () => {
          await restoreMessage(message.id);
          setMessages((current) => [...current.filter((item) => item.id !== message.id), message].sort((a, b) => a.createdAt - b.createdAt));
        },
      });
    } catch {
      setMessages(snapshot);
      setComposerStatus({ tone: 'error', message: locale === 'pl' ? 'Nie udało się usunąć wiadomości.' : 'Could not delete the message.' });
    }
  };

  // Filtered threads list
  const unreadThreadCount = useMemo(
    () => threads.filter((thread) => Boolean(devUser && thread.unreadFor?.includes(devUser.id))).length,
    [threads, devUser],
  );
  const filteredThreads = useMemo(() => {
    const query = threadSearch.trim().toLocaleLowerCase(locale === 'pl' ? 'pl-PL' : 'en-US');
    return threads
      .filter((thread) => {
        if (filter === 'unread' && !(devUser && thread.unreadFor?.includes(devUser.id))) return false;
        if (filter === 'needs_human' && thread.status !== 'needs_human') return false;
        if (filter === 'onlo' && thread.handledBy !== 'onlo') return false;
        if (!query) return true;
        const place = places.find((item) => item.id === thread.placeId);
        const prospectName = (thread.prospectId === devUser?.id ? place?.tenantName : thread.prospectName?.trim()) || unavailableName;
        return `${prospectName} ${place?.title || ''} ${place?.address || ''}`.toLocaleLowerCase(locale === 'pl' ? 'pl-PL' : 'en-US').includes(query);
      })
      .sort((left, right) => right.lastMessageAt - left.lastMessageAt);
  }, [threads, filter, devUser, threadSearch, places, locale, unavailableName]);

  // Handle Send Message
  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!recipient || !inputText.trim() || isSending || (activeTab === 'place_room' ? !activePlace || !(isTenant || isLandlord) : !activeThread)) return;

    const text = inputText.trim();
    setInputText('');
    setIsSending(true);
    setComposerStatus(null);

    try {
      if (activeTab === 'place_room' && activePlace) {
        const newMsg = await sendPlaceRoomMessage(activePlace.id, text, activePlace.tenantId);
        if (recipientRef.current !== recipient) return;
        setMessages(prev => prev.some(m => m.id === newMsg.id) ? prev : [...prev, newMsg]);
        isUserNearBottomRef.current = true;
        scrollToBottom('smooth');
      } else if (activeThread) {
        const res = await sendThreadMessage(activeThread.id, text);
        if (recipientRef.current !== recipient) return;
        setMessages((prev) => {
          const list = new Map(prev.map(m => [m.id, m]));
          list.set(res.message.id, res.message);
          if (res.onloReply) list.set(res.onloReply.id, res.onloReply);
          return [...list.values()];
        });
        setThreads((prev) => prev.map((t) => (t.id === res.thread.id ? res.thread : t)));
        isUserNearBottomRef.current = true;
        scrollToBottom('smooth');
      }
    } catch (err: any) {
      if (recipientRef.current !== recipient) return;
      setInputText(text);
      setComposerStatus({
        tone: 'error',
        source: 'send',
        message: locale === 'pl' ? 'Nie udało się wysłać wiadomości. Spróbuj ponownie.' : 'Could not send your message. Please try again.',
      });
    } finally {
      setIsSending(false);
    }
  };

  // Handle Human Takeover
  const handleTakeOver = async () => {
    if (!activeThread) return;
    setIsTakingOver(true);
    setComposerStatus(null);
    try {
      const updated = await takeOverThread(activeThread.id);
      setThreads((prev) => prev.map((t) => (t.id === updated.id ? updated : t)));
      setComposerStatus({
        tone: 'success',
        message: locale === 'pl' ? 'Możesz teraz odpowiadać samodzielnie.' : 'You can now reply yourself.',
      });
    } catch (err) {
      console.warn('Takeover error:', err);
      setComposerStatus({
        tone: 'error',
        message: locale === 'pl' ? 'Nie udało się przejąć rozmowy. Spróbuj ponownie.' : 'Could not take over this conversation. Please try again.',
      });
    } finally {
      setIsTakingOver(false);
    }
  };

  // Handle Ask Onlo Now
  const handleAskOnloNow = async () => {
    if (!activeThread) return;
    try {
      setIsHelperLoading(true);
      setComposerStatus(null);
      const res = await askOnloNow(activeThread.id, locale === 'pl' ? 'pl' : 'en');
      setInputText(res.draft.content);
      setThreads((prev) => prev.map((t) => (t.id === res.thread.id ? res.thread : t)));
      setComposerStatus({
        tone: 'success',
        source: 'onlo',
        message: locale === 'pl'
          ? 'Onlo przygotował wersję roboczą. Sprawdź ją, edytuj i wyślij samodzielnie.'
          : 'Onlo prepared a draft. Review or edit it, then send it yourself.',
      });
      window.setTimeout(() => composerRef.current?.focus(), 0);
    } catch (err) {
      setComposerStatus({ tone: 'error', source: 'onlo', message: locale === 'pl' ? 'Onlo jest chwilowo niedostępny. Spróbuj ponownie za chwilę.' : 'Onlo is temporarily unavailable. Please try again in a moment.' });
    } finally {
      setIsHelperLoading(false);
    }
  };

  // Landlord: Approve as replacement

  // Day divider formatting
  const getDayDividerLabel = (timestamp: number): string => {
    const d = new Date(timestamp);
    const now = new Date();
    if (d.toDateString() === now.toDateString()) {
      return locale === 'pl' ? 'Dzisiaj' : 'Today';
    }
    const yesterday = new Date();
    yesterday.setDate(now.getDate() - 1);
    if (d.toDateString() === yesterday.toDateString()) {
      return locale === 'pl' ? 'Wczoraj' : 'Yesterday';
    }
    return d.toLocaleDateString(locale === 'pl' ? 'pl-PL' : 'en-US', {
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <div className="r8-messages flex-1 min-h-0 bg-[#f8fafc] text-[#0f172a] text-left flex flex-col font-sans overflow-hidden">
      {/* 1. Compact Title Row */}
      <header className="px-4 sm:px-6 pt-[max(0.5rem,env(safe-area-inset-top))] pb-2 sm:py-3 flex flex-row items-center justify-between gap-2 shrink-0 bg-transparent">
        {/* Left: Back button + Title + Subtitle */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onBack}
            className="p-2 -ml-1 text-slate-600 hover:text-slate-900 rounded-full hover:bg-slate-200/60 transition-colors cursor-pointer shrink-0"
            aria-label="Back"
          >
            <ArrowLeft className="w-5 h-5" />
          </button>
          <div className="min-w-0">
            <h1 className="font-bold text-slate-900 tracking-tight">
              {locale === 'pl' ? 'Wiadomości' : 'Messages'}
            </h1>
            <div className="text-xs leading-4 text-slate-500 truncate">
              {locale === 'pl' ? 'Rozmowy i wnioski o przejęcie najmu.' : 'Conversations and lease requests.'}
            </div>
          </div>
        </div>

        {devUser && (isTenant || isLandlord) && (
          <button type="button" aria-pressed={devUser.isAvailable}
            aria-label={locale === 'pl' ? 'Zmień dostępność' : 'Change availability'}
            title={devUser.isAvailable ? 'Available' : 'Away'}
            onClick={async () => {
              try {
                const updated = await updateUserAvailability(!devUser.isAvailable, devUser.quietHours);
                setDevUser(updated);
              } catch {
                setComposerStatus({ tone: 'error', message: locale === 'pl' ? 'Nie udało się zmienić dostępności.' : 'Could not update availability.' });
              }
            }}
            className="inline-flex items-center gap-1.5 min-h-11 px-2 text-xs text-slate-500 hover:text-slate-800 rounded-lg focus-visible:ring-2 focus-visible:ring-indigo-600 shrink-0">
            <span className={`w-2 h-2 rounded-full ${devUser.isAvailable ? 'bg-emerald-500' : 'bg-slate-400'}`} />
            {devUser.isAvailable ? (locale === 'pl' ? 'Dostępny' : 'Available') : (locale === 'pl' ? 'Poza zasięgiem' : 'Away')}
          </button>
        )}
      </header>

      {/* 2. Main Rounded-3xl Card (holds the 3 panes and fills viewport height) */}
      {(!isAuthenticated || inboxError) && (
        <div role="status" className="px-6 py-2 text-sm flex items-center gap-3 flex-wrap">
          <span>{inboxError || (isLoading ? 'Loading inbox…' : 'Sign in to see your messages.')}</span>
          {inboxError && (
            <button
              type="button"
              onClick={retryInbox}
              disabled={isInboxRetrying}
              className="min-h-9 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 disabled:opacity-60"
            >
              {isInboxRetrying ? (locale === 'pl' ? 'Ładowanie…' : 'Retrying…') : (locale === 'pl' ? 'Spróbuj ponownie' : 'Try again')}
            </button>
          )}
        </div>
      )}
      <main className="flex-1 px-3 sm:px-6 pb-[max(1rem,env(safe-area-inset-bottom))] sm:pb-3 overflow-hidden min-h-0">
        <div className="h-full min-h-0 bg-white rounded-2xl md:rounded-3xl border border-slate-200/90 shadow-sm overflow-hidden flex flex-row">

          {/* PANE 1: Thread List (340px) */}
          <section
            aria-label="Thread list"
            className={`w-full md:w-[340px] shrink-0 md:border-r border-slate-200/90 flex flex-col h-full min-h-0 bg-white ${
              mobilePane === 'chat' ? 'hidden md:flex' : 'flex'
            }`}
          >
            {/* Filter chips on top */}
            <div className="border-b border-slate-100 bg-slate-50/60">
              <div className="min-h-14 px-4 py-3 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                    <span>{locale === 'pl' ? 'Rozmowy' : 'Conversations'}</span>
                    {unreadThreadCount > 0 && (
                      <span className="min-w-5 h-5 px-1.5 inline-flex items-center justify-center rounded-full bg-[#F2705A] text-[10px] font-bold text-white" aria-label={`${unreadThreadCount} unread threads`}>
                        {unreadThreadCount > 99 ? '99+' : unreadThreadCount}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] leading-4 text-slate-500">
                    {threads.length + privatePlaces.length} {locale === 'pl' ? (threads.length + privatePlaces.length === 1 ? 'rozmowa' : 'rozmowy') : (threads.length + privatePlaces.length === 1 ? 'conversation' : 'conversations')}
                  </div>
                  <div className="text-[10px] leading-4 text-slate-400 sm:hidden">
                    {locale === 'pl' ? 'Przesuń w lewo, aby wyświetlić opcje.' : 'Swipe left for actions.'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsThreadListExpanded((expanded) => !expanded)}
                  className="md:hidden min-w-11 h-9 px-3 inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                  aria-expanded={isThreadListExpanded}
                  aria-controls="mobile-thread-list"
                >
                  <span>{isThreadListExpanded ? (locale === 'pl' ? 'Zwiń' : 'Collapse') : (locale === 'pl' ? 'Rozwiń' : 'Expand')}</span>
                  {isThreadListExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                </button>
              </div>
              <div className={`${isThreadListExpanded ? 'block' : 'hidden'} md:block px-3 pb-3 space-y-2`}>
              {true && (
                <label className="relative block">
                  <span className="sr-only">{locale === 'pl' ? 'Szukaj rozmów' : 'Search conversations'}</span>
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
                  <input
                    type="search"
                    value={threadSearch}
                    onChange={(event) => setThreadSearch(event.target.value)}
                    placeholder={locale === 'pl' ? 'Szukaj osoby lub mieszkania' : 'Search person or place'}
                    className="w-full h-9 rounded-lg border border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-indigo-600"
                  />
                </label>
              )}
              <div className="flex items-center gap-1.5 overflow-x-auto text-xs no-scrollbar" aria-label={locale === 'pl' ? 'Filtry rozmów' : 'Conversation filters'}>
                <button
                  type="button"
                  onClick={() => setFilter('all')}
                  className={`px-3 py-1 rounded-full font-semibold transition-colors cursor-pointer shrink-0 text-xs ${
                    filter === 'all'
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {locale === 'pl' ? 'Wszystkie' : 'All'}
                </button>
                <button
                  type="button"
                  onClick={() => setFilter('unread')}
                  className={`px-3 py-1 rounded-full font-semibold transition-colors cursor-pointer shrink-0 text-xs ${
                    filter === 'unread'
                      ? 'bg-[#F2705A] text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {locale === 'pl' ? 'Nieprzeczytane' : 'Unread'}
                </button>
              </div>
              </div>
            </div>

            {/* Thread Rows */}
            <div id="mobile-thread-list" className={`${isThreadListExpanded ? 'block' : 'hidden'} md:block flex-1 min-h-0 overflow-y-auto divide-y divide-slate-100 overscroll-contain`}>
              {!!hiddenRequests.length && !undoAction && <details className="px-4 py-2 text-sm">
                <summary className="cursor-pointer py-3">{locale === 'pl' ? 'Ukryte rozmowy o przejęciu' : 'Hidden takeover chats'} ({hiddenRequests.length})</summary>
                {hiddenRequests.map(([id,label]) => <button key={id} type="button" className="min-h-11 text-left text-indigo-700" onClick={() => reopen(id)}>
                  {locale === 'pl' ? 'Przywróć' : 'Restore'} · {label}
                </button>)}
              </details>}
              {filter === 'all' && privatePlaces.filter(p => !threadSearch.trim() || (p.title + ' ' + p.address + ' My Home Chat Rozmowa domowa').toLowerCase().includes(threadSearch.trim().toLowerCase())).map(p => (
                <button key={p.id} type="button" disabled={isSending || isHelperLoading} onClick={() => { setInputText(''); setComposerStatus(null); setIsComposerToolsExpanded(false); setShowDetails(false); setRoomPlaceId(p.id); setActiveTab('place_room'); setMobilePane('chat'); }} className={`w-full px-4 py-3 flex items-center gap-3 text-left border-l-[3px] ${activeTab === 'place_room' && roomPlaceId === p.id ? 'bg-indigo-100 border-indigo-600' : 'bg-indigo-50/80 border-indigo-300 hover:bg-indigo-100'}`}>
                  <div className="w-10 h-10 rounded-full bg-indigo-50 text-indigo-700 flex items-center justify-center shrink-0"><House className="w-5 h-5" /></div>
                  <div className="min-w-0 flex-1"><div className="font-semibold text-sm text-indigo-950 truncate">{locale === 'pl' ? 'Rozmowa domowa' : 'My Home Chat'}</div><div className="text-xs text-slate-600 truncate">{p.title}</div><div className="text-xs text-indigo-700">{requestsForConversation(byPlace.get(p.id)).some(a => a.status === 'requested') ? (locale === 'pl' ? 'Wniosek do sprawdzenia' : 'Request to review') : (locale === 'pl' ? 'Najemca i wynajmujący' : 'Tenant & landlord')}</div></div><Pin className="w-4 h-4 text-indigo-600 shrink-0" aria-label="Pinned" />
                </button>
              ))}
              {filteredThreads.length === 0 && (filter !== 'all' || privatePlaces.length === 0) ? (
                <div className="p-8 text-center text-slate-400 space-y-2">
                  <MessageSquare className="w-8 h-8 mx-auto text-slate-300" />
                  <div className="text-xs font-medium">{locale === 'pl' ? 'Brak pasujących rozmów.' : 'No matching conversations.'}</div>
                </div>
              ) : (
                filteredThreads.map((t) => {
                  const isSelected = t.id === activeThreadId && activeTab === 'prospects';
                  const place = places.find((p) => p.id === t.placeId);
                  const prospectName = peerName(t);
                  const preview = getThreadPreview(t);
                  const isUnread = t.unreadFor && devUser && t.unreadFor.includes(devUser.id);
                  const isNeedsHuman = t.status === 'needs_human';
                  const isOnlo = t.handledBy === 'onlo';

                  return (
                    <SwipeToDelete
                      key={t.id}
                      deleteLabel={locale === 'pl' ? 'Usuń' : 'Delete'}
                      onDelete={() => hideConversationForMe(t)}
                    >
                    <button
                      type="button"
                      disabled={isSending || isHelperLoading}
                      onClick={() => {
                        setInputText(''); setComposerStatus(null); setIsComposerToolsExpanded(false); setShowDetails(false);
                        setActiveThreadId(t.id);
                        setActiveTab('prospects');
                        setMobilePane('chat');
                      }}
                      aria-current={isSelected ? 'true' : undefined}
                      className={`w-full px-4 py-3 text-left transition-colors flex items-start gap-3 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-600 ${
                        isSelected
                          ? 'bg-indigo-50/70 border-l-[3px] border-indigo-600'
                          : 'hover:bg-slate-50 border-l-[3px] border-transparent'
                      }`}
                    >
                      {/* Colored Initials Avatar (No generic person icons) */}
                      <div
                        className={`w-10 h-10 rounded-full border flex items-center justify-center font-bold text-xs shrink-0 select-none ${getAvatarStyle(
                          prospectName
                        )}`}
                      >
                        {getInitials(prospectName)}
                      </div>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-semibold text-slate-900 truncate">
                            {prospectName}
                          </span>
                          <span className="text-[10px] text-slate-400 shrink-0">
                            {new Date(t.lastMessageAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>
                        </div>

                        {/* Place name in small indigo */}
                        <div className="text-xs font-medium text-indigo-600 truncate mt-0.5">
                          {place?.title || 'Place in Lublin'}
                        </div>

                        {/* One-line preview */}
                        <div className={`text-xs truncate mt-0.5 leading-snug ${isNeedsHuman ? 'font-medium text-amber-700' : 'text-slate-500'}`}>
                          {preview}
                        </div>

                        {/* Badges: unread count, Needs a human, Onlo */}
                        {(isUnread || isNeedsHuman || isOnlo || t.status === 'reserved') && <div className="flex items-center gap-1.5 mt-2 flex-wrap">
                          {isUnread && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#F2705A] text-white">
                              {locale === 'pl' ? 'Nowa' : 'New'}
                            </span>
                          )}

                          {isNeedsHuman && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
                              {locale === 'pl' ? 'Wymaga odpowiedzi' : 'Needs a human'}
                            </span>
                          )}

                          {isOnlo && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200 flex items-center gap-1">
                              <span>Onlo</span>
                            </span>
                          )}

                          {t.status === 'reserved' && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {locale === 'pl' ? 'Wybrano następcę' : 'Replacement selected'}
                            </span>
                          )}
                        </div>}
                      </div>
                    </button>
                    </SwipeToDelete>
                  );
                })
              )}
            </div>
          </section>

          {/* PANE 2: Conversation (Flexible) */}
          <section
            aria-label="Conversation"
            className={`flex-1 min-w-0 flex flex-col h-full min-h-0 bg-white ${
              mobilePane === 'list' ? 'hidden md:flex' : 'flex'
            }`}
          >
            {/* Conversation Header */}
            <div className="p-3 sm:p-4 border-b border-slate-100 bg-white flex items-center justify-between gap-3 shrink-0">
              <div className="flex items-center gap-3 min-w-0">
                {/* Mobile Back Button */}
                <button
                  type="button"
                  onClick={() => setMobilePane('list')}
                  className="md:hidden p-1.5 -ml-1 text-slate-600 hover:text-slate-900 rounded-full hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
                  aria-label="Back to conversations"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>

                {activeTab === 'place_room' ? (
                  <>
                    <div className="w-10 h-10 rounded-full bg-indigo-600 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-2xs" aria-hidden="true">
                      <House className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                        {locale === 'pl' ? 'Rozmowa domowa' : 'My Home Chat'}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {activePlace?.address || ''} · {locale === 'pl' ? 'Najemca i wynajmujący' : 'Tenant & landlord'}
                      </div>
                    </div>
                  </>
                ) : (
                  <>
                    {/* Profile avatar and real name */}
                    <div
                      className={`w-10 h-10 rounded-full border flex items-center justify-center font-bold text-xs shrink-0 select-none ${getAvatarStyle(
                        peerName(activeThread)
                      )}`}
                    >
                      {getInitials(peerName(activeThread))}
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                        {peerName(activeThread)}
                      </div>
                      <div className="text-[11px] text-slate-500 truncate">
                        {locale === 'pl' ? 'dotyczy' : 'about'} <span className="font-medium text-slate-700">{activePlaceTitle || ''}</span>
                      </div>
                    </div>
                  </>
                )}
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {activePlace && <button type="button" onClick={() => setShowDetails(v => !v)} aria-expanded={showDetails} className="p-2 rounded-full hover:bg-slate-100 text-slate-600" aria-label="Property details"><MapPin className="w-5 h-5" /></button>}
                {activeTab === 'place_room' && <Lock className="w-4 h-4 text-slate-500" />}
              </div>
            </div>

            {chatMissing && canRestore && activeThreadId && <button className="min-h-11 text-indigo-700" onClick={() => reopen(activeThreadId)}>{locale === 'pl' ? 'Przywróć rozmowę' : 'Restore conversation'}</button>}
            {chatMissing && !canRestore && <p role="status" className="p-3 text-sm">{locale === 'pl' ? 'Rozmowa niedostępna. Wybierz inną rozmowę.' : 'Conversation unavailable. Choose another chat.'}</p>}
            {activity && activePlace && (activeTab === 'place_room' ? isLandlord : !!activeThread) && (
              <ConversationApplications
                key={activeTab === 'place_room' ? activePlace.id : activeThreadId}
                p={byPlace.get(activePlace.id)}
                initialRequestId={initialPlaceId === activePlace.id ? initialRequestId : undefined}
                place={activePlace}
                threadId={activeTab === 'place_room' ? undefined : activeThread?.id}
                prospect={activeThread?.prospectId === devUser?.id}
                locale={locale}
              />
            )}

            {/* Messages Scroll Area (container-scoped, scroll-stabilized) */}
            <div
              ref={messagesContainerRef}
              onScroll={handleContainerScroll}
              className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5 space-y-3.5 bg-slate-50/30 overscroll-contain transition-[min-height] duration-200"
            >
              {messages.length === 0 ? (
                <div className="min-h-32 flex flex-col items-center justify-center text-center text-slate-400 space-y-2.5 px-4 py-5">
                  {activeTab === 'place_room' ? (
                    <div className="w-11 h-11 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 flex items-center justify-center" aria-hidden="true">
                      <Lock className="w-5 h-5" />
                    </div>
                  ) : (
                    <MessageSquare className="h-6 w-6 text-slate-500" aria-hidden="true" />
                  )}
                  <div className="space-y-1 max-w-sm">
                    <div className="text-sm leading-5 font-bold text-slate-800">
                      {activeTab === 'place_room'
                        ? (locale === 'pl' ? 'Brak prywatnych wiadomości' : 'No private messages yet')
                        : (locale === 'pl' ? 'Rozpocznij rozmowę' : 'Start the conversation')}
                    </div>
                    <div className="text-xs leading-[1.125rem] text-slate-500">
                      {activeTab === 'place_room'
                        ? (locale === 'pl'
                          ? 'Wiadomości widzą tylko najemca i właściciel tego lokalu.'
                          : 'Only the tenant and landlord of this home can read these messages.')
                        : (locale === 'pl'
                          ? 'Napisz pierwszą wiadomość. Onlo może pomóc, gdy jesteś niedostępny.'
                          : 'Send the first message. Onlo can help when you are unavailable.')}
                    </div>
                  </div>
                </div>
              ) : (
                messages.map((m, idx) => {
                  const isMe = m.authorId === devUser?.id;
                  const isOnlo = m.authorType === 'onlo';
                  const authorName = getMessageAuthorName(m);
                  const translatedBody = liveTranslations[`message:${m.id}`];
                  const hasTranslation = Boolean(translatedBody && translatedBody !== m.body);
                  const visibleBody = hasTranslation && !showOriginal[m.id] ? translatedBody : m.body;
                  const prevMsg = idx > 0 ? messages[idx - 1] : null;
                  const showDayDivider =
                    !prevMsg ||
                    getDayDividerLabel(m.createdAt) !== getDayDividerLabel(prevMsg.createdAt);

                  return (
                    <React.Fragment key={m.id}>
                      {/* Day divider */}
                      {showDayDivider && (
                        <div className="flex items-center justify-center my-3">
                          <span className="text-[11px] font-medium text-slate-500">
                            {getDayDividerLabel(m.createdAt)}
                          </span>
                        </div>
                      )}

                      <SwipeToDelete
                        deleteLabel={locale === 'pl' ? 'Usuń' : 'Delete'}
                        onDelete={() => hideMessageForMe(m)}
                        className="rounded-xl"
                        contentClassName="bg-slate-50"
                        showDesktopAction={false}
                      >
                      <div
                        className={`group/message flex flex-col px-1 py-0.5 ${
                          isMe ? 'items-end' : 'items-start'
                        } max-w-xl ${isMe ? 'ml-auto' : 'mr-auto'}`}
                      >
                        {isOnlo && (
                          <div className="flex items-center gap-2 text-[12px] font-semibold text-indigo-700 mb-1.5 px-1">
                            <span>Onlo · {locale === 'pl' ? 'Asystent mieszkaniowy AI' : 'AI housing assistant'}</span>
                          </div>
                        )}

                        {!isOnlo && !isMe && (showDayDivider || prevMsg?.authorId !== m.authorId) && (
                          <div className={`text-[10px] font-semibold text-slate-500 mb-1 px-1 ${isMe ? 'text-right' : 'text-left'}`}>
                            <span className="text-slate-700">{authorName}</span>
                          </div>
                        )}

                        {/* Message Bubble:
                            - Other participants on left in white
                            - Current user on right in indigo
                            - Onlo in light indigo
                        */}
                        <div
                          className={`px-4 py-2.5 rounded-2xl text-xs leading-relaxed shadow-2xs ${
                            isMe
                              ? 'bg-indigo-600 text-white rounded-br-sm'
                              : isOnlo
                              ? 'bg-indigo-50 border border-indigo-150 text-slate-900 rounded-bl-sm'
                              : 'bg-white border border-slate-200 text-slate-900 rounded-bl-sm'
                          }`}
                        >
                          <div className="whitespace-pre-wrap break-words">{visibleBody}</div>
                        </div>

                        {/* Timestamp & In-bubble Translate trigger */}
                        <div className="flex items-center gap-2 mt-1 px-1 text-[9px] text-slate-400">
                          <span>
                            {new Date(m.createdAt).toLocaleTimeString([], {
                              hour: '2-digit',
                              minute: '2-digit'
                            })}
                          </span>

                          {hasTranslation && (
                            <button
                              type="button"
                              onClick={() => setShowOriginal((current) => ({ ...current, [m.id]: !current[m.id] }))}
                              className="text-indigo-600 hover:text-indigo-800 hover:underline flex items-center gap-0.5 cursor-pointer"
                            >
                              <Globe className="w-2.5 h-2.5" />
                              <span>{showOriginal[m.id]
                                ? (locale === 'pl' ? 'Pokaż tłumaczenie' : 'Show translation')
                                : (locale === 'pl' ? 'Tłumaczenie Opus-MT · Oryginał' : 'Opus-MT translation · Original')}
                              </span>
                            </button>
                          )}
                          {!hasTranslation && isTranslating && (
                            <span>{locale === 'pl' ? 'Tłumaczenie…' : 'Translating…'}</span>
                          )}
                          <button
                            type="button"
                            onClick={() => void hideMessageForMe(m)}
                            aria-label={locale === 'pl' ? 'Usuń wiadomość tylko dla siebie' : 'Delete message for you only'}
                            title={locale === 'pl' ? 'Usuń tylko dla siebie' : 'Delete for you only'}
                            className="hidden h-7 w-7 place-items-center rounded-lg text-slate-400 opacity-0 transition duration-150 hover:bg-rose-50 hover:text-rose-700 focus:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 group-hover/message:grid group-hover/message:opacity-100 sm:grid"
                          >
                            <Trash2 size={13} aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                      </SwipeToDelete>
                    </React.Fragment>
                  );
                })
              )}

              {/* Typing indicator */}
              {/* Placement 2: While Onlo writes */}
              {isHelperLoading && (
                <div className="flex flex-col items-start mr-auto max-w-md animate-in fade-in">
                  <div className="flex items-center gap-1.5 text-[11px] font-semibold text-indigo-700 mb-1 px-1">
                    <span className="animate-pulse">{locale === 'pl' ? 'Onlo pisze…' : 'Onlo is typing…'}</span>
                  </div>
                  <div className="px-4 py-2.5 rounded-2xl rounded-bl-sm bg-indigo-50 border border-indigo-150 text-slate-800 text-xs shadow-2xs">
                    <div className="flex items-center gap-1.5 py-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce" />
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.2s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-indigo-500 animate-bounce [animation-delay:0.4s]" />
                      <span className="text-[11px] text-indigo-700 ml-1">Checking lease facts</span>
                    </div>
                  </div>
                </div>
              )}

              {isSending && (
                <div className="flex flex-col items-end ml-auto max-w-md animate-in fade-in">
                  <div className="px-4 py-2.5 rounded-2xl rounded-br-sm bg-indigo-600 text-white text-xs shadow-2xs">
                    <div className="flex items-center gap-1.5 py-0.5">
                      <span className="w-1.5 h-1.5 rounded-full bg-white/80 animate-bounce" />
                      <span className="w-1.5 h-1.5 rounded-full bg-white/80 animate-bounce [animation-delay:0.2s]" />
                      <span className="w-1.5 h-1.5 rounded-full bg-white/80 animate-bounce [animation-delay:0.4s]" />
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* 3. Composer (Always docked at the bottom, never covered by any floating panel) */}
            <div className="p-3 sm:p-4 border-t border-slate-200/90 bg-white space-y-2.5 shrink-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
              {composerStatus && (
                <div role="status" className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-700">
                  <div>{composerStatus.message}</div>
                  <div className="flex items-center justify-end gap-3 mt-1">
                    {composerStatus.source === 'onlo' && <button type="button" disabled={isHelperLoading} onClick={handleAskOnloNow} className="min-h-8 font-semibold text-indigo-700">{locale === 'pl' ? 'Spróbuj ponownie' : 'Try again'}</button>}
                    <button type="button" onClick={() => setComposerStatus(null)} className="min-h-8 text-slate-600">{locale === 'pl' ? 'Zamknij' : 'Dismiss'}</button>
                  </div>
                </div>
              )}
              {/* Inquiry helpers stay collapsed until requested and never act on the private room. */}
              {activeTab === 'prospects' && (
                <div className="text-xs space-y-2">
                  <button
                    type="button"
                    onClick={() => setIsComposerToolsExpanded((expanded) => !expanded)}
                    className="min-h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600"
                    aria-label="Onlo assistant"
                    aria-expanded={isComposerToolsExpanded}
                    aria-controls="message-writing-tools"
                  >
                    <span className="text-xs font-semibold">Onlo</span>

                    {isComposerToolsExpanded ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
                  </button>
                  {isComposerToolsExpanded && (
                    <div id="message-writing-tools" className="flex items-center gap-2 flex-wrap" role="group" aria-label={locale === 'pl' ? 'Narzędzia pisania wiadomości' : 'Onlo assistant'}>
                      {(isTenant || isLandlord) && activeThread?.handledBy === 'onlo' && <button type="button" onClick={handleTakeOver} disabled={isTakingOver} className="min-h-9 px-3 py-2 rounded-full bg-slate-100 disabled:opacity-60">{isTakingOver ? (locale === 'pl' ? 'Przejmowanie…' : 'Taking over…') : (locale === 'pl' ? 'Odpowiedz samodzielnie' : 'Reply myself')}</button>}
                      <button
                        type="button"
                        disabled={isHelperLoading}
                        onClick={handleAskOnloNow}
                        className="min-h-8 px-3 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition-colors flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                      >
                        <span>{locale === 'pl' ? 'Poproś Onlo' : 'Ask Onlo now'}</span>
                      </button>
                    </div>
                  )}
                </div>
              )}

              {/* Pill input with round indigo send button */}
              <form onSubmit={handleSend} className="flex items-end gap-2">
                <label htmlFor="conversation-message" className="sr-only">{locale === 'pl' ? 'Wiadomość' : 'Message'}</label>
                <textarea
                  ref={composerRef}
                  id="conversation-message"
                  disabled={!recipient}
                  rows={1}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing && window.matchMedia('(hover: hover) and (pointer: fine)').matches) {
                      e.preventDefault();
                      e.currentTarget.form?.requestSubmit();
                    }
                  }}
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  placeholder={locale === 'pl' ? 'Wiadomość…' : 'Message…'}
                  className="flex-1 min-w-0 min-h-11 box-border resize-none px-4 py-[11px] rounded-[22px] border border-slate-300 focus:outline-none focus:ring-2 focus:ring-indigo-600 text-base md:text-sm leading-5 text-slate-900 bg-slate-50 focus:bg-white transition-colors break-words"
                />
                <button
                  type="submit"
                  disabled={!recipient || !inputText.trim() || isSending}
                  aria-busy={isSending}
                  className="w-11 h-11 rounded-full bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center transition-colors shadow-2xs shrink-0 cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
                  aria-label="Send message"
                >
                  <Send className="w-4 h-4" />
                </button>
              </form>

              {/* One-line safety/privacy note follows the active conversation type. */}
              <div className={`${activeTab === 'place_room' || isComposerToolsExpanded ? 'flex' : 'hidden'} text-[11px] text-slate-600 text-center items-center justify-center gap-1.5`}>
                {activeTab === 'place_room' ? <Lock className="w-3 h-3 text-slate-600 shrink-0" /> : <Shield className="w-3 h-3 text-slate-600 shrink-0" />}
                <span>{activeTab === 'place_room'
                  ? (locale === 'pl' ? 'Prywatna rozmowa najemcy i wynajmującego.' : 'Private conversation between tenant and landlord.')
                  : (locale === 'pl' ? 'Onlo nie uzgadnia cen, terminów ani oględzin.' : 'Onlo never agrees to prices, dates or viewings.')}</span>
              </div>
            </div>
          </section>

          {/* PANE 3: Place Context (300px, hidden below 1180px) */}
          <section
            aria-label="Place context"
            className={`${showDetails && activePlace ? 'flex' : 'hidden'} fixed inset-0 z-50 md:static md:z-auto md:w-[300px] shrink-0 border-l border-slate-200/90 flex-col h-full bg-white overflow-y-auto p-4 space-y-4`}
          >
            <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
              Place details <button type="button" onClick={() => setShowDetails(false)} className="float-right text-indigo-600">Close</button>
            </div>

            {/* Thumbnail photo */}
            {activePlace?.photos?.[0] && (
              <div className="relative rounded-2xl overflow-hidden aspect-4/3 border border-slate-200/80 shadow-2xs">
                <img
                  src={activePlace.photos[0]}
                  alt={activePlace.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-2 left-2 px-2.5 py-1 rounded-full bg-slate-900/80 backdrop-blur-xs text-white text-[10px] font-bold">
                  {formatPLN(activePlace.rentPLN, locale)} / mo
                </div>
              </div>
            )}

            {/* Title & Address */}
            <div>
              <h2 className="text-sm font-bold text-slate-900 leading-snug">
                {activePlace?.title || 'Relok8 Place'}
              </h2>
              <div className="text-xs text-slate-500 flex items-center gap-1 mt-1">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span className="truncate">{activePlace?.address || 'Lublin, Poland'}</span>
              </div>
            </div>

            {/* Financials & Dates Card */}
            <div className="bg-white rounded-2xl border border-slate-200/80 p-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Rent</span>
                <span className="font-bold text-slate-900">
                  {activePlace ? formatPLN(activePlace.rentPLN, locale) : ''}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Utilities / czynsz</span>
                <span className="font-semibold text-slate-700">
                  {billsLabel(activePlace?.billsMode || (activePlace?.billsIncluded ? 'included' : undefined), activePlace?.fixedBillsPLN, locale)}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500">Available from</span>
                <span className="font-semibold text-slate-700">
                  {activePlace?.availableFrom || 'Immediate'}
                </span>
              </div>
            </div>

            {/* University Commute Note */}
            {activePlace?.commuteNote && (
              <div className="bg-indigo-50/70 border border-indigo-100 rounded-2xl p-3 text-xs text-indigo-950 space-y-1">
                <div className="font-bold flex items-center gap-1.5 text-indigo-700">
                  <Clock className="w-3.5 h-3.5" />
                  <span>Commute</span>
                </div>
                <div className="text-[11px] leading-relaxed text-indigo-900">
                  {activePlace.commuteNote}
                </div>
              </div>
            )}

            {/* People in this home */}
            <div className="space-y-2">
              <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                {locale === 'pl' ? 'Osoby w tym domu' : 'People in this home'}
              </div>
              <div className="bg-white rounded-2xl border border-slate-200/80 p-3 space-y-2 text-xs">
                {[
                  {
                    name: tenantName,
                    role: locale === 'pl' ? 'Obecny najemca' : 'Current tenant',
                    avatarClass: 'bg-emerald-100 text-emerald-700',
                    badgeClass: 'text-emerald-700 bg-emerald-50 border-emerald-200',
                  },
                  {
                    name: landlordName,
                    role: locale === 'pl' ? 'Wynajmujący' : 'Landlord',
                    avatarClass: 'bg-amber-100 text-amber-700',
                    badgeClass: 'text-amber-700 bg-amber-50 border-amber-200',
                  },
                ].map((person) => (
                  <div key={person.role} className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2 min-w-0">
                      <div className={`w-6 h-6 rounded-full font-bold text-[10px] flex items-center justify-center shrink-0 ${person.avatarClass}`} aria-hidden="true">
                        {getInitials(person.name)}
                      </div>
                      <span className="font-semibold text-slate-800 truncate">{person.name}</span>
                    </div>
                    <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full border shrink-0 ${person.badgeClass}`}>
                      {person.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* View full listing link */}
            {onOpenListing && activePlace && activePlace.publicationStatus === 'AVAILABLE' && (
              <button
                type="button"
                onClick={() => onOpenListing(activePlace.id)}
                className="w-full py-2.5 rounded-full bg-white hover:bg-slate-50 border border-slate-300 text-slate-800 font-bold text-xs flex items-center justify-center gap-1.5 transition-colors shadow-2xs cursor-pointer"
              >
                <span>View listing</span>
                <ExternalLink className="w-3.5 h-3.5 text-slate-500" />
              </button>
            )}
          </section>

        </div>
      </main>
      <UndoToast
        action={undoAction}
        onClear={clearUndo}
        undoLabel={locale === 'pl' ? 'Cofnij' : 'Undo'}
        closeLabel={locale === 'pl' ? 'Zamknij' : 'Close'}
      />
    </div>
  );
};
