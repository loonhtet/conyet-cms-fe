"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { Button } from "@/components/ui/button";
import { ChevronLeftIcon } from "@/components/ui/chevron-left";
import { DeleteIcon } from "@/components/ui/delete";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/format";
import { adminApi } from "@/lib/admins";
import {
  ADMIN_NAME_LIMIT,
  adminUpdateSchema,
  type AdminUpdateInput,
} from "@/lib/admin-validation";
import { toast } from "@/lib/toast";

export function AdminDetail({
  id,
  title,
  subtitle,
}: {
  id: string;
  title: string;
  subtitle: string;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);
  const [archivedAt, setArchivedAt] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [archiving, setArchiving] = useState(false);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<AdminUpdateInput>({
    resolver: zodResolver(adminUpdateSchema),
    defaultValues: {
      name: "",
      email: "",
    },
  });

  useEffect(() => {
    const controller = new AbortController();
    adminApi
      .get(id, controller.signal)
      .then((record) => {
        reset({ name: record.name, email: record.email });
        setArchivedAt(record.archivedAt);
        setLoadError(null);
        setSaveError(null);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setLoadError(errorMessage(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id, reloadToken, reset]);

  async function handleArchiveToggle() {
    setArchiving(true);
    try {
      const updated = archivedAt
        ? await adminApi.unarchive(id)
        : await adminApi.archive(id);
      setArchivedAt(updated.archivedAt);
      toast.add({
        type: "success",
        title: updated.archivedAt ? "Admin archived." : "Admin unarchived.",
        timeout: 4000,
      });
    } catch {
      // The backend message (e.g. archiving yourself) surfaces via the toast.
    } finally {
      setArchiving(false);
      setConfirmOpen(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await adminApi.remove(id);
      toast.add({ type: "success", title: "Admin deleted.", timeout: 4000 });
      router.push("/admins");
    } catch {
      // The backend message (e.g. not archived) surfaces via the global toast.
      setDeleting(false);
      setDeleteOpen(false);
    }
  }

  const onSubmit = handleSubmit(async (values) => {
    setSaveError(null);
    try {
      const updated = await adminApi.update(id, values);
      reset({ name: updated.name, email: updated.email });
      toast.add({
        type: "success",
        title: "Admin details saved.",
        timeout: 4000,
      });
    } catch {
      // The backend message is shown as a toast; the banner is a short nudge.
      setSaveError("Couldn't save your changes. Please try again.");
    }
  });

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-1 flex-col">
      <header className="mb-8 flex w-full max-w-4xl flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold tracking-tight">
            {title}
          </h1>
          <p className="mt-2 text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex items-center gap-2">
          {archivedAt ? (
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="h-10 gap-2 px-4 text-destructive hover:bg-destructive/10 hover:text-destructive"
              loading={deleting}
              disabled={deleting || archiving || isSubmitting || loading || Boolean(loadError)}
              onClick={() => setDeleteOpen(true)}
            >
              <DeleteIcon size={16} />
              Delete
            </Button>
          ) : null}
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-10 px-4 text-muted-foreground hover:text-foreground"
            loading={archiving}
            disabled={archiving || deleting || isSubmitting || loading || Boolean(loadError)}
            onClick={() => setConfirmOpen(true)}
          >
            {archivedAt ? "Unarchive" : "Archive"}
          </Button>
        </div>
      </header>
      <section className="w-full max-w-4xl space-y-5 pb-6">
        {saveError ? (
          <div
            role="alert"
            className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {saveError}
          </div>
        ) : null}

        {!loading && !loadError && archivedAt ? (
          <div className="rounded-xl border border-neutral bg-neutral p-3 text-sm text-neutral-foreground">
            <span className="font-medium">Archived.</span>{" "}
            <span>
              This admin can&apos;t sign in until you unarchive the account.
            </span>
          </div>
        ) : null}

        {loading ? (
          <Skeleton className="h-56 rounded-xl" />
        ) : loadError ? (
          <div className="rounded-2xl border border-dashed border-destructive/40 bg-card p-10 text-center">
            <p className="font-heading text-base font-medium">
              Could not load admin
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{loadError}</p>
            <Button
              type="button"
              variant="outline"
              className="mt-4"
              onClick={() => {
                setLoading(true);
                setLoadError(null);
                setReloadToken((token) => token + 1);
              }}
            >
              Try again
            </Button>
          </div>
        ) : (
          <Card className="rounded-xl border border-border bg-card py-8 shadow-sm ring-0">
            <CardContent className="space-y-6 px-8">
              <div className="space-y-2">
                <Label htmlFor="admin-detail-name">Name</Label>
                <Input
                  id="admin-detail-name"
                  type="text"
                  className="h-11"
                  maxLength={ADMIN_NAME_LIMIT}
                  placeholder="e.g. Jane Doe"
                  disabled
                  aria-invalid={Boolean(errors.name)}
                  aria-describedby={
                    errors.name ? "admin-detail-name-error" : undefined
                  }
                  {...register("name")}
                />
                {errors.name?.message ? (
                  <p
                    id="admin-detail-name-error"
                    className="text-xs text-destructive"
                  >
                    {errors.name.message}
                  </p>
                ) : null}
              </div>

              <div className="space-y-2">
                <Label htmlFor="admin-detail-email">Email</Label>
                <Input
                  id="admin-detail-email"
                  type="email"
                  className="h-11"
                  placeholder="e.g. admin@conyet.com"
                  disabled
                  aria-invalid={Boolean(errors.email)}
                  aria-describedby={
                    errors.email ? "admin-detail-email-error" : undefined
                  }
                  {...register("email")}
                />
                {errors.email?.message ? (
                  <p
                    id="admin-detail-email-error"
                    className="text-xs text-destructive"
                  >
                    {errors.email.message}
                  </p>
                ) : null}
              </div>
            </CardContent>
          </Card>
        )}
      </section>

      <div className="sticky bottom-0 z-20 mt-auto -mx-5 -mb-8 border-t border-border bg-background/95 px-5 py-3 backdrop-blur-sm md:-mx-10 md:-mb-10 md:px-10">
        <div className="flex w-full items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-10 gap-2 px-4"
            disabled={isSubmitting || archiving}
            onClick={() => router.back()}
          >
            <ChevronLeftIcon size={16} />
            Go back
          </Button>
          <Button
            type="submit"
            size="lg"
            className="h-10 px-5"
            loading={isSubmitting}
            disabled={!isDirty || isSubmitting || loading || Boolean(loadError)}
          >
            Save Changes
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title={archivedAt ? "Unarchive this admin?" : "Archive this admin?"}
        description={
          archivedAt
            ? "They'll be able to sign in again."
            : "They won't be able to sign in until you unarchive the account."
        }
        confirmLabel={archivedAt ? "Unarchive" : "Archive"}
        loading={archiving}
        onConfirm={handleArchiveToggle}
      />

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={(next) => {
          if (!next && !deleting) setDeleteOpen(false);
        }}
        title="Delete this admin?"
        description="This permanently deletes the archived admin account. This can't be undone."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
      />
    </form>
  );
}
