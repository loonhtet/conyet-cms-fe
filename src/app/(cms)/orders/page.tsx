import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderManager } from "./_components/order-manager";

export default function OrdersPage() {
  return (
    <div className="flex flex-1 flex-col gap-8">
      <div className="w-full max-w-5xl">
        <h1 className="font-heading text-3xl font-bold tracking-tight">Orders</h1>
        <p className="mt-2 text-muted-foreground">
          Review customer purchases, confirm payment, and deliver the product.
        </p>
      </div>
      <Suspense
        fallback={<Skeleton className="h-96 w-full max-w-5xl rounded-xl" />}
      >
        <OrderManager />
      </Suspense>
    </div>
  );
}
