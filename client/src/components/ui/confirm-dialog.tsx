import type { ReactNode } from 'react';
import { Dialog } from './dialog';
import { Button } from './button';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description?: string;
  /** Body copy / extra detail. Defaults to a generic irreversibility notice. */
  children?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Red confirm button + "This can't be undone" framing. */
  destructive?: boolean;
  /** Disables the confirm button while the action is in flight. */
  loading?: boolean;
}

/**
 * Small confirmation modal built on [[Dialog]]. Used before irreversible actions
 * (deleting a project or task). Keeps the confirm button disabled while `loading`.
 */
export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  children,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  destructive = false,
  loading = false,
}: ConfirmDialogProps) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      description={description}
      footer={
        <>
          <Button type="button" variant="secondary" size="sm" onClick={onClose} disabled={loading}>
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={destructive ? 'destructive' : 'primary'}
            size="sm"
            onClick={onConfirm}
            disabled={loading}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      {children ?? (
        <p className="text-sm text-muted-foreground">
          {destructive ? 'This action can’t be undone.' : 'Please confirm to continue.'}
        </p>
      )}
    </Dialog>
  );
}
