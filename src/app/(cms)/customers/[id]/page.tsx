import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { CustomerDetail } from "./_components/customer-detail";

async function CustomerDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <CustomerDetail
      key={id}
      id={id}
      title="Customer Details"
      subtitle="View a customer account and archive or restore access."
    />
  );
}

export default function CustomerDetailPage({
  params,
}: PageProps<"/customers/[id]">) {
  return (
    <Suspense
      fallback={<Skeleton className="h-96 w-full max-w-4xl rounded-xl" />}
    >
      <CustomerDetailLoader params={params} />
    </Suspense>
  );
}
