import { useEffect, useState } from 'react';
import { RotateCcw, X } from 'lucide-react';

export interface UndoAction {
  id: string;
  message: string;
  onUndo: () => void | Promise<void>;
}

export function UndoToast({ action, onClear, undoLabel = 'Undo', closeLabel = 'Close' }: {
  action: UndoAction | null;
  onClear: () => void;
  undoLabel?: string;
  closeLabel?: string;
}) {
  const [restoring, setRestoring] = useState(false);

  useEffect(() => {
    setRestoring(false);
    if (!action) return;
    const timer = window.setTimeout(onClear, 7000);
    return () => window.clearTimeout(timer);
  }, [action, onClear]);

  if (!action) return null;
  return (
    <div role="status" aria-live="polite" className="fixed inset-x-4 bottom-[max(1rem,env(safe-area-inset-bottom))] z-[80] mx-auto flex min-h-14 max-w-md items-center gap-3 rounded-2xl bg-slate-950 px-4 py-3 text-sm text-white shadow-2xl">
      <span className="min-w-0 flex-1">{action.message}</span>
      <button
        type="button"
        disabled={restoring}
        onClick={async () => {
          setRestoring(true);
          try { await action.onUndo(); onClear(); }
          finally { setRestoring(false); }
        }}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-xl px-3 font-bold text-indigo-200 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white disabled:opacity-50"
      >
        <RotateCcw size={16} aria-hidden="true" />{undoLabel}
      </button>
      <button type="button" onClick={onClear} aria-label={closeLabel} className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-slate-300 hover:bg-white/10 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white">
        <X size={18} aria-hidden="true" />
      </button>
    </div>
  );
}
