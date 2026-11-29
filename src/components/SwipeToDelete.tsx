import React, { useRef, useState } from 'react';
import { Trash2 } from 'lucide-react';

interface SwipeToDeleteProps {
  children: React.ReactNode;
  deleteLabel: string;
  onDelete: () => void | Promise<void>;
  className?: string;
  contentClassName?: string;
  showDesktopAction?: boolean;
}

const REVEAL_WIDTH = 88;
const REVEAL_THRESHOLD = 36;

/**
 * Mobile: swipe left to reveal a deliberate delete action.
 * Desktop/keyboard: use the visible-on-hover/focus trash button.
 * The caller owns persistence and the undo experience.
 */
export function SwipeToDelete({
  children,
  deleteLabel,
  onDelete,
  className = '',
  contentClassName = 'bg-white',
  showDesktopAction = true,
}: SwipeToDeleteProps) {
  const [offset, setOffset] = useState(0);
  const [busy, setBusy] = useState(false);
  const start = useRef<{ x: number; y: number; pointerId: number; offset: number } | null>(null);
  const moved = useRef(false);
  const offsetRef = useRef(0);

  const updateOffset = (nextOffset: number) => {
    offsetRef.current = nextOffset;
    setOffset(nextOffset);
  };

  const remove = async () => {
    if (busy) return;
    setBusy(true);
    try {
      await onDelete();
    } finally {
      setBusy(false);
      updateOffset(0);
    }
  };

  const finishGesture = () => {
    start.current = null;
    updateOffset(offsetRef.current <= -REVEAL_THRESHOLD ? -REVEAL_WIDTH : 0);
  };

  return (
    <div className={`group/swipe relative overflow-hidden bg-transparent ${className}`}>
      <button
        type="button"
        disabled={busy}
        onClick={() => void remove()}
        aria-label={deleteLabel}
        aria-hidden={offset === 0}
        tabIndex={offset === 0 ? -1 : 0}
        className="absolute inset-y-1 right-1 flex w-20 items-center justify-center gap-1.5 rounded-xl bg-rose-600 text-xs font-bold text-white shadow-sm hover:bg-rose-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-white"
      >
        <Trash2 size={17} aria-hidden="true" />
        {deleteLabel}
      </button>
      <div
        className={`relative z-10 flex min-w-0 items-stretch transition-transform duration-200 ease-out motion-reduce:transition-none ${contentClassName}`}
        style={{ transform: `translate3d(${offset}px, 0, 0)`, touchAction: 'pan-y' }}
        onPointerDown={(event) => {
          if (busy || event.button !== 0) return;
          start.current = { x: event.clientX, y: event.clientY, pointerId: event.pointerId, offset: offsetRef.current };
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
            updateOffset(0);
            return;
          }
          if (deltaX < -6) moved.current = true;
          if (deltaX > 6) moved.current = true;
          updateOffset(Math.max(-REVEAL_WIDTH, Math.min(0, origin.offset + deltaX)));
        }}
        onPointerUp={finishGesture}
        onPointerCancel={() => { start.current = null; updateOffset(0); }}
        onClickCapture={(event) => {
          if (moved.current) {
            event.preventDefault();
            event.stopPropagation();
            moved.current = false;
            return;
          }
          if (offsetRef.current < 0) {
            event.preventDefault();
            event.stopPropagation();
            updateOffset(0);
          }
        }}
      >
        <div className="min-w-0 flex-1">{children}</div>
      </div>
      {showDesktopAction && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void remove()}
          aria-label={deleteLabel}
          title={deleteLabel}
          className="absolute right-2 top-1/2 z-20 hidden h-9 w-9 -translate-y-1/2 place-items-center rounded-xl border border-slate-200 bg-white text-slate-400 opacity-0 shadow-sm transition duration-150 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 focus:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-600 group-hover/swipe:grid group-hover/swipe:opacity-100 sm:grid"
        >
          <Trash2 size={16} aria-hidden="true" />
        </button>
      )}
    </div>
  );
}
