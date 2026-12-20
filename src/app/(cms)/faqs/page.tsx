import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { FaqManager } from "./_components/faq-manager";

export default function FaqsPage() {
  return (
    <div className="flex flex-1 flex-col gap-8">
      <div className="w-full max-w-4xl">
        <h1 className="font-heading text-3xl font-bold tracking-tight">FAQs</h1>
        <p className="mt-2 text-muted-foreground">
          Manage the frequently asked questions shown on the Conyet storefront.
        </p>
      </div>
      <Suspense
        fallback={<Skeleton className="h-96 w-full max-w-4xl rounded-xl" />}
      >
        <FaqManager />
      </Suspense>
    </div>
  );
}
