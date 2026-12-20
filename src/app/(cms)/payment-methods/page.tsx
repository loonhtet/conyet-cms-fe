import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { PaymentMethodManager } from "./_components/payment-method-manager";

export default function PaymentMethodsPage() {
  return (
    <div className="flex flex-1 flex-col gap-8">
      <div className="w-full max-w-4xl">
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          Payment Methods
        </h1>
        <p className="mt-2 text-muted-foreground">
          Manage the payment methods and QR codes shown on the Conyet storefront.
        </p>
      </div>
      <Suspense
        fallback={<Skeleton className="h-96 w-full max-w-4xl rounded-xl" />}
      >
        <PaymentMethodManager />
      </Suspense>
    </div>
  );
}
