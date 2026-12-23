import React, { useEffect, useId, useRef, useState } from 'react';
import { ArrowUp, Brain, LockKeyhole, RotateCcw, ThumbsDown, ThumbsUp, X } from 'lucide-react';
import { backend } from '../lib/backend';
import { api } from '../../convex/_generated/api';
import { OnloAvatar, OnloState } from './OnloAvatar';
import { TypewriterText } from './TypewriterText';
import { SupportedLocale } from '../utils/formatters';

interface OnloGlobalWidgetProps {
  locale?: SupportedLocale;
  isOpen: boolean;
  compactMobile?: boolean;
  companyMode?: boolean;
  autoOpenOnScroll?: boolean;
  isAuthenticated: boolean;
  onOpenChange: (open: boolean) => void;
  onRequireLogin: () => void;
}

interface ChatMessage {
  id: string;
  sender: 'user' | 'onlo';
  text: string;
  timestamp: number;
  sources?: Array<{ id: string; label: string; url?: string; kind: 'official' | 'internal' }>;
  runId?: string;
  confidence?: 'verified' | 'partial' | 'unverified';
  animate?: boolean;
}

const EXIT_DURATION = 190;

function greeting(locale: SupportedLocale, companyMode = false): ChatMessage {
  return {
    id: 'init-global-onlo',
    sender: 'onlo',
    text: companyMode
      ? locale === 'pl'
        ? 'Cześć, tu Onlo. Pokażę Ci Relok8.'
        : 'Hi, I’m Onlo. How can I help with Relok8?'
      : locale === 'pl'
      ? 'Cześć, tu Onlo. Pomogę Ci znaleźć mieszkanie i zrozumieć najem w Polsce.'
      : 'Hi, I’m Onlo. I can help you find a home and make sense of renting in Poland.',
    timestamp: Date.now(),
  };
}

