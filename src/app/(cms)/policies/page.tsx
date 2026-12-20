import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { PolicyManager } from "./_components/policy-manager";

export default function PoliciesPage() {
  return (
    <div className="flex flex-1 flex-col gap-8">
      <div className="w-full max-w-4xl">
        <h1 className="font-heading text-3xl font-bold tracking-tight">Terms &amp; Policies</h1>
        <p className="mt-2 text-muted-foreground">
          Manage the policy sections shown on the Conyet storefront. Each section is numbered
          automatically in the order listed here.
        </p>
      </div>
      <Suspense
        fallback={<Skeleton className="h-96 w-full max-w-4xl rounded-xl" />}
      >
        <PolicyManager />
      </Suspense>
    </div>
  );
}
