import { useRef, useState } from 'react';
import { Paperclip } from 'lucide-react';
import { api } from '../../convex/_generated/api';
import { backend } from '../lib/backend';
import { extractListingDraft, type ListingAgentPatch, type ListingAgentStep as Step } from '../utils/listingAgent';
import { importListingFile } from '../utils/listingImport';
import type { SupportedLocale } from '../utils/formatters';
import { Button, Textarea } from './ui';

type Props = {
  step: Step;
  locale: SupportedLocale;
  title: string;
  missing?: string;
  onApply: (patch: ListingAgentPatch) => void;
  busy: boolean;
  onBusyChange: (busy: boolean) => void;
};

export function ListingAgentStep(props: Props) {
  const [assisted, setAssisted] = useState(false);
  const pl = props.locale === 'pl';

  return (
    <div data-listing-agent-step={props.step} className="space-y-5">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <h2 tabIndex={-1} id="listing-step-title" className="scroll-mt-24 text-xl font-bold tracking-tight outline-none">
          {props.title}
        </h2>
        <fieldset className="grid grid-cols-2 rounded-xl bg-slate-100 p-1 sm:w-60">
          <legend className="sr-only">{pl ? 'Sposób wprowadzania danych' : 'Entry method'}</legend>
          {[pl ? 'Ręcznie' : 'Manual', pl ? 'Z Onlo' : 'With Onlo'].map((label, index) => (
            <label key={label} className="cursor-pointer">
              <input
                type="radio" name="entry-method" disabled={props.busy} className="peer sr-only" value={index}
                checked={assisted === Boolean(index)} onChange={() => setAssisted(Boolean(index))}
              />
              <span className="flex min-h-11 items-center justify-center rounded-lg border border-transparent text-sm font-semibold text-slate-600 transition-colors hover:text-slate-900 peer-checked:border-slate-200 peer-checked:bg-white peer-checked:text-indigo-700 peer-checked:shadow-xs peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-600">
                {label}
              </span>
            </label>
          ))}
        </fieldset>
      </div>
      {/* Only the scratch input resets between steps. Both methods edit the fields below. */}
      <div hidden={!assisted}>
        <AssistantInput key={props.step} {...props} />
      </div>
    </div>
  );
}

function AssistantInput({ step, locale, missing, onApply, busy, onBusyChange }: Props) {
  const pl = locale === 'pl';
  const lang = pl ? 'pl' : 'en';
  const [input, setInput] = useState('');
  const [asking, setAsking] = useState(false);
  const [question, setQuestion] = useState('');
  const [waiting, setWaiting] = useState(false);
  const [answer, setAnswer] = useState('');
  const [notice, setNotice] = useState('');
  const [filled, setFilled] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const hints = {
    location: pl ? 'Np. Puławska 42, Mokotów, Warszawa' : 'e.g. Puławska 42, Mokotów, Warsaw',
    details: pl ? 'Np. umeblowany pokój, 14 m², 2 współlokatorów' : 'e.g. Furnished private room, 14 m², 2 flatmates',
    costs: pl ? 'Np. najem 2400 zł, kaucja 2500 zł, od 01.09.2027' : 'e.g. Rent 2400 PLN, deposit 2500 PLN, available 01.09.2027',
    photos: pl ? 'Telefon i e-mail właściciela' : 'Landlord phone and email',
  };

  function fill(patch: ListingAgentPatch) {
    const found = Object.keys(patch).length > 0;
    setFilled(found);
    setNotice(found ? '' : pl ? 'Nie znaleziono danych. Uzupełnij pola poniżej.' : 'No details found. Fill in the fields below.');
    if (found) onApply(patch);
  }

  async function importFile(file: File) {
    onBusyChange(true);
    setFilled(false);
    setNotice('');
    try {
      fill(await importListingFile(file, lang));
    } catch {
      setNotice(pl ? 'Nie można odczytać pliku. Wklej tekst lub wpisz dane poniżej.' : 'Couldn’t read this file. Paste the text or enter the details below.');
    } finally {
      onBusyChange(false);
    }
  }

  async function ask() {
    if (!question.trim() || waiting) return;
    setWaiting(true);
    setAnswer('');
    try {
      // Only a deliberate question goes to the assistant. Never forward the draft or imported file.
      const result = await backend().action(api.services.listingDraftAssistant, {
        step, locale: lang, question: question.trim(), context: JSON.stringify({ missing }),
      });
      setAnswer(result.answer);
    } catch {
      setAnswer(pl ? 'Onlo jest niedostępny. Możesz kontynuować ręcznie.' : 'Onlo is unavailable. You can still enter the details below.');
    } finally {
      setWaiting(false);
    }
  }

  return (
    <div className="space-y-2 border-b border-slate-200 pb-5">
      <Textarea
        rows={2} maxLength={asking ? 3000 : 10000}
        aria-label={asking ? (pl ? 'Pytanie do Onlo' : 'Question for Onlo') : (pl ? 'Opis' : 'Describe the details')}
        placeholder={asking ? (pl ? 'W czym pomóc?' : 'What would you like to know?') : hints[step]}
        value={asking ? question : input}
        disabled={busy || (asking && waiting)}
        onChange={event => {
          if (asking) { setQuestion(event.target.value); setAnswer(''); }
          else { setInput(event.target.value); setNotice(''); setFilled(false); }
        }}
        onKeyDown={event => {
          if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
            event.preventDefault();
            if (asking) void ask();
            else if (input.trim()) fill(extractListingDraft(step, input, lang).patch);
          }
        }}
      />
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 sm:justify-start">
        {!asking && step === 'location' && (
          <>
            <input ref={fileInput} type="file" hidden accept=".txt,.json,.csv,.pdf"
              onChange={event => {
                const file = event.target.files?.[0];
                event.target.value = '';
                if (file) void importFile(file);
              }}
            />
            <button type="button" disabled={busy} onClick={() => fileInput.current?.click()}
              title={pl ? 'Oferta lub umowa (PDF, TXT, CSV, JSON do 10 MB)' : 'Listing or agreement (PDF, TXT, CSV, JSON up to 10 MB)'}
              className="inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-indigo-700 hover:underline">
              <Paperclip aria-hidden="true" size={16} />
              {pl ? 'Importuj plik' : 'Import file'}
            </button>
          </>
        )}
        <button type="button" disabled={busy} onClick={() => setAsking(!asking)}
          className="min-h-11 text-sm font-semibold text-slate-600 hover:text-indigo-700">
          {asking ? (pl ? 'Wróć do opisu' : 'Back to details') : (pl ? 'Zadaj pytanie' : 'Ask a question')}
        </button>
        <Button className="w-full sm:ml-auto sm:w-auto" variant="tertiary" loading={asking ? waiting : busy}
          loadingText={asking ? (pl ? 'Pytam…' : 'Asking…') : (pl ? 'Odczyt…' : 'Reading…')}
          disabled={!(asking ? question : input).trim()}
          onClick={() => asking ? void ask() : fill(extractListingDraft(step, input, lang).patch)}>
          {asking ? (pl ? 'Wyślij pytanie' : 'Send question') : (pl ? 'Uzupełnij pola' : 'Fill fields')}
        </Button>
      </div>
      <div role="status" className="text-sm leading-5 text-slate-600 empty:hidden">
        {asking ? answer : filled
          ? missing ?? (pl ? 'Sprawdź dane poniżej.' : 'Review the details below.')
          : notice}
      </div>
    </div>
  );
}
