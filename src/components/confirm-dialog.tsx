"use client";

import type { ReactNode } from "react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";

type ConfirmDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: ReactNode;
  description?: ReactNode;
  /** Optional content rendered between the description and the action buttons. */
  children?: ReactNode;
  /** Extra classes for the dialog panel, e.g. to widen it for a form. */
  contentClassName?: string;
  confirmLabel?: string;
  cancelLabel?: string;
  onConfirm: () => void;
  /** Shows a spinner on the confirm button and blocks closing while true. */
  loading?: boolean;
  /** Styles the confirm button as a destructive action. */
  destructive?: boolean;
};

/**
 * A controlled confirmation modal. Hold the open state in the parent, run the
 * action in `onConfirm`, and reflect its pending state through `loading`.
 */
export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  contentClassName,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  onConfirm,
  loading = false,
  destructive = false,
}: ConfirmDialogProps) {
  return (
    <AlertDialog
      open={open}
      onOpenChange={(next) => {
        // Don't let the dialog close while the action is in flight.
        if (loading && !next) return;
        onOpenChange(next);
      }}
    >
      <AlertDialogContent className={contentClassName}>
        <AlertDialogHeader>
          <AlertDialogTitle>{title}</AlertDialogTitle>
          {description ? (
            <AlertDialogDescription>{description}</AlertDialogDescription>
          ) : null}
        </AlertDialogHeader>
        {children}
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>{cancelLabel}</AlertDialogCancel>
          <AlertDialogAction
            type="button"
            variant={destructive ? "destructive" : "default"}
            loading={loading}
            onClick={onConfirm}
          >
            {confirmLabel}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
