"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDownIcon } from "@/components/ui/chevron-down";
import { Button } from "@/components/ui/button";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { SIDEBAR_SECTIONS } from "@/navigation/sidebar-items";

type CurrentAdmin = { name: string; email: string };

function initials(name: string) {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  return (parts[0][0] + (parts.length > 1 ? parts[parts.length - 1][0] : "")).toUpperCase();
}

export function AppSidebar({ admin }: { admin: CurrentAdmin }) {
  const pathname = usePathname();
  const isActiveRoute = (href: string) => pathname === href || (href !== "/" && pathname.startsWith(`${href}/`));

  return (
    <Sidebar collapsible="offcanvas">
      <SidebarHeader className="px-5 py-6">
        <Link href="/" className="flex items-center gap-3">
          <Image
            src="/conyet-logo.jpg"
            alt=""
            width={38}
            height={38}
            className="rounded-xl object-cover"
          />
          <span className="font-heading text-xl font-bold text-primary">
            Conyet <span className="text-foreground">CMS</span>
          </span>
        </Link>
      </SidebarHeader>

      <SidebarContent className="px-3">
        {SIDEBAR_SECTIONS.map((section) => (
          <Collapsible
            key={`${section.label}-${section.children.some((child) => isActiveRoute(child.href))}`}
            defaultOpen={section.children.some((child) => isActiveRoute(child.href))}
            className="group/collapsible"
          >
            <SidebarGroup className="gap-0.5 py-0.5">
              <CollapsibleTrigger
                render={
                  <Button
                    type="button"
                    variant="link"
                    className="h-10 w-full justify-between rounded-none px-3 text-sm font-semibold text-sidebar-foreground/80 hover:text-sidebar-foreground hover:no-underline"
                  >
                    {section.label}
                    <ChevronDownIcon
                      size={16}
                      aria-hidden="true"
                      className="transition-transform group-data-[panel-open]/collapsible:rotate-180"
                    />
                  </Button>
                }
              />
              <CollapsibleContent>
                <SidebarGroupContent>
                  <SidebarMenu className="gap-0.5">
                    {section.children.map((child) => (
                      <SidebarMenuItem key={child.href}>
                        <SidebarMenuButton
                          render={<Link href={child.href} />}
                          isActive={isActiveRoute(child.href)}
                          className="h-10 rounded-md pl-8 pr-3 text-sm text-sidebar-foreground/80 hover:bg-sidebar-accent/50 data-active:bg-sidebar-accent/50 data-active:font-semibold data-active:text-sidebar-foreground"
                        >
                          {child.label}
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </CollapsibleContent>
            </SidebarGroup>
          </Collapsible>
        ))}
      </SidebarContent>

      <SidebarFooter className="p-3">
        <DropdownMenu>
          <DropdownMenuTrigger
            className="group flex w-full items-center gap-3 rounded-md border border-sidebar-border bg-sidebar-accent/40 px-3 py-2.5 text-left transition-colors outline-none hover:bg-sidebar-accent/70 focus-visible:ring-2 focus-visible:ring-sidebar-ring aria-expanded:bg-sidebar-accent/70"
          >
            <span
              aria-hidden="true"
              className="flex size-9 shrink-0 items-center justify-center rounded-full bg-sidebar-primary text-sm font-semibold text-sidebar-primary-foreground"
            >
              {initials(admin.name)}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-medium text-sidebar-foreground">
                {admin.name}
              </p>
              <p className="truncate text-xs text-sidebar-foreground/70">
                {admin.email}
              </p>
            </div>
            <ChevronDownIcon
              size={16}
              aria-hidden="true"
              className="shrink-0 text-sidebar-foreground/60 transition-transform group-aria-expanded:rotate-180"
            />
          </DropdownMenuTrigger>
          <DropdownMenuContent side="top" align="end" className="w-(--anchor-width)">
            <form action="/api/admin/auth/sign-out" method="post">
              <DropdownMenuItem variant="destructive" render={<button type="submit" />}>
                Log out
              </DropdownMenuItem>
            </form>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarFooter>
    </Sidebar>
  );
}
