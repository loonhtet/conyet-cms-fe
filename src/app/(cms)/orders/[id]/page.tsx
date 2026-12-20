import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { OrderDetail } from "./_components/order-detail";

async function OrderDetailLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderDetail key={id} id={id} />;
}

export default function OrderDetailPage({ params }: PageProps<"/orders/[id]">) {
  return (
    <Suspense
      fallback={<Skeleton className="h-96 w-full max-w-3xl rounded-xl" />}
    >
      <OrderDetailLoader params={params} />
    </Suspense>
  );
}
