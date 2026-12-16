"use client";

import { useState } from "react";
import Link from "next/link";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useForm } from "react-hook-form";
import { z } from "zod";
import { AUTH_ROUTES } from "@/navigation/auth-routes";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { AuthCard } from "../_components/auth-card";
import { Field, FormError, authControlClass } from "../_components/auth-field";
import { PasswordField } from "../_components/password-field";
import { authErrorMessage, submitAuth } from "@/lib/auth-client";

const schema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
  password: z.string().min(1, "Password is required"),
  remember: z.boolean().optional(),
});

type FormValues = z.infer<typeof schema>;

export default function LoginPage() {
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "", remember: true },
  });

  const onSubmit = async (values: FormValues) => {
    setError("");
    try {
      await submitAuth("login", values);
      window.location.replace("/");
    } catch (cause) {
      setError(authErrorMessage(cause));
    }
  };

  return (
    <AuthCard
      eyebrow="Admin workspace"
      title="Sign in to Conyet CMS"
      description="Welcome back. Use your admin account to pick up where you left off."
      footer={
        <>
          Having trouble?{" "}
          <Link
            href={AUTH_ROUTES.forgotPassword}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Reset your password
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
        <Field id="email" label="Email" error={errors.email?.message}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            placeholder="you@conyet.co"
            className={authControlClass}
            aria-invalid={!!errors.email}
            {...register("email")}
          />
        </Field>

        <Field
          id="password"
          label="Password"
          error={errors.password?.message}
          action={
            <Link
              href={AUTH_ROUTES.forgotPassword}
              className="text-xs font-medium text-primary underline-offset-4 hover:underline"
            >
              Forgot password?
            </Link>
          }
        >
          <PasswordField
            id="password"
            autoComplete="current-password"
            placeholder="Enter your password"
            aria-invalid={!!errors.password}
            {...register("password")}
          />
        </Field>

        <div className="flex items-center gap-2.5 pt-0.5">
          <Controller
            control={control}
            name="remember"
            render={({ field }) => (
              <Checkbox
                id="remember"
                checked={!!field.value}
                onCheckedChange={(checked) => field.onChange(checked === true)}
              />
            )}
          />
          <Label htmlFor="remember" className="text-sm text-muted-foreground">
            Keep me signed in
          </Label>
        </div>

        <FormError message={error} />

        <Button
          type="submit"
          className="h-11 w-full rounded-xl text-sm font-semibold"
          loading={isSubmitting}
        >
          Sign in
        </Button>
      </form>
    </AuthCard>
  );
}