export const OnloGlobalWidget: React.FC<OnloGlobalWidgetProps> = ({
  locale = 'en',
  compactMobile = false,
  companyMode = false,
  autoOpenOnScroll = false,
  isOpen,
  isAuthenticated,
  onOpenChange,
  onRequireLogin,
}) => {
  const canChat = companyMode || isAuthenticated;
  const guestChat = companyMode && !isAuthenticated;
  const [visitorId] = useState(() => {
    try {
      const existing = sessionStorage.getItem('r8_company_onlo_visitor');
      if (existing) return existing;
      const next = crypto.randomUUID();
      sessionStorage.setItem('r8_company_onlo_visitor', next);
      return next;
    } catch {
      return crypto.randomUUID();
    }
  });
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isMounted, setIsMounted] = useState(isOpen);
  const [isVisible, setIsVisible] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>(() => [greeting(locale, companyMode)]);
  const [sessionId, setSessionId] = useState<string | null>(() => {
    if (!isAuthenticated) return null;
    try { return localStorage.getItem('r8_onlo_general_session'); } catch { return null; }
  });
  const [ratedRuns, setRatedRuns] = useState<Set<string>>(() => new Set());
  const [memoryEnabled, setMemoryEnabled] = useState(false);
  const [typedMessageIds, setTypedMessageIds] = useState<Set<string>>(() => new Set());
  const messagesEndRef = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  const sessionCreatedLocallyRef = useRef(false);
  const hasAutoOpenedRef = useRef(false);
  const onOpenChangeRef = useRef(onOpenChange);
  onOpenChangeRef.current = onOpenChange;

  useEffect(() => {
    if (!autoOpenOnScroll) return;
    try {
      if (sessionStorage.getItem('r8_company_onlo_autogreet') === 'true') {
        hasAutoOpenedRef.current = true;
        return;
      }
    } catch {}
    const handleScroll = () => {
      if (hasAutoOpenedRef.current) {
        window.removeEventListener('scroll', handleScroll);
        return;
      }
      if (window.scrollY < 120) return;
      hasAutoOpenedRef.current = true;
      try { sessionStorage.setItem('r8_company_onlo_autogreet', 'true'); } catch {}
      onOpenChangeRef.current(true);
      window.removeEventListener('scroll', handleScroll);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, [autoOpenOnScroll]);

  const [widgetState, setWidgetState] = useState<OnloState>(() => {
    try {
      const hasSeenHello = sessionStorage.getItem('r8_onlo_hello_shown');
      if (!hasSeenHello) {
        sessionStorage.setItem('r8_onlo_hello_shown', 'true');
        return 'hello';
      }
    } catch {}
    return 'idle';
  });

  useEffect(() => {
    setMessages((previous) => previous.length === 1 && previous[0].id === 'init-global-onlo'
      ? [greeting(locale, companyMode)]
      : previous);
  }, [locale, companyMode]);

  useEffect(() => {
    if (!isAuthenticated || !sessionId) return;
    if (sessionCreatedLocallyRef.current) {
      sessionCreatedLocallyRef.current = false;
      return;
    }
    let cancelled = false;
    backend().query((api as any).onloSessions.messages, { sessionId }).then((history: any[]) => {
      if (cancelled || !history.length) return;
      setMessages(history.map((message) => ({
        id: String(message._id),
        sender: message.role === 'user' ? 'user' : 'onlo',
        text: message.content,
        timestamp: message.createdAt,
        sources: message.sources,
        runId: message.runId ? String(message.runId) : undefined,
      })));
    }).catch(() => {
      try { localStorage.removeItem('r8_onlo_general_session'); } catch {}
      setSessionId(null);
    });
    return () => { cancelled = true; };
  }, [isAuthenticated, sessionId]);

  useEffect(() => {
    if (!isAuthenticated) return;
    backend().query((api as any).onloSessions.myPreferences, {}).then((preferences: any) => {
      setMemoryEnabled(Boolean(preferences?.memoryEnabled));
    }).catch(() => {});
  }, [isAuthenticated]);

  useEffect(() => {
    let frame = 0;
    let timer = 0;
    if (isOpen) {
      setIsMounted(true);
      frame = window.requestAnimationFrame(() => setIsVisible(true));
    } else {
      setIsVisible(false);
      timer = window.setTimeout(() => setIsMounted(false), EXIT_DURATION);
    }
    return () => {
      window.cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const previousOverflow = document.body.style.overflow;
    const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    document.body.style.overflow = 'hidden';
    const focusTimer = window.setTimeout(() => {
      if (canChat) inputRef.current?.focus();
      else panelRef.current?.querySelector<HTMLButtonElement>('[data-onlo-login]')?.focus();
    }, 220);

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onOpenChange(false);
        return;
      }
      if (event.key !== 'Tab' || !panelRef.current) return;
      const focusable = Array.from(panelRef.current.querySelectorAll<HTMLElement>(
        'button:not([disabled]), input:not([disabled]), textarea:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
      ));
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };

    document.addEventListener('keydown', onKeyDown);
    return () => {
      window.clearTimeout(focusTimer);
      document.body.style.overflow = previousOverflow;
      document.removeEventListener('keydown', onKeyDown);
      (previousFocus || triggerRef.current)?.focus();
    };
  }, [canChat, isOpen, onOpenChange]);

  useEffect(() => {
    if (!isOpen || !messagesEndRef.current) return;
    messagesEndRef.current.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'nearest',
    });
  }, [messages, isOpen, isLoading]);

  const handleSend = async (questionText: string) => {
    const trimmed = questionText.trim();
    if (!trimmed || isLoading) return;
    if (!canChat) {
      onRequireLogin();
      return;
    }

    const userMsg: ChatMessage = {
      id: `usr-${crypto.randomUUID()}`,
      sender: 'user',
      text: trimmed,
      timestamp: Date.now(),
    };
    setMessages((previous) => [...previous, userMsg]);
    setInput('');
    if (inputRef.current) inputRef.current.style.height = 'auto';
    setIsLoading(true);
    setWidgetState('thinking');

    try {
      const data = guestChat
        ? await backend().action((api as any).services.askCompany, {
            question: trimmed,
            locale: locale === 'pl' ? 'pl' : 'en',
            visitorId,
            history: messages.slice(1).slice(-4).map(({ sender, text }) => ({ sender, text: text.slice(0, 500) })),
          })
        : await backend().action((api as any).services.ask, { question: trimmed, locale, ...(sessionId ? { sessionId } : {}) });
      if (isAuthenticated && 'sessionId' in data && data.sessionId !== sessionId) {
        sessionCreatedLocallyRef.current = true;
        setSessionId(data.sessionId);
        try { localStorage.setItem('r8_onlo_general_session', data.sessionId); } catch {}
      }
      setMessages((previous) => [...previous, {
        id: `onlo-${crypto.randomUUID()}`,
        sender: 'onlo',
        text: data.answer || (locale === 'pl' ? 'W czym mogę jeszcze pomóc?' : 'What else can I help with?'),
        timestamp: Date.now(),
        sources: data.sources,
        runId: 'runId' in data ? data.runId : undefined,
        confidence: 'confidence' in data ? data.confidence : undefined,
        animate: true,
      }]);
      setWidgetState('happy');
      window.setTimeout(() => setWidgetState('idle'), 1800);
    } catch {
      setMessages((previous) => [...previous, {
        id: `error-${crypto.randomUUID()}`,
        sender: 'onlo',
        text: locale === 'pl'
          ? 'Nie udało mi się teraz odpowiedzieć. Spróbuj ponownie za chwilę.'
          : 'I couldn’t answer just now. Please try again in a moment.',
        timestamp: Date.now(),
        animate: true,
      }]);
      setWidgetState('idle');
    } finally {
      setIsLoading(false);
    }
  };

  const rateAnswer = async (runId: string, feedback: 'helpful' | 'not_helpful') => {
    if (ratedRuns.has(runId)) return;
    await backend().mutation((api as any).onloSessions.rateRun, { runId, feedback });
    setRatedRuns((previous) => new Set(previous).add(runId));
  };

  const toggleMemory = async () => {
    const next = !memoryEnabled;
    await backend().mutation((api as any).onloSessions.updatePreferences, { memoryEnabled: next, locale });
    setMemoryEnabled(next);
  };

  const clearConversation = async () => {
    if (isAuthenticated) {
      if (sessionId) await backend().mutation((api as any).onloSessions.deleteSession, { sessionId });
      try { localStorage.removeItem('r8_onlo_general_session'); } catch {}
    }
    setSessionId(null);
    setTypedMessageIds(new Set());
    setMessages([greeting(locale, companyMode)]);
  };

  return (
    <>
      <aside
        aria-label={locale === 'pl' ? 'Asystent Onlo' : 'Onlo assistant'}
        className={`onlo-assistant-float fixed bottom-[calc(4.75rem+env(safe-area-inset-bottom,0px))] md:bottom-6 right-3 sm:right-4 md:right-6 z-40 select-none font-sans ${companyMode ? 'onlo-company-mode' : ''}`}
      >
        <button
          ref={triggerRef}
          type="button"
          onClick={() => {
            if (companyMode) {
              hasAutoOpenedRef.current = true;
              try { sessionStorage.setItem('r8_company_onlo_autogreet', 'true'); } catch {}
            }
            onOpenChange(!isOpen);
          }}
          className={`onlo-launcher min-h-11 rounded-full flex items-center justify-center gap-2.5 bg-slate-950 hover:bg-slate-800 text-white border border-white/10 shadow-[0_12px_32px_rgba(15,23,42,0.22)] cursor-pointer ${companyMode ? 'w-12 h-12 p-0' : compactMobile ? 'w-12 h-12 p-0 md:w-auto md:h-auto md:px-4' : 'px-3.5 sm:px-4'}`}
          aria-label={locale === 'pl' ? 'Zapytaj Onlo' : 'Ask Onlo'}
          aria-haspopup="dialog"
          aria-expanded={isOpen}
          aria-controls="onlo-global-dialog"
        >
          <span className="relative">
            <OnloAvatar size={28} variant="avatar" state={widgetState} title="" />
            <span className="absolute -bottom-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-emerald-400 border-2 border-slate-950" />
          </span>
          <span className={`text-xs font-bold tracking-tight ${companyMode ? 'hidden' : compactMobile ? 'hidden md:inline' : ''}`}>
            {locale === 'pl' ? 'Zapytaj Onlo' : 'Ask Onlo'}
          </span>
        </button>
      </aside>

      {isMounted && (
        <div
          className="onlo-overlay fixed inset-0 z-50 flex items-end justify-end bg-slate-950/35 backdrop-blur-[3px] sm:p-5 md:p-6"
          data-state={isVisible ? 'open' : 'closed'}
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) onOpenChange(false);
          }}
        >
          <div
            ref={panelRef}
            id="onlo-global-dialog"
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            className="onlo-panel w-full sm:w-[440px] h-[min(94dvh,840px)] sm:h-[min(760px,calc(100dvh-2.5rem))] bg-white rounded-t-[28px] sm:rounded-[28px] border border-slate-200/80 flex flex-col overflow-hidden font-sans"
          >
            <header className="onlo-chat-header">
              <div className="flex min-w-0 items-center gap-3">
                <span className="onlo-chat-avatar relative shrink-0">
                  <OnloAvatar size={40} variant="avatar" state={isLoading ? 'thinking' : widgetState} title="" />
                  <span className="absolute -bottom-0.5 -right-0.5 h-3 w-3 rounded-full border-2 border-white bg-emerald-500" />
                </span>
                <div className="min-w-0">
                  <h2 id={titleId} className="text-[15px] font-bold tracking-tight text-slate-950">Onlo</h2>
                  <p id={descriptionId} className={`onlo-chat-presence ${isLoading ? 'is-thinking' : ''}`}>{isLoading ? (locale === 'pl' ? 'Zaraz odpowiem' : 'Working on a reply') : (locale === 'pl' ? 'Jestem tutaj, gdy potrzebujesz' : 'Here when you need me')}</p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                {isAuthenticated && (
                  <button type="button" onClick={toggleMemory} className={`onlo-chat-tool ${memoryEnabled ? 'is-active' : ''}`} aria-label={memoryEnabled ? (locale === 'pl' ? 'Wyłącz pamięć osobistą' : 'Turn personal memory off') : (locale === 'pl' ? 'Włącz pamięć osobistą' : 'Turn personal memory on')} title={memoryEnabled ? (locale === 'pl' ? 'Pamięć osobista włączona' : 'Personal memory on') : (locale === 'pl' ? 'Pamięć osobista wyłączona' : 'Personal memory off')}>
                    <Brain className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                {canChat && (
                  <button type="button" onClick={clearConversation} disabled={isLoading} className="onlo-chat-tool" aria-label={locale === 'pl' ? 'Wyczyść rozmowę' : 'Clear conversation'} title={locale === 'pl' ? 'Wyczyść rozmowę' : 'Clear conversation'}>
                    <RotateCcw className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
                <button type="button" onClick={() => onOpenChange(false)} className="onlo-chat-tool" aria-label={locale === 'pl' ? 'Zamknij czat Onlo' : 'Close Onlo chat'}>
                  <X className="h-[18px] w-[18px]" aria-hidden="true" />
                </button>
              </div>
            </header>

            <div className="onlo-chat-thread min-h-0 flex-1 overflow-y-auto px-3 py-4 sm:px-5 sm:py-5 space-y-5 overscroll-contain" aria-live="polite" aria-busy={isLoading}>
              {messages.map((message) => {
                const isUser = message.sender === 'user';
                const shouldType = !isUser && Boolean(message.animate);
                const revealDetails = !shouldType || typedMessageIds.has(message.id);
                return (
                  <div key={message.id} className={`onlo-message-entry flex ${isUser ? 'justify-end' : 'items-start gap-2.5'}`}>
                    {!isUser && <OnloAvatar size={26} variant="avatar" state="static" title="" className="mt-0.5" />}
                    <div className={`max-w-[84%] ${isUser ? '' : 'space-y-1'}`}>
                      {!isUser && (
                        <div className="flex items-center gap-1.5 px-0.5">
                          <span className="text-[11px] font-bold text-slate-900">Onlo</span>
                          <time className="text-[10px] text-slate-400" dateTime={new Date(message.timestamp).toISOString()}>
                            {new Date(message.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </time>
                        </div>
                      )}
                      <div className={`onlo-chat-bubble whitespace-pre-wrap rounded-2xl px-3.5 py-2.5 text-[14px] leading-[1.65] ${isUser ? 'onlo-user-bubble rounded-br-md text-white' : 'onlo-assistant-bubble rounded-tl-md text-slate-800'}`}>
                        {isUser ? message.text : (
                          <TypewriterText
                            text={message.text}
                            animate={shouldType}
                            onProgress={shouldType ? () => messagesEndRef.current?.scrollIntoView({ block: 'nearest' }) : undefined}
                            onComplete={shouldType ? () => setTypedMessageIds((previous) => new Set(previous).add(message.id)) : undefined}
                          />
                        )}
                      </div>
                      {revealDetails && !isUser && message.sources && message.sources.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1" aria-label={locale === 'pl' ? 'Źródła odpowiedzi' : 'Answer sources'}>
                          {message.sources.map((source, index) => source.url ? (
                            <a
                              key={`${source.id}-${index}`}
                              href={source.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex min-h-7 items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-semibold text-indigo-700 hover:border-indigo-300 hover:bg-indigo-50"
                            >
                              {source.label}
                            </a>
                          ) : (
                            <span key={`${source.id}-${index}`} className="inline-flex min-h-7 items-center rounded-full border border-slate-200 bg-white px-2.5 py-1 text-[10px] font-semibold text-slate-600">
                              {source.label}
                            </span>
                          ))}
                        </div>
                      )}
                      {revealDetails && !isUser && message.confidence && (
                        <div className="flex items-center gap-2 pt-1 text-[10px] text-slate-500">
                          <span className={`rounded-full border px-2 py-0.5 font-semibold ${message.confidence === 'verified' ? 'border-emerald-200 bg-emerald-50 text-emerald-700' : message.confidence === 'partial' ? 'border-amber-200 bg-amber-50 text-amber-700' : 'border-slate-200 bg-slate-50 text-slate-600'}`}>
                            {message.confidence === 'verified'
                              ? (locale === 'pl' ? 'Oparte na źródłach' : 'Source-backed')
                              : message.confidence === 'partial'
                                ? (locale === 'pl' ? 'Częściowo potwierdzone' : 'Partially verified')
                                : (locale === 'pl' ? 'Wymaga potwierdzenia' : 'Needs confirmation')}
                          </span>
                        </div>
                      )}
                      {revealDetails && !isUser && message.runId && (
                        <div className="flex items-center gap-1.5 pt-1 text-[10px] text-slate-400">
                          {ratedRuns.has(message.runId) ? (
                            <span>{locale === 'pl' ? 'Dziękujemy za opinię' : 'Thanks for the feedback'}</span>
                          ) : (
                            <>
                              <span>{locale === 'pl' ? 'Pomocne?' : 'Helpful?'}</span>
                              <button type="button" onClick={() => rateAnswer(message.runId!, 'helpful')} className="onlo-chat-feedback" aria-label={locale === 'pl' ? 'Pomocna odpowiedź' : 'Helpful answer'}><ThumbsUp className="h-3.5 w-3.5" /></button>
                              <button type="button" onClick={() => rateAnswer(message.runId!, 'not_helpful')} className="onlo-chat-feedback" aria-label={locale === 'pl' ? 'Niepomocna odpowiedź' : 'Unhelpful answer'}><ThumbsDown className="h-3.5 w-3.5" /></button>
                            </>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}

              {isLoading && (
                <div className="onlo-message-entry flex items-start gap-2.5" role="status" aria-label={locale === 'pl' ? 'Onlo przygotowuje odpowiedź' : 'Onlo is preparing a reply'}>
                  <OnloAvatar size={26} variant="avatar" state="thinking" title="" className="mt-0.5" />
                  <div className="onlo-thinking-bubble inline-flex items-center gap-2 px-3.5 py-2.5 rounded-2xl rounded-tl-md text-xs">
                    <span className="onlo-typing-dot" />
                    <span className="onlo-typing-dot [animation-delay:140ms]" />
                    <span className="onlo-typing-dot [animation-delay:280ms]" />
                    <span className="font-medium ml-1">{locale === 'pl' ? 'Przygotowuję odpowiedź' : 'Preparing a reply'}</span>
                  </div>
                </div>
              )}
              <div ref={messagesEndRef} />
            </div>

            <div className="onlo-chat-composer-wrap shrink-0">
              {canChat ? (
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    handleSend(input);
                  }}
                  className="onlo-chat-composer"
                >
                  <label htmlFor="onlo-global-input" className="sr-only">
                    {locale === 'pl' ? 'Wiadomość do Onlo' : 'Message Onlo'}
                  </label>
                  <textarea
                    ref={inputRef}
                    id="onlo-global-input"
                    value={input}
                    rows={1}
                    onChange={(event) => {
                      setInput(event.target.value);
                      event.currentTarget.style.height = 'auto';
                      event.currentTarget.style.height = `${Math.min(event.currentTarget.scrollHeight, 128)}px`;
                    }}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' && !event.shiftKey) {
                        event.preventDefault();
                        if (input.trim() && !isLoading) handleSend(input);
                      }
                    }}
                    placeholder={locale === 'pl' ? 'Napisz do Onlo…' : 'Message Onlo…'}
                    maxLength={3000}
                    className="onlo-chat-input"
                  />
                  <button
                    type="submit"
                    disabled={!input.trim() || isLoading}
                    aria-label={locale === 'pl' ? 'Wyślij wiadomość' : 'Send message'}
                    className="onlo-chat-send"
                  >
                    <ArrowUp className="w-4.5 h-4.5 stroke-[2.2]" />
                  </button>
                </form>
              ) : (
                <div className="onlo-chat-login flex items-center gap-3">
                  <span className="w-9 h-9 rounded-lg bg-white border border-indigo-100 text-indigo-600 flex items-center justify-center shrink-0">
                    <LockKeyhole className="w-4 h-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs font-bold text-slate-900">{locale === 'pl' ? 'Zaloguj się, aby porozmawiać' : 'Sign in to chat with Onlo'}</p>
                    <p className="text-[11px] text-slate-500">{locale === 'pl' ? 'Zaloguj się, aby rozpocząć rozmowę.' : 'Sign in to start a conversation.'}</p>
                  </div>
                  <button
                    data-onlo-login
                    type="button"
                    onClick={onRequireLogin}
                    className="min-h-10 px-3 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold cursor-pointer"
                  >
                    {locale === 'pl' ? 'Zaloguj' : 'Sign in'}
                  </button>
                </div>
              )}
              <p className="onlo-chat-note">
                {guestChat
                  ? (locale === 'pl' ? 'Czat gościa. Nie podawaj danych osobowych.' : 'Guest chat. Keep personal details private.')
                  : (locale === 'pl' ? 'Wskazówki informacyjne — potwierdź warunki w umowie.' : 'General guidance — confirm important terms in your agreement.')}
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
