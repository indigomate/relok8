import React, { useId, useRef } from 'react';
import { classNames } from './classNames';

export interface TabItem<T extends string = string> {
  id: T;
  label: React.ReactNode;
  icon?: React.ReactNode;
  badge?: string | number;
  disabled?: boolean;
}

export function Tabs<T extends string>({
  items,
  value,
  onChange,
  ariaLabel,
  variant = 'pills',
  idPrefix,
  className,
}: {
  items: ReadonlyArray<TabItem<T>>;
  value: T;
  onChange: (value: T) => void;
  ariaLabel: string;
  variant?: 'pills' | 'segmented';
  idPrefix?: string;
  className?: string;
}) {
  const autoId = useId();
  const baseId = idPrefix || autoId;
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLButtonElement>) => {
    const enabledIndices = items.map((item, i) => (item.disabled ? -1 : i)).filter((i) => i !== -1);
    if (!enabledIndices.length) return;
    const pos = enabledIndices.indexOf(index);
    let nextIndex: number | null = null;

    if (e.key === 'ArrowRight') {
      nextIndex = enabledIndices[(pos + 1) % enabledIndices.length];
    } else if (e.key === 'ArrowLeft') {
      nextIndex = enabledIndices[(pos - 1 + enabledIndices.length) % enabledIndices.length];
    } else if (e.key === 'Home') {
      nextIndex = enabledIndices[0];
    } else if (e.key === 'End') {
      nextIndex = enabledIndices[enabledIndices.length - 1];
    }

    if (nextIndex !== null) {
      e.preventDefault();
      onChange(items[nextIndex].id);
      tabRefs.current[nextIndex]?.focus();
    }
  };

  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className={classNames(
        variant === 'segmented'
          ? 'inline-flex flex-wrap items-center gap-1 rounded-[var(--radius-control)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1'
          : 'flex flex-wrap items-center gap-2',
        className,
      )}
    >
      {items.map((item, idx) => {
        const active = item.id === value;
        return (
          <button
            key={item.id}
            ref={(el) => {
              tabRefs.current[idx] = el;
            }}
            id={`${baseId}-tab-${item.id}`}
            type="button"
            role="tab"
            aria-selected={active}
            aria-controls={`${baseId}-panel-${item.id}`}
            tabIndex={active ? 0 : -1}
            disabled={item.disabled}
            onClick={() => onChange(item.id)}
            onKeyDown={(e) => handleKeyDown(idx, e)}
            className={classNames(
              'inline-flex items-center justify-center gap-1.5 rounded-[var(--radius-control)] font-semibold transition-colors cursor-pointer whitespace-nowrap',
              'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)] focus-visible:ring-offset-1',
              'disabled:cursor-not-allowed disabled:opacity-50',
              variant === 'segmented'
                ? classNames(
                    'min-h-10 px-3.5 text-xs sm:text-sm',
                    active
                      ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)] shadow-[var(--shadow-xs)]'
                      : 'text-[var(--color-text-muted)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-text)]',
                  )
                : classNames(
                    'min-h-10 border px-3.5 text-xs sm:text-sm',
                    active
                      ? 'border-[var(--color-info-border)] bg-[var(--color-secondary)] text-[var(--color-primary-text)]'
                      : 'border-[var(--color-border)] bg-[var(--color-surface)] text-[var(--color-text-muted)] hover:bg-[var(--color-bg-subtle)] hover:text-[var(--color-text)]',
                  ),
            )}
          >
            {item.icon && <span aria-hidden="true" className="shrink-0 inline-flex">{item.icon}</span>}
            <span>{item.label}</span>
            {item.badge !== undefined && (
              <span
                className={classNames(
                  'rounded-full px-1.5 py-0.5 text-[11px] leading-none font-semibold tnum',
                  active && variant === 'segmented'
                    ? 'bg-white/20 text-white'
                    : 'bg-[var(--color-bg-subtle)] text-[var(--color-text-muted)]',
                )}
              >
                {item.badge}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}

export function TabPanel({
  id,
  labelledBy,
  hidden,
  className,
  children,
}: {
  id: string;
  labelledBy: string;
  hidden?: boolean;
  className?: string;
  children: React.ReactNode;
}) {
  if (hidden) return null;
  return (
    <div id={id} role="tabpanel" aria-labelledby={labelledBy} tabIndex={0} className={className}>
      {children}
    </div>
  );
}
