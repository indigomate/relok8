import React, { useEffect, useId } from 'react';
import { X } from 'lucide-react';
import { useDialogFocus } from '../../utils/useDialogFocus';
import { classNames } from './classNames';
import { IconButton } from './IconButton';

export type DialogSize = 'sm' | 'md' | 'lg' | 'xl' | 'fullscreen';

const sizeClasses: Record<DialogSize, string> = {
  sm: 'max-w-md',
  md: 'max-w-lg',
  lg: 'max-w-2xl',
  xl: 'max-w-4xl',
  fullscreen: 'max-w-none h-dvh rounded-none',
};

export function Dialog({
  open,
  onClose,
  title,
  description,
  titleId: providedTitleId,
  closeLabel = 'Close dialog',
  size = 'md',
  headerExtra,
  footer,
  children,
  className,
}: {
  open: boolean;
  onClose: () => void;
  title: React.ReactNode;
  description?: React.ReactNode;
  titleId?: string;
  closeLabel?: string;
  size?: DialogSize;
  headerExtra?: React.ReactNode;
  footer?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  const generatedTitleId = useId();
  const titleId = providedTitleId || generatedTitleId;
  const descId = useId();
  const dialogRef = useDialogFocus(open, onClose);

  useEffect(() => {
    if (!open) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  return (
    <div
      role="presentation"
      onClick={onClose}
      className={classNames(
        'fixed inset-0 z-[var(--z-modal)] flex items-center justify-center bg-slate-950/60 backdrop-blur-xs',
        size === 'fullscreen' ? 'p-0' : 'p-3 sm:p-6',
      )}
    >
      <section
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={description ? descId : undefined}
        onClick={(e) => e.stopPropagation()}
        className={classNames(
          'flex w-full flex-col overflow-hidden border border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] shadow-[var(--shadow-overlay)]',
          size !== 'fullscreen' && 'max-h-[90dvh] rounded-[var(--radius-dialog)]',
          sizeClasses[size],
          className,
        )}
      >
        <div className="flex items-start justify-between gap-3 border-b border-[var(--color-border)] px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base sm:text-lg font-semibold text-[var(--color-text)] leading-6">
              {title}
            </h2>
            {description && (
              <p id={descId} className="mt-1 text-xs sm:text-sm text-[var(--color-text-muted)] leading-5">
                {description}
              </p>
            )}
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {headerExtra}
            <IconButton label={closeLabel} onClick={onClose} size="md">
              <X className="h-5 w-5" />
            </IconButton>
          </div>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain p-5">{children}</div>

        {footer && (
          <div className="flex flex-wrap items-center justify-end gap-2.5 border-t border-[var(--color-border)] bg-[var(--color-bg-subtle)] px-5 py-3.5 pb-[max(0.875rem,env(safe-area-inset-bottom))]">
            {footer}
          </div>
        )}
      </section>
    </div>
  );
}
