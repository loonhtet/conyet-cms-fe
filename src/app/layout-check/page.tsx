"use client";

import {
  Sidebar,
  SidebarContent,
  SidebarHeader,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";

export default function LayoutCheckPage() {
  return (
    <SidebarProvider>
      <Sidebar>
        <SidebarHeader className="p-4 font-semibold">Conyet CMS</SidebarHeader>
        <SidebarContent className="p-4 text-sm text-muted-foreground">
          <p>Content Management</p>
          <p>Product Management</p>
          <p>Finance &amp; Transactions</p>
          <p>Account Management</p>
        </SidebarContent>
      </Sidebar>
      <SidebarInset className="min-w-0">
        <header className="sticky top-0 z-10 flex h-16 items-center gap-3 border-b bg-background/95 px-5 backdrop-blur-sm md:px-10">
          <SidebarTrigger />
          <span className="font-heading text-sm font-semibold">Layout check</span>
        </header>
        <main className="flex min-w-0 flex-1 flex-col overflow-x-auto px-5 py-8 md:px-10 md:py-10">
          <h1 className="font-heading text-2xl font-semibold">Products</h1>
          <p className="mt-2 text-muted-foreground">
            Manage the products in the Conyet catalog.
          </p>
          {/* Deliberately wider than the column to force horizontal overflow. */}
          <div className="mt-6 rounded-xl border border-border bg-card p-4">
            <div style={{ width: 1600 }} className="rounded-md bg-muted/40 p-4">
              This block is 1600px wide to force the main area to overflow
              horizontally. If the layout is correct it should scroll inside the
              main area rather than clip the page.
            </div>
          </div>
          {/* Tall content to exercise vertical scroll inside main. */}
          <div style={{ height: 1400 }} className="mt-6 rounded-xl border border-border bg-card p-4">
            Tall filler to make the main area scroll vertically.
          </div>
          {/* Sticky bottom bar, same pattern the product pages use. */}
          <div className="sticky bottom-0 z-20 mt-auto -mx-5 -mb-8 border-t border-border bg-background/95 px-5 py-3 backdrop-blur-sm md:-mx-10 md:-mb-10 md:px-10">
            <div className="flex w-full items-center justify-end">
              <span className="rounded-md bg-primary px-4 py-2 text-sm text-primary-foreground">
                Sticky bottom bar
              </span>
            </div>
          </div>
        </main>
      </SidebarInset>
    </SidebarProvider>
  );
}
