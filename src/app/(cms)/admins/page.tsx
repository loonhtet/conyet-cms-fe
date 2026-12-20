import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminManager } from "./_components/admin-manager";

export default function AdminsPage() {
  return (
    <div className="flex flex-1 flex-col gap-8">
      <div className="w-full max-w-4xl">
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          Admins
        </h1>
        <p className="mt-2 text-muted-foreground">
          Manage administrator accounts for the Conyet CMS.
        </p>
      </div>
      {/* The manager renders animated (motion) icons, which read the clock
          during render; a Suspense boundary keeps that out of the prerender. */}
      <Suspense
        fallback={<Skeleton className="h-96 w-full max-w-4xl rounded-xl" />}
      >
        <AdminManager />
      </Suspense>
    </div>
  );
}
