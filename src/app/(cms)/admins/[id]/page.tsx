import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminDetail } from "./_components/admin-detail";

async function AdminDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <AdminDetail
      key={id}
      id={id}
      title="Admin Details"
      subtitle="View and update administrator account information."
    />
  );
}

export default function AdminDetailPage({
  params,
}: PageProps<"/admins/[id]">) {
  return (
    <Suspense
      fallback={<Skeleton className="h-96 w-full max-w-4xl rounded-xl" />}
    >
      <AdminDetailLoader params={params} />
    </Suspense>
  );
}
