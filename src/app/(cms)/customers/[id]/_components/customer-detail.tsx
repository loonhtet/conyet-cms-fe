"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ErrorState } from "@/components/error-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ChevronLeftIcon } from "@/components/ui/chevron-left";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { FALLBACK_ERROR_MESSAGE } from "@/lib/api";
import { customerApi, type CustomerRecord } from "@/lib/customers";
import { toast } from "@/lib/toast";

function errorMessage(error: unknown) {
  return error instanceof Error && error.message
    ? error.message
    : FALLBACK_ERROR_MESSAGE;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="space-y-1.5">
      <Label>{label}</Label>
      <p className="text-sm text-foreground">{value}</p>
    </div>
  );
}

export function CustomerDetail({
  id,
  title,
  subtitle,
}: {
  id: string;
  title: string;
  subtitle: string;
}) {
  const router = useRouter();
  const [customer, setCustomer] = useState<CustomerRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    customerApi
      .get(id, controller.signal)
      .then((record) => {
        setCustomer(record);
        setLoadError(null);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setLoadError(errorMessage(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id]);

  const archivedAt = customer?.archivedAt ?? null;

  async function handleArchiveToggle() {
    setArchiving(true);
    try {
      const updated = archivedAt
        ? await customerApi.unarchive(id)
        : await customerApi.archive(id);
      setCustomer(updated);
      toast.add({
        type: "success",
        title: updated.archivedAt ? "Customer archived." : "Customer unarchived.",
        timeout: 4000,
      });
    } catch {
      // The backend message surfaces via the global error toast.
    } finally {
      setArchiving(false);
      setConfirmOpen(false);
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="mb-8 flex w-full max-w-4xl flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold tracking-tight">
            {title}
          </h1>
          <p className="mt-2 text-muted-foreground">{subtitle}</p>
        </div>
        {customer ? (
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-10 px-4 text-muted-foreground hover:text-foreground"
            loading={archiving}
            disabled={archiving}
            onClick={() => setConfirmOpen(true)}
          >
            {archivedAt ? "Unarchive" : "Archive"}
          </Button>
        ) : null}
      </header>

      <section className="w-full max-w-4xl space-y-5 pb-6">
        {loading ? (
          <Skeleton className="h-56 rounded-xl" />
        ) : loadError ? (
          <ErrorState message={loadError} />
        ) : customer ? (
          <>
            {archivedAt ? (
              <div className="rounded-xl border border-neutral bg-neutral p-3 text-sm text-neutral-foreground">
                <span className="font-medium">Archived.</span>{" "}
                <span>
                  This customer can&apos;t sign in until you unarchive the account.
                </span>
              </div>
            ) : null}

            <Card className="rounded-xl border border-border bg-card py-8 shadow-sm ring-0">
              <CardContent className="space-y-6 px-8">
                <Detail label="Name" value={customer.name} />
                <Detail label="Email" value={customer.email} />
                <Detail label="Joined" value={formatDate(customer.createdAt)} />
              </CardContent>
            </Card>
          </>
        ) : null}
      </section>

      <div className="sticky bottom-0 z-20 mt-auto -mx-5 -mb-8 border-t border-border bg-background/95 px-5 py-3 backdrop-blur-sm md:-mx-10 md:-mb-10 md:px-10">
        <div className="flex w-full items-center justify-start">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-10 gap-2 px-4"
            disabled={archiving}
            onClick={() => router.back()}
          >
            <ChevronLeftIcon size={16} />
            Go back
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={archivedAt ? "Unarchive this customer?" : "Archive this customer?"}
        description={
          archivedAt
            ? "They'll be able to sign in to the storefront again."
            : "They won't be able to sign in to the storefront until you unarchive the account."
        }
        confirmLabel={archivedAt ? "Unarchive" : "Archive"}
        loading={archiving}
        onConfirm={handleArchiveToggle}
      />
    </div>
  );
}
