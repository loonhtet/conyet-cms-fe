import type { ReactNode } from "react";

export type BadgeTone = "success" | "warning" | "danger" | "neutral";

const TONES: Record<BadgeTone, string> = {
  success: "bg-brand/10 text-brand",
  warning: "bg-warning/10 text-warning",
  danger: "bg-destructive/10 text-destructive",
  neutral: "bg-neutral text-neutral-foreground",
};

/** Shared status chip. Keep its size and shape here so every module matches. */
export function StatusBadge({
  tone,
  children,
}: {
  tone: BadgeTone;
  children: ReactNode;
}) {
  return (
    <span
      className={`inline-flex items-center rounded-md px-3 py-1 text-sm font-medium ${TONES[tone]}`}
    >
      {children}
    </span>
  );
}
