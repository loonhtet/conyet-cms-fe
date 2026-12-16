import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { ThemeToggle } from "@/components/theme-toggle";
import { AuthAside } from "./_components/auth-aside";
import { CurrentYear } from "./_components/current-year";

export const metadata = { referrer: "no-referrer" } as const;

export default function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="min-h-screen bg-background lg:grid lg:min-h-screen lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1fr)]">
      <AuthAside />

      <div className="flex min-h-screen flex-col lg:min-h-0">
        <header className="flex items-center justify-between px-5 py-5 sm:px-8 lg:justify-end lg:px-10 lg:py-6">
          <Link href="/" className="flex items-center gap-2.5 lg:hidden">
            <Image
              src="/conyet-logo.jpg"
              alt=""
              width={32}
              height={32}
              className="rounded-lg object-cover"
            />
            <span className="font-heading text-base font-bold text-foreground">
              Conyet <span className="text-primary">CMS</span>
            </span>
          </Link>
          <ThemeToggle />
        </header>

        <main className="flex flex-1 items-center justify-center px-5 pb-10 sm:px-8 lg:px-10 lg:pb-16">
          <div className="w-full max-w-[25rem]">{children}</div>
        </main>

        <footer className="px-5 pb-6 text-center text-xs text-muted-foreground sm:px-8 lg:hidden">
          &copy; <CurrentYear /> Conyet. Admin access only.
        </footer>
      </div>
    </div>
  );
}
