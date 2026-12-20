import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { EmailLogManager } from "./_components/email-log-manager";

export default function EmailsPage() {
  return (
    <div className="flex flex-1 flex-col gap-8">
      <div className="w-full max-w-5xl">
        <h1 className="font-heading text-3xl font-bold tracking-tight">Emails</h1>
        <p className="mt-2 text-muted-foreground">
          Transactional emails the system has sent.
        </p>
      </div>
      <Suspense
        fallback={<Skeleton className="h-96 w-full max-w-5xl rounded-xl" />}
      >
        <EmailLogManager />
      </Suspense>
    </div>
  );
}
