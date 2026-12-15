import React, { useId, useState } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';
import { classNames } from './classNames';

export interface AccordionItem {
  id: string;
  title: React.ReactNode;
  content: React.ReactNode;
}

export function Accordion({
  items,
  defaultExpandedId = null,
  expandedId: controlledExpandedId,
  onToggle,
  idPrefix,
  className,
}: {
  items: AccordionItem[];
  defaultExpandedId?: string | null;
  expandedId?: string | null;
  onToggle?: (nextId: string | null) => void;
  idPrefix?: string;
  className?: string;
}) {
  const autoId = useId();
  const prefix = idPrefix || autoId;
  const [uncontrolledId, setUncontrolledId] = useState<string | null>(defaultExpandedId);
  const currentId = controlledExpandedId !== undefined ? controlledExpandedId : uncontrolledId;

  const handleToggle = (id: string) => {
    const next = currentId === id ? null : id;
    if (onToggle) {
      onToggle(next);
    } else {
      setUncontrolledId(next);
    }
  };

  return (
    <div className={classNames('space-y-3', className)}>
      {items.map((item) => {
        const isOpen = currentId === item.id;
        const triggerId = `${prefix}-trigger-${item.id}`;
        const panelId = `${prefix}-panel-${item.id}`;
        return (
          <div
            key={item.id}
            className="rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)] overflow-hidden transition-colors hover:border-[var(--color-border-strong)]"
          >
            <button
              id={triggerId}
              type="button"
              onClick={() => handleToggle(item.id)}
              aria-expanded={isOpen}
              aria-controls={panelId}
              className="flex min-h-12 w-full items-start justify-between gap-4 p-4 sm:p-5 text-left cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]"
            >
              <span className="text-sm sm:text-base font-semibold text-[var(--color-text)] leading-snug">
                {item.title}
              </span>
              <span aria-hidden="true" className="mt-0.5 shrink-0 text-[var(--color-text-subtle)]">
                {isOpen ? (
                  <ChevronUp className="h-5 w-5 text-[var(--color-primary)]" />
                ) : (
                  <ChevronDown className="h-5 w-5" />
                )}
              </span>
            </button>
            {isOpen && (
              <div
                id={panelId}
                role="region"
                aria-labelledby={triggerId}
                className="border-t border-[var(--color-border)] px-4 sm:px-5 pb-5 pt-3 text-xs sm:text-sm text-[var(--color-text-muted)] leading-relaxed"
              >
                {item.content}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
