import React, { useEffect, useId, useRef } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidthClass = 'w-full max-w-xl',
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

  // Fallback for browsers lacking `closedby="any"` (e.g., Safari)
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog || 'closedBy' in HTMLDialogElement.prototype) return;

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return (
        e.clientX < r.left ||
        e.clientX > r.right ||
        e.clientY < r.top ||
        e.clientY > r.bottom
      );
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) {
        dialog.close();
      }
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, []);

  const handleClose = () => {
    const dialog = dialogRef.current;
    if (dialog) {
      dialog.returnValue = '';
    }
    onClose();
  };

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      {...({ closedby: 'any' } as Record<string, string>)}
      onClose={handleClose}
      className={`${maxWidthClass} rounded-3xl border border-[#F0E3D0] bg-white p-0 text-[#292929] shadow-2xl`}
    >
      <div className="flex items-start justify-between gap-4 border-b border-[#F5ECE0] bg-[#FFFDF9] px-6 py-4">
        <div>
          <h1 id={titleId} className="text-xl font-bold tracking-tight text-[#292929]">
            {title}
          </h1>
          {subtitle && <p className="mt-0.5 text-sm text-[#6B6560]">{subtitle}</p>}
        </div>
        <form method="dialog">
          <button
            type="submit"
            aria-label="Close dialog"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#6B6560] transition hover:bg-[#FFF3E0] hover:text-[#292929] focus-visible:outline-2 focus-visible:outline-[#FF8A3D]"
          >
            <X className="h-5 w-5" />
          </button>
        </form>
      </div>
      <div className="max-h-[calc(90dvh-5rem)] overflow-y-auto px-6 py-5">{children}</div>
    </dialog>
  );
};
