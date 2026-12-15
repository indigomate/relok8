import React from 'react';
import { classNames } from './classNames';

export interface TableColumn<T> {
  key: string;
  header: React.ReactNode;
  align?: 'left' | 'right';
  numeric?: boolean;
  className?: string;
  render: (row: T) => React.ReactNode;
}

export function Table<T>({
  caption,
  columns,
  rows,
  rowKey,
  emptyState,
  className,
}: {
  caption?: string;
  columns: ReadonlyArray<TableColumn<T>>;
  rows: ReadonlyArray<T>;
  rowKey: (row: T, index: number) => string;
  emptyState?: React.ReactNode;
  className?: string;
}) {
  if (!rows.length && emptyState) {
    return <>{emptyState}</>;
  }

  return (
    <div className={classNames('w-full overflow-x-auto rounded-[var(--radius-card)] border border-[var(--color-border)] bg-[var(--color-surface)]', className)}>
      <table className="w-full min-w-[520px] border-collapse text-left text-sm">
        {caption && <caption className="sr-only">{caption}</caption>}
        <thead>
          <tr className="border-b border-[var(--color-border)] bg-[var(--color-bg-subtle)]">
            {columns.map((col) => (
              <th
                key={col.key}
                scope="col"
                className={classNames(
                  'px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[var(--color-text-muted)] whitespace-nowrap',
                  col.align === 'right' && 'text-right',
                  col.className,
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-border)]">
          {rows.map((row, idx) => (
            <tr key={rowKey(row, idx)} className="hover:bg-[var(--color-bg)] transition-colors">
              {columns.map((col) => (
                <td
                  key={col.key}
                  className={classNames(
                    'px-4 py-3 text-[var(--color-text)] align-middle',
                    col.align === 'right' && 'text-right',
                    col.numeric && 'tnum',
                    col.className,
                  )}
                >
                  {col.render(row)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
