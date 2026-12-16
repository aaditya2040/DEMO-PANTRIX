import React, { useEffect, useId, useRef } from 'react';
import { AlertTriangle } from 'lucide-react';

interface ConfirmDialogProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
  title: string;
  message: string;
  confirmLabel?: string;
  cancelLabel?: string;
  variant?: 'danger' | 'warning';
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  onCancel,
  onConfirm,
  title,
  message,
  confirmLabel = 'Confirm',
  cancelLabel = 'Cancel',
  variant = 'danger',
}) => {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) dialog.returnValue = '';
    onCancel();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      onClose={handleClose}
      className="w-full max-w-md rounded-3xl border border-[#F0E3D0] bg-white p-6 text-[#292929] shadow-2xl"
    >
      <div className="flex items-start gap-4">
        <div
          className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl ${
            variant === 'danger' ? 'bg-[#FDECEC] text-[#E05252]' : 'bg-[#FEF4E4] text-[#E8A33A]'
          }`}
        >
          <AlertTriangle className="h-5 w-5" />
        </div>
        <div>
          <h1 id={titleId} className="text-lg font-bold text-[#292929]">
            {title}
          </h1>
          <p className="mt-1.5 text-sm leading-relaxed text-[#6B6560]">{message}</p>
        </div>
      </div>
      <div className="mt-6 flex justify-end gap-3">
        <button
          type="button"
          autoFocus
          onClick={onCancel}
          className="rounded-xl border border-[#E6DACB] bg-white px-4 py-2 text-sm font-semibold text-[#292929] transition hover:bg-[#FFF9F1]"
        >
          {cancelLabel}
        </button>
        <button
          type="button"
          onClick={() => {
            onConfirm();
            onCancel();
          }}
          className={`rounded-xl px-4 py-2 text-sm font-semibold text-white shadow-sm transition ${
            variant === 'danger'
              ? 'bg-[#E05252] hover:bg-[#C94141]'
              : 'bg-[#E8A33A] hover:bg-[#D18F29]'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </dialog>
  );
};
