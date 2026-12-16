import React, { useState } from 'react';
import { Check, KeyRound, RotateCcw, ShieldCheck, X } from 'lucide-react';

type AccessScope = 'manage_listing' | 'manage_handover';
type Decision = 'allow' | 'deny' | null;

export function CompanyAccessGateDemo({ locale }: { locale: 'en' | 'pl' }) {
  const pl = locale === 'pl';
  const [scope, setScope] = useState<AccessScope>('manage_listing');
  const [decision, setDecision] = useState<Decision>(null);
  const options: Array<{ id: AccessScope; title: string; detail: string }> = [
    {
      id: 'manage_listing',
      title: pl ? 'Zarządzanie ogłoszeniem' : 'Manage listing',
      detail: pl ? 'Edycja i publikacja oferty' : 'Edit and publish this listing',
    },
    {
      id: 'manage_handover',
      title: pl ? 'Zarządzanie przekazaniem' : 'Manage handover',
      detail: pl ? 'Koordynacja zmiany najemcy' : 'Coordinate a tenancy handover',
    },
  ];
  const active = options.find((option) => option.id === scope)!;

  return (
    <article className="relative overflow-hidden rounded-2xl border border-indigo-200 bg-[radial-gradient(ellipse_at_100%_0%,rgba(99,102,241,0.12),transparent_38%),linear-gradient(145deg,#fff,#f8faff)] p-5 shadow-[0_12px_34px_-30px_rgba(15,23,42,0.5)] sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <span className="grid h-10 w-10 place-items-center rounded-xl border border-indigo-100 bg-white text-indigo-700 shadow-sm">
          <KeyRound className="h-5 w-5" aria-hidden="true" />
        </span>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-indigo-100 bg-white/80 px-2.5 py-1 text-[9px] font-mono font-semibold uppercase tracking-wide text-indigo-700">
          <ShieldCheck className="h-3 w-3" aria-hidden="true" />
          {pl ? 'Podgląd interaktywny' : 'Interactive preview'}
        </span>
      </div>

      <div className="mt-4 space-y-1.5">
        <p className="text-[10px] font-mono font-semibold uppercase tracking-[0.14em] text-slate-400">
          {pl ? 'Uprawnienia przypisane do lokalu' : 'Role-bound access'}
        </p>
        <h2 className="text-lg font-bold tracking-tight text-slate-900">
          {pl ? 'Każda rola dostaje tylko potrzebny zakres.' : 'Give each role only the access it needs.'}
        </h2>
        <p className="text-xs leading-relaxed text-slate-600">
          {pl
            ? 'Wybierz zakres, aby zobaczyć, jak wygląda jawna decyzja dla konkretnego lokalu.'
            : 'Choose a property permission to preview a clear allow-or-deny decision.'}
        </p>
        <p className="text-[10px] leading-4 text-slate-500">
          {pl
            ? 'Rzeczywisty dostęp weryfikują po stronie serwera tożsamość i relacja z lokalem.'
            : 'Real access is checked server-side against the verified identity and property relationship.'}
        </p>
      </div>

      <div className="mt-4 space-y-2" role="group" aria-label={pl ? 'Zakres uprawnienia' : 'Permission scope'}>
        {options.map((option) => {
          const selected = scope === option.id;
          return (
            <label
              key={option.id}
              className={`flex min-h-11 w-full cursor-pointer items-center gap-3 rounded-xl border px-3 py-2 text-left transition-colors focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-indigo-600 motion-reduce:transition-none ${selected ? 'border-indigo-300 bg-indigo-50/80' : 'border-slate-200 bg-white/75 hover:border-slate-300'}`}
            >
              <input
                type="radio"
                name="relok8-access-scope-preview"
                value={option.id}
                checked={selected}
                className="sr-only"
                onChange={() => {
                setScope(option.id);
                setDecision(null);
              }}
              />
              <span className={`grid h-4 w-4 shrink-0 place-items-center rounded-full border ${selected ? 'border-indigo-600' : 'border-slate-300'}`}>
                {selected && <span className="h-2 w-2 rounded-full bg-indigo-600" />}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-xs font-semibold text-slate-800">{option.title}</span>
                <span className="block text-[10px] text-slate-500">{option.detail}</span>
              </span>
              <code className="hidden shrink-0 rounded-md bg-white/80 px-1.5 py-1 text-[9px] text-slate-500 sm:block">{option.id}</code>
            </label>
          );
        })}
      </div>

      {decision && (
        <div className={`mt-3 flex items-start gap-2 rounded-xl border px-3 py-2 text-[11px] leading-4 ${decision === 'allow' ? 'border-emerald-200 bg-emerald-50 text-emerald-800' : 'border-rose-200 bg-rose-50 text-rose-800'}`} role="status" aria-live="polite">
          {decision === 'allow' ? <Check className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" /> : <X className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
          <span>
            {decision === 'allow'
              ? (pl ? `Podgląd: ${active.title.toLowerCase()} — tylko dla wybranego lokalu.` : `Preview: ${active.title.toLowerCase()} for this property only.`)
              : (pl ? 'Podgląd: dostęp nie został przyznany.' : 'Preview: access was not granted.')}
          </span>
          <button type="button" className="ml-auto grid h-6 w-6 shrink-0 place-items-center rounded-md hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-indigo-600" onClick={() => setDecision(null)} aria-label={pl ? 'Resetuj podgląd' : 'Reset preview'}>
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
          </button>
        </div>
      )}

      <div className="mt-3 flex gap-2">
        <button type="button" onClick={() => setDecision('deny')} className="min-h-9 flex-1 rounded-lg border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-indigo-600 motion-reduce:transition-none">
          {pl ? 'Odmów' : 'Deny'}
        </button>
        <button type="button" onClick={() => setDecision('allow')} className="min-h-9 flex-1 rounded-lg border border-indigo-700 bg-indigo-700 px-3 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-indigo-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-600 motion-reduce:transition-none">
          {pl ? 'Podgląd zgody' : 'Preview allow'}
        </button>
      </div>

      <p className="mt-3 text-[10px] leading-4 text-slate-400">
        {pl ? 'To demonstracja interfejsu — nie zmienia uprawnień ani danych konta.' : 'UI demonstration only — it does not change real permissions or account data.'}
      </p>
    </article>
  );
}
