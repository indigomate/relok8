import React from 'react';
import { ChevronRight } from 'lucide-react';
import { classNames } from './classNames';

export interface BreadcrumbItem {
  label: string;
  href?: string;
  onClick?: () => void;
  icon?: React.ReactNode;
}

export function Breadcrumbs({
  items,
  ariaLabel = 'Breadcrumb',
  className,
}: {
  items: BreadcrumbItem[];
  ariaLabel?: string;
  className?: string;
}) {
  return (
    <nav aria-label={ariaLabel} className={classNames('min-w-0', className)}>
      <ol className="flex flex-wrap items-center gap-1.5 text-xs">
        {items.map((item, idx) => {
          const isCurrent = idx === items.length - 1;
          const content = (
            <>
              {item.icon && <span aria-hidden="true" className="shrink-0 inline-flex">{item.icon}</span>}
              <span className="truncate">{item.label}</span>
            </>
          );

          return (
            <li key={`${item.label}-${idx}`} className="inline-flex min-w-0 items-center gap-1.5">
              {idx > 0 && (
                <ChevronRight aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-[var(--color-text-subtle)]" />
              )}
              {isCurrent ? (
                <span aria-current="page" className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-text)] truncate">
                  {content}
                </span>
              ) : item.href || item.onClick ? (
                <a
                  href={item.href || '#'}
                  onClick={(e) => {
                    if (item.onClick) {
                      e.preventDefault();
                      item.onClick();
                    }
                  }}
                  className="inline-flex min-h-9 items-center gap-1.5 rounded-[var(--radius-sm)] px-1.5 font-semibold text-[var(--color-primary-text)] hover:bg-[var(--color-secondary)] transition-colors"
                >
                  {content}
                </a>
              ) : (
                <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-text-muted)]">
                  {content}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
