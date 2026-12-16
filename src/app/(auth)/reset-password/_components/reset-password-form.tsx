"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AUTH_ROUTES } from "@/navigation/auth-routes";
import { Button } from "@/components/ui/button";
import { AuthCard } from "../../_components/auth-card";
import { Field, FormError } from "../../_components/auth-field";
import { PasswordField } from "../../_components/password-field";
import { adminPasswordSchema } from "../../_components/password-rules";
import { authErrorMessage, submitAuth } from "@/lib/auth-client";

const schema = z
  .object({
    password: adminPasswordSchema,
    confirm: z.string(),
  })
  .refine((data) => data.password === data.confirm, {
    path: ["confirm"],
    message: "Passwords do not match",
  });

type FormValues = z.infer<typeof schema>;

export function ResetPasswordForm({ hasToken }: { hasToken: boolean }) {
  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { password: "", confirm: "" },
  });


  const onSubmit = async (values: FormValues) => {
    setError("");
    try {
      await submitAuth("reset-password", { newPassword: values.password });
      window.location.replace(AUTH_ROUTES.resetSuccess);
    } catch (cause) {
      setError(authErrorMessage(cause));
    }
  };

  if (!hasToken) {
    return (
      <AuthCard
        eyebrow="Step 3 of 3"
        title="Reset link expired"
        description="This reset link is invalid or has expired. Start the process again to receive a fresh code."
        footer={
          <Link
            href={AUTH_ROUTES.forgotPassword}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Request a new code
          </Link>
        }
      >
        <div className="rounded-2xl border border-border/70 bg-muted/60 p-4 text-sm leading-relaxed text-muted-foreground">
          Verify your email to reset your password.
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      eyebrow="Step 3 of 3"
      title="Set a new password"
      description="Choose a password you have not used before. You will use it the next time you sign in."
      footer={
        <Link
          href={AUTH_ROUTES.login}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          Back to sign in
        </Link>
      }
    >
      <form
        method="post"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5"
        noValidate
      >
        <Field id="password" label="New password" error={errors.password?.message}>
          <PasswordField
            id="password"
            autoComplete="new-password"
            placeholder="Create a new password"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
        </Field>

        <Field id="confirm" label="Confirm password" error={errors.confirm?.message}>
          <PasswordField
            id="confirm"
            autoComplete="new-password"
            placeholder="Re-enter new password"
            aria-invalid={!!errors.confirm}
            {...register("confirm")}
          />
        </Field>

        <FormError message={error} />

        <Button
          type="submit"
          className="h-11 w-full rounded-xl text-sm font-semibold"
          loading={isSubmitting}
        >
          Update password
        </Button>
      </form>
    </AuthCard>
  );
}
