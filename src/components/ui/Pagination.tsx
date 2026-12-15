import React from 'react';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { classNames } from './classNames';

export function Pagination({
  page,
  totalPages,
  onPageChange,
  ariaLabel = 'Pagination',
  previousLabel = 'Previous',
  nextLabel = 'Next',
  className,
}: {
  page: number;
  totalPages: number;
  onPageChange: (nextPage: number) => void;
  ariaLabel?: string;
  previousLabel?: string;
  nextLabel?: string;
  className?: string;
}) {
  if (totalPages <= 1) return null;

  const pages: number[] = [];
  const start = Math.max(1, page - 2);
  const end = Math.min(totalPages, page + 2);
  for (let p = start; p <= end; p += 1) {
    pages.push(p);
  }

  return (
    <nav aria-label={ariaLabel} className={classNames('flex flex-wrap items-center justify-center gap-1.5', className)}>
      <button
        type="button"
        disabled={page <= 1}
        onClick={() => onPageChange(page - 1)}
        aria-label={previousLabel}
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs font-semibold text-[var(--color-text)] hover:bg-[var(--color-bg-subtle)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
      >
        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
        <span className="hidden sm:inline">{previousLabel}</span>
      </button>

      {pages.map((p) => {
        const current = p === page;
        return (
          <button
            key={p}
            type="button"
            onClick={() => onPageChange(p)}
            aria-current={current ? 'page' : undefined}
            className={classNames(
              'inline-flex min-h-11 min-w-11 items-center justify-center rounded-[var(--radius-control)] border px-3 text-xs font-semibold tnum transition-colors cursor-pointer',
              current
                ? 'border-[var(--color-primary)] bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text)] hover:bg-[var(--color-bg-subtle)]',
            )}
          >
            {p}
          </button>
        );
      })}

      <button
        type="button"
        disabled={page >= totalPages}
        onClick={() => onPageChange(page + 1)}
        aria-label={nextLabel}
        className="inline-flex min-h-11 min-w-11 items-center justify-center gap-1 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] px-3 text-xs font-semibold text-[var(--color-text)] hover:bg-[var(--color-bg-subtle)] disabled:cursor-not-allowed disabled:opacity-50 cursor-pointer"
      >
        <span className="hidden sm:inline">{nextLabel}</span>
        <ChevronRight aria-hidden="true" className="h-4 w-4" />
      </button>
    </nav>
  );
}
