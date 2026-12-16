import { useState } from 'react';
import { BookOpenText, ChevronDown, ExternalLink } from 'lucide-react';
import type { SupportedLocale } from '../utils/formatters';

type AnswerSource = {
  id: string;
  label: string;
  url?: string;
  kind: 'official' | 'internal';
};

type AnswerConfidence = 'verified' | 'partial' | 'unverified';

interface AnswerContextMeterProps {
  locale: SupportedLocale;
  sources?: AnswerSource[];
  confidence?: AnswerConfidence;
}

const confidenceLabels: Record<'en' | 'pl', Record<AnswerConfidence, string>> = {
  en: {
    verified: 'Source-backed',
    partial: 'Partially verified',
    unverified: 'Needs confirmation',
  },
  pl: {
    verified: 'Oparte na źródłach',
    partial: 'Częściowo potwierdzone',
    unverified: 'Wymaga potwierdzenia',
  },
};

function formatSourceCount(count: number, polish: boolean) {
  if (!polish) return `${count} ${count === 1 ? 'source' : 'sources'}`;
  if (count === 1) return '1 źródło';
  const lastDigit = count % 10;
  const lastTwoDigits = count % 100;
  const noun = lastDigit >= 2 && lastDigit <= 4 && (lastTwoDigits < 12 || lastTwoDigits > 14) ? 'źródła' : 'źródeł';
  return `${count} ${noun}`;
}

export function AnswerContextMeter({ locale, sources = [], confidence }: AnswerContextMeterProps) {
  const [expanded, setExpanded] = useState(false);
  if (!sources.length && !confidence) return null;

  const polish = locale === 'pl';
  const summary = sources.length
    ? formatSourceCount(sources.length, polish)
    : (polish ? 'Brak dołączonych źródeł' : 'No sources attached');

  return (
    <section className="w-full max-w-[min(100%,26rem)] overflow-hidden rounded-xl border border-slate-200/90 bg-white/90 shadow-[0_8px_24px_-20px_rgba(15,23,42,0.5)]">
      <button
        type="button"
        className="group flex min-h-12 w-full items-center gap-3 px-3 py-2 text-left transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-indigo-500"
        aria-expanded={expanded}
        onClick={() => setExpanded((value) => !value)}
      >
        <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-indigo-100 bg-indigo-50 text-indigo-700">
          <BookOpenText size={16} aria-hidden="true" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2 text-xs font-semibold text-slate-800">
            <span>{polish ? 'Kontekst odpowiedzi' : 'Answer context'}</span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-medium text-slate-600">{summary}</span>
          </span>
          {confidence && <span className="mt-0.5 block text-[11px] text-slate-500">{confidenceLabels[polish ? 'pl' : 'en'][confidence]}</span>}
        </span>
        <span className="flex shrink-0 items-center gap-2 text-slate-400">
          {sources.length > 0 && (
            <span className="hidden items-center gap-1 sm:flex" aria-hidden="true">
              {sources.slice(0, 6).map((source, index) => (
                <span key={`${source.id}-${index}`} className={`h-1.5 w-3 rounded-full ${source.kind === 'official' ? 'bg-emerald-500' : 'bg-indigo-400'}`} />
              ))}
              {sources.length > 6 && <span className="text-[10px] font-medium">+{sources.length - 6}</span>}
            </span>
          )}
          <ChevronDown size={16} className={`transition-transform duration-200 motion-reduce:transition-none ${expanded ? 'rotate-180' : ''}`} aria-hidden="true" />
        </span>
      </button>

      {expanded && (
        <div className="border-t border-slate-100 px-3 pb-3 pt-2">
          {sources.length ? (
            <ul className="space-y-1.5" aria-label={polish ? 'Źródła odpowiedzi' : 'Sources for this answer'}>
              {sources.map((source, index) => (
                <li key={`${source.id}-${index}`}>
                  {source.url ? (
                    <a href={source.url} target="_blank" rel="noopener noreferrer" className="flex min-h-9 items-center gap-2 rounded-lg px-2 text-xs text-indigo-700 transition-colors hover:bg-indigo-50 focus-visible:outline-2 focus-visible:outline-indigo-500">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${source.kind === 'official' ? 'bg-emerald-500' : 'bg-indigo-400'}`} />
                      <span className="min-w-0 flex-1 truncate">{source.label}</span>
                      <ExternalLink size={13} className="shrink-0 text-slate-400" aria-hidden="true" />
                    </a>
                  ) : (
                    <span className="flex min-h-9 items-center gap-2 rounded-lg px-2 text-xs text-slate-700">
                      <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${source.kind === 'official' ? 'bg-emerald-500' : 'bg-indigo-400'}`} />
                      <span className="min-w-0 flex-1 truncate">{source.label}</span>
                      <span className="shrink-0 text-[10px] text-slate-400">{source.kind === 'official' ? (polish ? 'Oficjalne' : 'Official') : 'Relok8'}</span>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-2 text-xs leading-5 text-slate-600">
              {polish ? 'Ta odpowiedź nie ma dołączonych źródeł. Sprawdź ważne informacje przed podjęciem decyzji.' : 'This reply has no attached sources. Check important details before making a decision.'}
            </p>
          )}
          <p className="mt-2 px-2 text-[10px] leading-4 text-slate-400">
            {polish ? 'Źródła pokazują informacje przekazane do odpowiedzi; nie oznaczają niezależnej weryfikacji danych ogłoszenia.' : 'Sources show the information provided to the reply; listing details are not independently verified.'}
          </p>
        </div>
      )}
    </section>
  );
}
