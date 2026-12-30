import React from 'react';
import { Button } from './Button';
import { Dialog } from './Dialog';
import { StatusMessage } from './StatusMessage';

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  closeLabel = 'Close dialog',
  tone = 'danger',
  loading = false,
  error,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void | Promise<void>;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  closeLabel?: string;
  tone?: 'danger' | 'primary';
  loading?: boolean;
  error?: string | null;
}) {
  return (
    <Dialog
      open={open}
      onClose={() => {
        if (!loading) onClose();
      }}
      title={title}
      closeLabel={closeLabel}
      size="sm"
      footer={
        <>
          <Button variant="secondary" disabled={loading} onClick={onClose}>
            {cancelLabel}
          </Button>
          <Button
            variant={tone === 'danger' ? 'danger' : 'primary'}
            loading={loading}
            onClick={() => void onConfirm()}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {error ? (
        <StatusMessage tone="error">{error}</StatusMessage>
      ) : (
        <div className="text-xs leading-5 text-[var(--color-text-muted)]">
          {description}
        </div>
      )}
    </Dialog>
  );
}
