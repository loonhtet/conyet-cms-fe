import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { AdminDetail } from "./_components/admin-detail";

async function AdminDetailLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <AdminDetail key={id} id={id} />;
}

export default function AdminDetailPage({
  params,
}: PageProps<"/admins/[id]">) {
  return (
    <div className="flex flex-1 flex-col gap-8">
      <div className="w-full max-w-4xl">
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          Admin Details
        </h1>
        <p className="mt-2 text-muted-foreground">
          View and update administrator account information.
        </p>
      </div>
      <Suspense fallback={<Skeleton className="h-56 w-full max-w-4xl rounded-xl" />}>
        <AdminDetailLoader params={params} />
      </Suspense>
    </div>
  );
}
