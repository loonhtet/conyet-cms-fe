import type { ReactNode } from "react";
import { cn } from "cn";

export function ShimmerLabel({
  active,
  children,
  className,
}: {
  active: boolean;
  children: ReactNode;
  className?: string;
}) {
  return (
    <span className={cn(active && "shimmer-text", className)}>{children}</span>
  );
}
