"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ErrorState } from "@/components/error-state";
import { Button } from "@/components/ui/button";
import { ChevronLeftIcon } from "@/components/ui/chevron-left";
import { DeleteIcon } from "@/components/ui/delete";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/format";
import { toast } from "@/lib/toast";
import {
  vpnServerApi,
  type VpnServerStatus,
  type VpnServerWrite,
} from "@/lib/vpn-servers";
import {
  VPN_SERVER_NAME_LIMIT,
  VPN_SERVER_NOTE_LIMIT,
  VPN_STATUS_LABELS,
  vpnServerCreateSchema,
  vpnServerStatuses,
} from "@/lib/vpn-server-validation";

type FormValues = {
  name: string;
  apiUrl: string;
  certSha256: string;
  status: VpnServerStatus;
  note: string;
};

export function VpnServerForm({
  id,
  title,
  subtitle,
}: {
  id?: string;
  title: string;
  subtitle: string;
}) {
  const router = useRouter();
  const isEdit = id !== undefined;

  const [loading, setLoading] = useState(isEdit);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // The values loaded for an edit, so we send only the fields that changed.
  const loadedRef = useRef<FormValues | null>(null);

  const {
    register,
    control,
    handleSubmit,
    reset,
    watch,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<FormValues>({
    resolver: zodResolver(vpnServerCreateSchema),
    defaultValues: { name: "", apiUrl: "", certSha256: "", status: "ACTIVE", note: "" },
  });

  useEffect(() => {
    if (!isEdit) return;
    const controller = new AbortController();
    vpnServerApi
      .get(id, controller.signal)
      .then((server) => {
        const values: FormValues = {
          name: server.name,
          apiUrl: server.apiUrl,
          certSha256: server.certSha256,
          status: server.status,
          note: server.note ?? "",
        };
        loadedRef.current = values;
        reset(values);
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
  }, [id, isEdit, reset]);

  const busy = isSubmitting || deleting;

  const onSubmit = handleSubmit(async (values) => {
    setSaveError(null);
    try {
      if (isEdit) {
        const loaded = loadedRef.current;
        const patch: VpnServerWrite = {};
        if (!loaded || values.name !== loaded.name) patch.name = values.name;
        if (!loaded || values.status !== loaded.status) patch.status = values.status;
        if (!loaded || values.apiUrl !== loaded.apiUrl) patch.apiUrl = values.apiUrl;
        if (!loaded || values.certSha256 !== loaded.certSha256) {
          patch.certSha256 = values.certSha256;
        }
        if (!loaded || values.note !== loaded.note) patch.note = values.note;
        if (Object.keys(patch).length > 0) await vpnServerApi.update(id, patch);
        toast.add({ type: "success", title: "Outline server saved.", timeout: 4000 });
      } else {
        await vpnServerApi.create(values);
        toast.add({ type: "success", title: "Outline server added.", timeout: 4000 });
      }
      router.push("/vpn-servers");
    } catch {
      // The backend message (e.g. "Could not reach the Outline server…") shows
      // as the global error toast; keep the form so the details can be fixed.
    }
  });

  const handleDelete = async () => {
    if (!isEdit) return;
    setDeleting(true);
    setSaveError(null);
    try {
      await vpnServerApi.remove(id);
      toast.add({ type: "success", title: "Outline server deleted.", timeout: 4000 });
      router.push("/vpn-servers");
    } catch {
      setDeleting(false);
      setSaveError("Couldn't delete this server. Please try again.");
    }
  };

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-1 flex-col">
      <header className="mb-8 flex w-full max-w-2xl flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold tracking-tight">
            {title}
          </h1>
          <p className="mt-2 text-muted-foreground">{subtitle}</p>
        </div>
        {isEdit ? (
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-10 gap-2 px-4 text-destructive hover:bg-destructive/10 hover:text-destructive"
            loading={deleting}
            disabled={busy || loading || Boolean(loadError)}
            onClick={() => setConfirmOpen(true)}
          >
            <DeleteIcon size={16} />
            Delete
          </Button>
        ) : null}
      </header>

      <section className="w-full max-w-2xl space-y-5 pb-6">
        {saveError ? (
          <div
            role="alert"
            className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {saveError}
          </div>
        ) : null}

        {loading ? (
          <Skeleton className="h-96 rounded-xl" />
        ) : loadError ? (
          <ErrorState message={loadError} />
        ) : (
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-3">
                <Label htmlFor="vpn-name">Name</Label>
                <span
                  className={`text-xs ${errors.name ? "text-destructive" : "text-muted-foreground"}`}
                >
                  {watch("name")?.length ?? 0} / {VPN_SERVER_NAME_LIMIT}
                </span>
              </div>
              <Input
                id="vpn-name"
                type="text"
                className="h-11"
                maxLength={VPN_SERVER_NAME_LIMIT}
                placeholder="e.g. Singapore 1"
                disabled={busy}
                aria-invalid={Boolean(errors.name)}
                aria-describedby={errors.name ? "vpn-name-error" : undefined}
                {...register("name")}
              />
              {errors.name?.message ? (
                <p id="vpn-name-error" className="text-xs text-destructive">
                  {errors.name.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="vpn-api-url">Management API URL</Label>
              <Input
                id="vpn-api-url"
                className="h-11 font-mono text-sm"
                placeholder="https://host:port/secret"
                disabled={busy || isEdit}
                aria-invalid={Boolean(errors.apiUrl)}
                aria-describedby={
                  errors.apiUrl ? "vpn-api-url-error" : undefined
                }
                {...register("apiUrl")}
              />
              {errors.apiUrl?.message ? (
                <p id="vpn-api-url-error" className="text-xs text-destructive">
                  {errors.apiUrl.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="vpn-cert">
                Certificate fingerprint (SHA-256)
              </Label>
              <Input
                id="vpn-cert"
                className="h-11 font-mono text-sm"
                placeholder="64 hex characters"
                disabled={busy || isEdit}
                aria-invalid={Boolean(errors.certSha256)}
                aria-describedby={errors.certSha256 ? "vpn-cert-error" : undefined}
                {...register("certSha256")}
              />
              {errors.certSha256?.message ? (
                <p id="vpn-cert-error" className="text-xs text-destructive">
                  {errors.certSha256.message}
                </p>
              ) : null}
            </div>

            <div className="space-y-2">
              <Label htmlFor="vpn-status">Status</Label>
              <Controller
                control={control}
                name="status"
                render={({ field }) => (
                  <Select
                    value={field.value}
                    onValueChange={field.onChange}
                    disabled={busy}
                  >
                    <SelectTrigger id="vpn-status" className="h-11 w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {vpnServerStatuses.map((status) => (
                        <SelectItem key={status} value={status}>
                          {VPN_STATUS_LABELS[status]}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="vpn-note">Note</Label>
              <Textarea
                id="vpn-note"
                rows={7}
                className="min-h-40"
                maxLength={VPN_SERVER_NOTE_LIMIT}
                disabled={busy}
                aria-invalid={Boolean(errors.note)}
                {...register("note")}
              />
              {errors.note?.message ? (
                <p className="text-xs text-destructive">{errors.note.message}</p>
              ) : null}
            </div>
          </div>
        )}
      </section>

      <div className="sticky bottom-0 z-20 mt-auto -mx-5 -mb-8 border-t border-border bg-background/95 px-5 py-3 backdrop-blur-sm md:-mx-10 md:-mb-10 md:px-10">
        <div className="flex w-full items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-10 gap-2 px-4"
            disabled={busy}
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
            disabled={busy || loading || Boolean(loadError) || (isEdit && !isDirty)}
          >
            {isEdit ? "Save Changes" : "Add"}
          </Button>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete Outline server?"
        description="Keys already issued on it will stop being managed here. This can't be undone."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
      />
    </form>
  );
}
