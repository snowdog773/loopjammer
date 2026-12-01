"use client";

import { useEffect, useId, useRef } from "react";

interface StudioDialogProps {
  open: boolean;
  title: string;
  description?: string;
  className?: string;
  onOpenChange: (open: boolean) => void;
  children: React.ReactNode;
}

export function StudioDialog({
  open,
  title,
  description,
  className = "",
  onOpenChange,
  children,
}: StudioDialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const dialogId = useId();

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) dialog.showModal();
    if (!open && dialog.open) dialog.close();
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={`${dialogId}-title`}
      aria-describedby={description ? `${dialogId}-description` : undefined}
      className={`fixed inset-0 m-auto max-h-[92vh] w-[min(94vw,34rem)] max-w-none overflow-hidden border border-border bg-card p-0 text-card-foreground shadow-2xl backdrop:bg-slate-950/75 ${className}`}
      onCancel={(event) => {
        event.preventDefault();
        onOpenChange(false);
      }}
      onClose={() => onOpenChange(false)}
      onClick={(event) => {
        if (event.target === event.currentTarget) onOpenChange(false);
      }}
    >
      <div className="flex max-h-[92vh] min-h-0 flex-col">
        <header className="shrink-0 border-b border-border px-4 py-3">
          <h2
            id={`${dialogId}-title`}
            className="text-sm font-semibold tracking-wide"
          >
            {title}
          </h2>
          {description && (
            <p
              id={`${dialogId}-description`}
              className="mt-1 text-xs text-muted-foreground"
            >
              {description}
            </p>
          )}
        </header>
        {children}
      </div>
    </dialog>
  );
}
