"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AUTH_ROUTES } from "@/navigation/auth-routes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AuthCard } from "../_components/auth-card";
import { Field, FormError, authControlClass } from "../_components/auth-field";
import { PasswordField } from "../_components/password-field";
import { adminPasswordSchema } from "../_components/password-rules";
import { authErrorMessage, submitAuth } from "@/lib/auth-client";

const schema = z
  .object({
    fullName: z.string().trim().min(2, "Enter your full name").max(80, "Name must be at most 80 characters"),
    password: adminPasswordSchema,
    confirm: z.string(),
  })
  .refine((data) => data.password === data.confirm, {
    path: ["confirm"],
    message: "Passwords do not match",
  });

type FormValues = z.infer<typeof schema>;

function RegisterContent() {
  const searchParams = useSearchParams();
  const inviteToken = searchParams.get("token") ?? searchParams.get("inviteToken");
  const inviteEmail = searchParams.get("email") ?? "";
  const [error, setError] = useState("");

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: "",
      password: "",
      confirm: "",
    },
  });


  const onSubmit = async (values: FormValues) => {
    setError("");
    try {
      await submitAuth("register", {
        inviteToken,
        fullName: values.fullName,
        password: values.password,
      });
      window.location.replace("/");
    } catch (cause) {
      setError(authErrorMessage(cause));
    }
  };

  if (!inviteToken) {
    return (
      <AuthCard
        eyebrow="Invitation"
        title="Invite link required"
        description="This page is only reachable from an invitation email. Ask your workspace admin to resend your invite."
        footer={
          <Link
            href={AUTH_ROUTES.login}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Back to sign in
          </Link>
        }
      >
        <div className="rounded-2xl border border-border/70 bg-muted/60 p-4 text-sm leading-relaxed text-muted-foreground">
          No invite token was found in the URL.
        </div>
      </AuthCard>
    );
  }

  return (
    <AuthCard
      eyebrow="Invitation"
      title="Accept your invite"
      footer={
        <>
          Already have an account?{" "}
          <Link
            href={AUTH_ROUTES.login}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Sign in
          </Link>
        </>
      }
    >
      <form
        method="post"
        onSubmit={handleSubmit(onSubmit)}
        className="space-y-5"
        noValidate
      >
        {inviteEmail ? (
          <div className="flex items-center gap-3 rounded-2xl border border-border/70 bg-muted/50 px-4 py-3">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary/12 font-heading text-sm font-bold text-primary uppercase">
              {inviteEmail.slice(0, 1)}
            </span>
            <span className="min-w-0">
              <span className="block text-[0.6875rem] font-medium tracking-wide text-muted-foreground uppercase">
                Invited as
              </span>
              <span className="block truncate text-sm font-medium text-foreground">
                {inviteEmail}
              </span>
            </span>
          </div>
        ) : null}

        <Field id="fullName" label="Full name" error={errors.fullName?.message}>
          <Input
            id="fullName"
            autoComplete="name"
            placeholder="Jane Supervisor"
            className={authControlClass}
            aria-invalid={!!errors.fullName}
            {...register("fullName")}
          />
        </Field>

        <Field id="password" label="Create password" error={errors.password?.message}>
          <PasswordField
            id="password"
            autoComplete="new-password"
            placeholder="Choose a strong password"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
        </Field>

        <Field id="confirm" label="Confirm password" error={errors.confirm?.message}>
          <PasswordField
            id="confirm"
            autoComplete="new-password"
            placeholder="Re-enter password"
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
          Create account
        </Button>
      </form>
    </AuthCard>
  );
}

export default function RegisterPage() {
  return (
    <Suspense fallback={<AuthCardSkeleton title="Accept your invite" />}>
      <RegisterContent />
    </Suspense>
  );
}

function AuthCardSkeleton({ title }: { title: string }) {
  return (
    <AuthCard eyebrow="Invitation" title={title} description="Loading your invitation details.">
      <div className="space-y-4">
        <div className="h-11 animate-pulse rounded-xl bg-muted" />
        <div className="h-11 animate-pulse rounded-xl bg-muted" />
        <div className="h-11 animate-pulse rounded-xl bg-muted" />
      </div>
    </AuthCard>
  );
}
