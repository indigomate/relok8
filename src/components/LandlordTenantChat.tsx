import { useEffect, useState } from 'react';
import { useUser } from '@clerk/react';
import { useMutation, useQuery } from 'convex/react';
import { MessageSquare, Send } from 'lucide-react';
import { api } from '../../convex/_generated/api';
import type { Message } from '../types/relok8';
import type { SupportedLocale } from '../utils/formatters';

/** Private property channel. No prospect thread data or AI translation is loaded. */
export function LandlordTenantChat({ placeId, locale }: { placeId: string; locale: SupportedLocale }) {
  const pl = locale === 'pl';
  const say = (en: string, po: string) => pl ? po : en;
  const { user } = useUser();
  const messages = useQuery(api.domain.read, { operation: 'roomMessages', input: { placeId } }) as Message[] | undefined;
  const write = useMutation(api.domain.write);
  const [body, setBody] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const lastMessageAt = messages?.[messages.length - 1]?.createdAt;
  useEffect(() => {
    if (typeof lastMessageAt === 'number') void write({ operation: 'markRoomRead', input: { placeId, readThrough: lastMessageAt } }).catch(() => {});
  }, [write, placeId, lastMessageAt]);
  return (
    <section id="tenant-chat" className="space-y-3 rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
      <div className="flex items-center gap-2"><MessageSquare size={18} className="text-indigo-600" aria-hidden="true"/><h3 className="!text-base !leading-snug font-semibold">{say('Tenant messages', 'Wiadomości od najemcy')}</h3></div>
      <p className="!text-xs !leading-snug text-slate-600">{say('Only you and the connected tenant can read this conversation.', 'Tę rozmowę możesz czytać tylko Ty i połączony najemca.')}</p>
      <div className="max-h-80 min-h-24 overflow-y-auto space-y-3 rounded-lg bg-slate-50 p-3" aria-label={say('Conversation', 'Rozmowa')}>
        {messages === undefined ? <p role="status">{say('Loading messages…', 'Wczytywanie wiadomości…')}</p> : messages.length === 0 ? <p className="!text-sm">{say('Start a private conversation with your tenant.', 'Rozpocznij prywatną rozmowę z najemcą.')}</p> : messages.map(message => (
          <div key={message.id} className={message.authorId === user?.id ? 'flex justify-end' : 'flex justify-start'}>
            <div className={`max-w-[85%] rounded-xl px-3 py-2 break-words whitespace-pre-wrap ${message.authorId === user?.id ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-900'}`}>
              <span className="block text-xs font-medium opacity-80">{message.authorId === user?.id ? say('You', 'Ty') : message.authorName || say('Tenant', 'Najemca')}</span>
              <span className="block text-sm">{message.body}</span>
            </div>
          </div>
        ))}
      </div>
      {error && <p role="alert" className="!text-sm text-rose-700">{error}</p>}
      <form className="flex items-end gap-2" onSubmit={async event => {
        event.preventDefault();
        if (!body.trim() || busy) return;
        setBusy(true); setError('');
        try { await write({ operation: 'roomMessage', input: { placeId, body: body.trim() } }); setBody(''); }
        catch { setError(say('Could not send your message. Please try again.', 'Nie udało się wysłać wiadomości. Spróbuj ponownie.')); }
        finally { setBusy(false); }
      }}>
        <textarea value={body} onChange={event => setBody(event.target.value)} maxLength={10000} rows={2} className="min-w-0 flex-1 resize-y rounded-xl border border-slate-300 p-3 text-sm focus:ring-2 focus:ring-indigo-600" placeholder={say('Message your tenant…', 'Napisz do najemcy…')} aria-label={say('Message your tenant', 'Napisz do najemcy')}/>
        <button type="submit" disabled={busy || !body.trim()} aria-label={say('Send message', 'Wyślij wiadomość')} className="min-h-11 min-w-11 rounded-xl bg-indigo-600 text-white grid place-items-center disabled:opacity-50"><Send size={18}/></button>
      </form>
    </section>
  );
}
