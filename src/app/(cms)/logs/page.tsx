import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ApprovalLogManager } from "./_components/approval-log-manager";

export default function ApprovalLogsPage() {
  return (
    <div className="flex flex-1 flex-col gap-8">
      <div className="w-full max-w-4xl">
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          Log
        </h1>
        <p className="mt-2 text-muted-foreground">
          Every approved order and which admin approved it.
        </p>
      </div>
      <Suspense
        fallback={<Skeleton className="h-96 w-full max-w-4xl rounded-xl" />}
      >
        <ApprovalLogManager />
      </Suspense>
    </div>
  );
}
