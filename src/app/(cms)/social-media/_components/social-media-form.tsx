"use client";

import { useEffect, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { ErrorState } from "@/components/error-state";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import { FALLBACK_ERROR_MESSAGE } from "@/lib/api";
import { socialMediaApi, type SocialMediaLinks } from "@/lib/social-media";
import {
  SOCIAL_MEDIA_URL_LIMIT,
  socialMediaLinksSchema,
} from "@/lib/social-media-validation";
import { toast } from "@/lib/toast";

const SOCIAL_FIELDS: Array<{
  name: keyof SocialMediaLinks;
  label: string;
  placeholder: string;
}> = [
  {
    name: "facebook",
    label: "Facebook",
    placeholder: "https://facebook.com/conyet",
  },
  {
    name: "messenger",
    label: "Messenger",
    placeholder: "https://m.me/conyet",
  },
  {
    name: "telegram",
    label: "Telegram",
    placeholder: "https://t.me/conyet",
  },
];

function errorMessage(error: unknown) {
  return error instanceof Error && error.message
    ? error.message
    : FALLBACK_ERROR_MESSAGE;
}

export function SocialMediaForm() {
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<SocialMediaLinks>({
    resolver: zodResolver(socialMediaLinksSchema),
    defaultValues: {
      facebook: "",
      messenger: "",
      telegram: "",
    },
  });

  useEffect(() => {
    const controller = new AbortController();
    socialMediaApi
      .get(controller.signal)
      .then((links) => {
        reset(links);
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
  }, [reset]);

  const onSubmit = handleSubmit(async (values) => {
    setSaveError(null);
    try {
      const updated = await socialMediaApi.update(values);
      reset(updated);
      toast.add({
        type: "success",
        title: "Social media links saved.",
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
          <div className="flex flex-col gap-3">
            {[0, 1, 2].map((placeholder) => (
              <Skeleton key={placeholder} className="h-20 rounded-xl" />
            ))}
          </div>
        ) : loadError ? (
          <ErrorState message={loadError} />
        ) : (
          <Card className="rounded-xl border border-border bg-card py-8 shadow-sm ring-0">
            <CardContent className="space-y-6 px-8">
              {SOCIAL_FIELDS.map((field) => {
                const fieldError = errors[field.name]?.message;
                const inputId = `social-${field.name}`;
                const errorId = `${inputId}-error`;
                return (
                  <div key={field.name} className="space-y-2">
                    <Label htmlFor={inputId}>{field.label}</Label>
                    <Input
                      id={inputId}
                      type="url"
                      className="h-11"
                      maxLength={SOCIAL_MEDIA_URL_LIMIT}
                      placeholder={field.placeholder}
                      disabled={isSubmitting}
                      aria-invalid={Boolean(fieldError)}
                      aria-describedby={fieldError ? errorId : undefined}
                      {...register(field.name)}
                    />
                    {fieldError ? (
                      <p id={errorId} className="text-xs text-destructive">
                        {fieldError}
                      </p>
                    ) : null}
                  </div>
                );
              })}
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
