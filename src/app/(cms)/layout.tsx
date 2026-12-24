import { Suspense, type ReactNode } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import { ThemeToggle } from "@/components/theme-toggle";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { authenticatedAdminRequest } from "@/lib/admin-session";

type CurrentAdmin = { id: string; name: string; email: string };

// The CMS layout reads the admin session (cookies + an uncached auth fetch) to
// gate every route, so there is no meaningful static shell to prerender. Per
// Next's Cache Components guidance, opt this layout out of instant-navigation
// validation and let it render per request. `proxy.ts` still gates auth first.
export const instant = false;

export default async function CmsLayout({ children }: { children: ReactNode }) {
  const admin = await authenticatedAdminRequest<CurrentAdmin>("admin/auth/me");

  return (
    <SidebarProvider>
      <Suspense fallback={null}>
        <AppSidebar admin={{ name: admin.name, email: admin.email }} />
      </Suspense>
      <SidebarInset className="min-w-0 md:peer-data-[state=collapsed]:[&_[data-slot=cms-title]]:pointer-events-auto md:peer-data-[state=collapsed]:[&_[data-slot=cms-title]]:max-w-40 md:peer-data-[state=collapsed]:[&_[data-slot=cms-title]]:translate-x-0 md:peer-data-[state=collapsed]:[&_[data-slot=cms-title]]:opacity-100">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b bg-background/95 px-5 backdrop-blur-sm md:px-10">
          <SidebarTrigger />
          <span
            data-slot="cms-title"
            className="font-heading text-sm font-semibold whitespace-nowrap transition-all duration-200 ease-linear md:pointer-events-none md:max-w-0 md:-translate-x-1 md:overflow-hidden md:opacity-0"
          >
            Conyet CMS
          </span>
          <div className="ml-auto flex items-center gap-2">
            <ThemeToggle />
          </div>
        </header>
        <main className="flex min-w-0 flex-1 flex-col overflow-x-clip px-5 py-8 md:px-10 md:py-10">
          {children}
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
