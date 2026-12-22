import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { VpnServerForm } from "../_components/vpn-server-form";

export default function NewVpnServerPage() {
  return (
    <Suspense
      fallback={<Skeleton className="h-96 w-full max-w-2xl rounded-xl" />}
    >
      <VpnServerForm
        title="Add Outline Server"
        subtitle="Register an Outline server. Paste the management API URL and cert fingerprint from its server config — it's verified before saving."
      />
    </Suspense>
  );
}
