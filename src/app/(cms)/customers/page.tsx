import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { CustomerManager } from "./_components/customer-manager";

export default function CustomersPage() {
  return (
    <div className="flex flex-1 flex-col gap-8">
      <div className="w-full max-w-4xl">
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          Customers
        </h1>
        <p className="mt-2 text-muted-foreground">
          View customer accounts and archive ones that should no longer sign in.
        </p>
      </div>
      <Suspense
        fallback={<Skeleton className="h-96 w-full max-w-4xl rounded-xl" />}
      >
        <CustomerManager />
      </Suspense>
    </div>
  );
}
