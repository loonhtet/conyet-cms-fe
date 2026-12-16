import type { ReactNode } from "react";
import { cn } from "cn";

export function AuthCard({
  title,
  description,
  eyebrow,
  children,
  footer,
  icon,
  className,
}: {
  title: string;
  description?: ReactNode;
  eyebrow?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  icon?: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "rounded-3xl border border-border/70 bg-card p-7 shadow-lg shadow-foreground/5 sm:p-9",
        "lg:border-0 lg:bg-transparent lg:p-0 lg:shadow-none",
        className,
      )}
    >
      <header className="space-y-4">
        {icon ? (
          <div className="flex size-12 items-center justify-center rounded-2xl bg-primary/12 text-primary ring-1 ring-primary/20">
            {icon}
          </div>
        ) : null}

        <div className="space-y-2.5">
          {eyebrow ? (
            <p className="text-[0.6875rem] font-semibold tracking-[0.14em] text-primary uppercase">
              {eyebrow}
            </p>
          ) : null}
          <h1 className="font-heading text-[1.75rem] leading-tight font-bold tracking-tight text-balance">
            {title}
          </h1>
          {description ? (
            <p className="max-w-[38ch] text-sm leading-relaxed text-muted-foreground">
              {description}
            </p>
          ) : null}
        </div>
      </header>

      <div className="mt-8">{children}</div>

      {footer ? (
        <div className="mt-8 border-t border-border/70 pt-6 text-sm text-muted-foreground">
          {footer}
        </div>
      ) : null}
    </section>
  );
}
