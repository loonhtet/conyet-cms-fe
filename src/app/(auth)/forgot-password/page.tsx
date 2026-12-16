"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { AUTH_ROUTES } from "@/navigation/auth-routes";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AtSignIcon } from "@/components/ui/at-sign";
import { AuthCard } from "../_components/auth-card";
import { Field, FormError, authControlClass } from "../_components/auth-field";
import { authErrorMessage, submitAuth } from "@/lib/auth-client";

const schema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
});

type FormValues = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const router = useRouter();
  const [error, setError] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const onSubmit = async (values: FormValues) => {
    setError("");
    try {
      await submitAuth("forgot-password", { email: values.email });
      router.push(`${AUTH_ROUTES.verifyOtp}?email=${encodeURIComponent(values.email)}`);
    } catch (cause) {
      setError(authErrorMessage(cause));
    }
  };

  return (
    <AuthCard
      eyebrow="Step 1 of 3"
      title="Forgot your password?"
      description="Enter the email tied to your admin account and we will send a 6-digit code to verify it is you."
      icon={<AtSignIcon size={22} />}
      footer={
        <>
          Remembered it?{" "}
          <Link
            href={AUTH_ROUTES.login}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Back to sign in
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
        <Field
          id="email"
          label="Email"
          error={errors.email?.message}
          hint="Use the address your invite was sent to."
        >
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

        <FormError message={error} />

        <Button
          type="submit"
          className="h-11 w-full rounded-xl text-sm font-semibold"
          loading={isSubmitting}
        >
          Send verification code
        </Button>
      </form>
    </AuthCard>
  );
}
