import React, { useState } from 'react';
import { Check, ChevronDown, LoaderCircle, MessageCircle, Sparkles } from 'lucide-react';
import { api } from '../../convex/_generated/api';
import { backend } from '../lib/backend';
import { OnloAvatar } from './OnloAvatar';
import {
  extractListingDraft,
  type ListingAgentExtraction,
  type ListingAgentPatch,
  type ListingAgentStep as ListingAgentStepId,
} from '../utils/listingAgent';
import type { SupportedLocale } from '../utils/formatters';

type ListingAgentStepProps = {
  step: ListingAgentStepId;
  locale: SupportedLocale;
  title: string;
  description: string;
  suggestions: string[];
  missing: string[];
  context?: Record<string, unknown>;
  onApply: (patch: ListingAgentPatch) => void;
  manualFallback: React.ReactNode;
};

export function ListingAgentStep({
  step,
  locale,
  title,
  description,
  suggestions,
  missing,
  context,
  onApply,
  manualFallback,
}: ListingAgentStepProps) {
  const pl = locale === 'pl';
  const [input, setInput] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [isAsking, setIsAsking] = useState(false);
  const [extraction, setExtraction] = useState<ListingAgentExtraction | null>(null);
  const [onloAnswer, setOnloAnswer] = useState('');
  const [manualOpen, setManualOpen] = useState(false);

  const askOnlo = async (question: string) => {
    const trimmed = question.trim();
    if (!trimmed || isAsking) return;
    setIsAsking(true);
    try {
      const response = await backend().action((api as any).services.listingDraftAssistant, {
        step,
        question: trimmed,
        locale: pl ? 'pl' : 'en',
        context: context ? JSON.stringify(context).slice(0, 4000) : undefined,
      });
      setOnloAnswer(response.answer || '');
    } catch {
      setOnloAnswer(pl
        ? 'Nie udało mi się teraz odpowiedzieć. Możesz kontynuować ręcznie — szkic nadal zapisuje się bez zmian.'
        : 'I could not answer right now. You can continue manually; your draft is still saved as usual.');
    } finally {
      setIsAsking(false);
    }
  };

  const extract = async () => {
    if (!input.trim() || isExtracting) return;
    setIsExtracting(true);
    const result = extractListingDraft(step, input, pl ? 'pl' : 'en');
    setExtraction(result);
    if (Object.keys(result.patch).length) onApply(result.patch);
    setIsExtracting(false);
    void askOnlo(input);
  };

  const useSuggestion = (suggestion: string) => {
    setInput(suggestion);
    setOnloAnswer('');
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-indigo-100 bg-indigo-50/60 p-4 sm:p-5 space-y-4" data-listing-agent-step={step}>
        <div className="flex items-start gap-3">
          <OnloAvatar state={isAsking || isExtracting ? 'thinking' : 'idle'} size="sm" />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-bold text-slate-950">Onlo · {title}</p>
              <span className="inline-flex items-center gap-1 rounded-full border border-indigo-200 bg-white px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-indigo-700">
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                {pl ? 'Asystent kontekstowy' : 'Contextual assistant'}
              </span>
            </div>
            <p className="mt-1 text-xs leading-5 text-slate-600">{description}</p>
          </div>
        </div>

        <label className="block">
          <span className="sr-only">{pl ? 'Opisz ten krok' : 'Describe this step'}</span>
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={(event) => {
              if ((event.metaKey || event.ctrlKey) && event.key === 'Enter') {
                event.preventDefault();
                void extract();
              }
            }}
            rows={3}
            placeholder={pl ? 'Napisz naturalnie, co już wiesz…' : 'Tell me naturally what you already know…'}
            className="w-full resize-y rounded-xl border border-indigo-200 bg-white px-3.5 py-3 text-sm text-slate-900 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
            aria-describedby={`listing-agent-hint-${step}`}
          />
        </label>

        <div className="flex flex-wrap gap-2" aria-label={pl ? 'Podpowiedzi' : 'Suggestions'}>
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => useSuggestion(suggestion)}
              className="rounded-full border border-indigo-200 bg-white px-3 py-1.5 text-[11px] font-semibold text-indigo-800 transition hover:border-indigo-400 hover:bg-indigo-50"
            >
              {suggestion}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={() => void extract()}
            disabled={!input.trim() || isExtracting}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl bg-indigo-600 px-4 text-xs font-bold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isExtracting ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Sparkles className="h-4 w-4" aria-hidden="true" />}
            {pl ? 'Sprawdź i uzupełnij' : 'Extract and review'}
          </button>
          <button
            type="button"
            onClick={() => void askOnlo(input)}
            disabled={!input.trim() || isAsking}
            className="inline-flex min-h-10 items-center gap-2 rounded-xl border border-indigo-200 bg-white px-4 text-xs font-bold text-indigo-800 transition hover:bg-indigo-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            {pl ? 'Zapytaj Onlo' : 'Ask Onlo'}
          </button>
          <span id={`listing-agent-hint-${step}`} className="text-[11px] text-slate-500">
            {pl ? 'Ctrl/Cmd + Enter też działa.' : 'Ctrl/Cmd + Enter works too.'}
          </span>
        </div>

        {(extraction || onloAnswer) && (
          <div className="grid gap-3 border-t border-indigo-100 pt-4 sm:grid-cols-2" aria-live="polite">
            {extraction && (
              <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-950 sm:col-span-2">
                <div className="flex items-start gap-2">
                  <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700" aria-hidden="true" />
                  <div>
                    <p className="font-bold">{extraction.summary}</p>
                    {extraction.questions.length > 0 && (
                      <p className="mt-1 leading-5 text-emerald-900">
                        {pl ? 'Brakuje jeszcze: ' : 'Still needed: '}{extraction.questions.join(' · ')}
                      </p>
                    )}
                  </div>
                </div>
              </div>
            )}
            {onloAnswer && (
              <div className="rounded-xl border border-slate-200 bg-white p-3 text-xs leading-5 text-slate-700 sm:col-span-2">
                <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-indigo-700">Onlo</p>
                {onloAnswer}
              </div>
            )}
          </div>
        )}

        {missing.length > 0 && (
          <p className="text-[11px] text-slate-600">
            <strong className="text-slate-800">{pl ? 'Do potwierdzenia: ' : 'To confirm: '}</strong>{missing.join(' · ')}
          </p>
        )}
      </div>

      <details open={manualOpen} onToggle={(event) => setManualOpen(event.currentTarget.open)} className="group rounded-2xl border border-slate-200 bg-white">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3 text-xs font-bold text-slate-700 [&::-webkit-details-marker]:hidden">
          <span>{pl ? 'Wpisz ręcznie lub popraw dane' : 'Enter manually or edit the details'}</span>
          <ChevronDown className="h-4 w-4 text-slate-400 transition group-open:rotate-180" aria-hidden="true" />
        </summary>
        <div className="border-t border-slate-100 p-4 sm:p-5">{manualFallback}</div>
      </details>
    </div>
  );
}
