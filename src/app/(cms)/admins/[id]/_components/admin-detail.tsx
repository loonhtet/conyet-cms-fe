"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { FALLBACK_ERROR_MESSAGE } from "@/lib/api";
import { adminApi } from "@/lib/admins";
import {
  ADMIN_NAME_LIMIT,
  adminUpdateSchema,
  type AdminUpdateInput,
} from "@/lib/admin-validation";
import { toast } from "@/lib/toast";

function errorMessage(error: unknown) {
  return error instanceof Error && error.message
    ? error.message
    : FALLBACK_ERROR_MESSAGE;
}

export function AdminDetail({ id }: { id: string }) {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [reloadToken, setReloadToken] = useState(0);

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
      <section className="w-full max-w-4xl space-y-5 pb-6">
        {saveError ? (
          <div
            role="alert"
            className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {saveError}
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
                  disabled={isSubmitting}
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
                  disabled={isSubmitting}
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
        <div className="flex w-full items-center justify-end">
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
    </form>
  );
}
