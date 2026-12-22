import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { VpnServerForm } from "../_components/vpn-server-form";

async function VpnServerFormLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <VpnServerForm
      key={id}
      id={id}
      title="Outline Server Details"
      subtitle="View, update, or remove this Outline server."
    />
  );
}

export default function VpnServerDetailPage({
  params,
}: PageProps<"/vpn-servers/[id]">) {
  return (
    <Suspense
      fallback={<Skeleton className="h-96 w-full max-w-2xl rounded-xl" />}
    >
      <VpnServerFormLoader params={params} />
    </Suspense>
  );
}
