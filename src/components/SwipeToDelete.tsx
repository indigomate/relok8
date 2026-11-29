import React, { useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';

interface SwipeToDeleteProps {
  children: React.ReactNode;
  deleteLabel: string;
  onDelete: () => void | Promise<void>;
  className?: string;
  contentClassName?: string;
}

/**
 * Mobile: swipe left past the threshold to delete.
 * Desktop/keyboard: use the visible-on-focus trash button.
 * The caller owns persistence and the undo experience.
 */
export function SwipeToDelete({ children, deleteLabel, onDelete, className = '', contentClassName = 'bg-white' }: SwipeToDeleteProps) {
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState(false);
  const start = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const moved = useRef(false);

  const remove = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onDelete();
    } finally {
      setBusy(false);
      setOffset(0);
    }
  };

  const finishGesture = () => {
    start.current = null;
    if (offset <= -88) void remove();
    else setOffset(0);
  };

  return (
    <div className={`group relative overflow-hidden bg-rose-600 ${className}`}>
      <button
        type="button"
        disabled={busy}
        onClick={() => void remove()}
        aria-label={deleteLabel}
        className="absolute inset-y-0 right-0 flex w-28 items-center justify-center gap-1.5 bg-rose-600 text-xs font-bold text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
      >
        <Trash2 size={17} aria-hidden="true" />
        {deleteLabel}
      </button>
      <div
        className={`relative z-10 flex min-w-0 items-stretch transition-transform duration-200 ease-out motion-reduce:transition-none ${contentClassName}`}
        style={{ transform: `translate3d(${offset}px, 0, 0)`, touchAction: 'pan-y' }}
        onPointerDown={(event) => {
          if (busy || event.button !== 0) return;
          start.current = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
          moved.current = false;
          event.currentTarget.setPointerCapture(event.pointerId);
        }}
        onPointerMove={(event) => {
          const origin = start.current;
          if (!origin || origin.pointerId !== event.pointerId) return;
          const deltaX = event.clientX - origin.x;
          const deltaY = event.clientY - origin.y;
          if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > 8) {
            start.current = null;
            setOffset(0);
            return;
          }
          if (deltaX < -6) moved.current = true;
          setOffset(Math.max(-112, Math.min(0, deltaX)));
        }}
        onPointerUp={finishGesture}
        onPointerCancel={() => { start.current = null; setOffset(0); }}
        onClickCapture={(event) => {
          if (!moved.current) return;
          event.preventDefault();
          event.stopPropagation();
          moved.current = false;
        }}
      >
        <div className="min-w-0 flex-1">{children}</div>
        <button
          type="button"
          disabled={busy}
          onClick={() => void remove()}
          aria-label={deleteLabel}
          title={deleteLabel}
          className="relative z-20 hidden w-12 shrink-0 place-items-center border-l border-slate-100 bg-white text-slate-400 opacity-0 transition hover:bg-rose-50 hover:text-rose-700 focus:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-600 group-hover:grid group-hover:opacity-100 sm:grid"
        >
          <Trash2 size={17} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
