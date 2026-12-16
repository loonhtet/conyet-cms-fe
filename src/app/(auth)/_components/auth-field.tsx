import type { ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { cn } from "cn";

export const authControlClass =
  "h-11 rounded-xl px-3.5 text-sm shadow-xs transition-shadow";

export function Field({
  id,
  label,
  action,
  hint,
  error,
  children,
  className,
}: {
  id?: string;
  label: ReactNode;
  action?: ReactNode;
  hint?: ReactNode;
  error?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("space-y-2", className)}>
      <div className="flex items-baseline justify-between gap-3">
        <Label
          htmlFor={id}
          className="text-[0.8125rem] font-medium text-foreground/90"
        >
          {label}
        </Label>
        {action}
      </div>
      {children}
      {error ? (
        <p className="text-xs font-medium text-destructive">{error}</p>
      ) : hint ? (
        <p className="text-xs text-muted-foreground">{hint}</p>
      ) : null}
    </div>
  );
}

export function FormError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p
      role="alert"
      className="rounded-xl border border-destructive/25 bg-destructive/10 px-3.5 py-2.5 text-xs font-medium text-destructive"
    >
      {message}
    </p>
  );
}
