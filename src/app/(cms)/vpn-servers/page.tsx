import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { VpnServerManager } from "./_components/vpn-server-manager";

export default function VpnServersPage() {
  return (
    <div className="flex flex-1 flex-col gap-8">
      <div className="w-full max-w-4xl">
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          Outline Servers
        </h1>
        <p className="mt-2 text-muted-foreground">
          Register Outline servers, check their health and load, and set which
          ones are available to issue keys.
        </p>
      </div>
      <Suspense
        fallback={<Skeleton className="h-96 w-full max-w-4xl rounded-xl" />}
      >
        <VpnServerManager />
      </Suspense>
    </div>
  );
}
