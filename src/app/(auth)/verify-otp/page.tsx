"use client";

import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { z } from "zod";
import { AUTH_ROUTES } from "@/navigation/auth-routes";
import { Button } from "@/components/ui/button";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Label } from "@/components/ui/label";
import { AuthCard } from "../_components/auth-card";
import { FormError } from "../_components/auth-field";
import { authErrorMessage, submitAuth } from "@/lib/auth-client";

const CODE_LENGTH = 6;
const RESEND_SECONDS = 30;
const resendSchema = z.object({
  email: z.string().min(1, "Email is required").email("Enter a valid email"),
});
const verifySchema = resendSchema.extend({
  otp: z.string().regex(/^\d{6}$/, "Enter the 6-digit code"),
});

function VerifyOtpContent() {
  const searchParams = useSearchParams();
  const email = searchParams.get("email") ?? "";

  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState<"verify" | "resend" | null>(null);
  const [cooldown, setCooldown] = useState(RESEND_SECONDS);

  useEffect(() => {
    if (cooldown <= 0) return;
    const id = window.setTimeout(() => setCooldown((s) => s - 1), 1000);
    return () => window.clearTimeout(id);
  }, [cooldown]);

  const submit = async (value: string) => {
    if (pending) return;
    const result = verifySchema.safeParse({ email, otp: value });
    if (!result.success) {
      setError(result.error.issues[0].message);
      return;
    }
    setError(null);
    setPending("verify");
    try {
      await submitAuth("verify-otp", result.data);
      window.location.replace(AUTH_ROUTES.resetPassword);
    } catch (cause) {
      setError(authErrorMessage(cause));
    } finally {
      setPending(null);
    }
  };

  const handleResend = async () => {
    if (pending || cooldown > 0) return;
    const result = resendSchema.safeParse({ email });
    if (!result.success) {
      setError(result.error.issues[0].message);
      return;
    }
    setPending("resend");
    setError(null);
    try {
      await submitAuth("forgot-password", result.data);
      setCode("");
      setCooldown(RESEND_SECONDS);
    } catch (cause) {
      setError(authErrorMessage(cause));
    } finally {
      setPending(null);
    }
  };

  const masked = email
    ? email.replace(/^(.)(.*)(.@.*)$/, (_, a, b, c) => a + "*".repeat(b.length) + c)
    : null;

  return (
    <AuthCard
      eyebrow="Step 2 of 3"
      title="Verify your email"
      description="Enter the 6-digit code we sent you. It expires in 10 minutes."
      footer={
        <>
          Wrong email?{" "}
          <Link
            href={AUTH_ROUTES.forgotPassword}
            className="font-medium text-primary underline-offset-4 hover:underline"
          >
            Start over
          </Link>
        </>
      }
    >
      <form
        method="post"
        onSubmit={(e) => {
          e.preventDefault();
          submit(code);
        }}
        className="space-y-6"
        noValidate
      >
        {masked ? (
          <p className="rounded-2xl border border-border/70 bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
            Code sent to{" "}
            <span className="font-medium text-foreground">{masked}</span>
          </p>
        ) : null}

        <div className="space-y-3">
          <Label htmlFor="otp" className="text-[0.8125rem] font-medium text-foreground/90">
            Verification code
          </Label>
          <InputOTP
            id="otp"
            disabled={!!pending}
            autoFocus
            maxLength={CODE_LENGTH}
            pattern={REGEXP_ONLY_DIGITS}
            inputMode="numeric"
            value={code}
            onChange={(next) => {
              setCode(next);
              if (error) setError(null);
            }}
            onComplete={(value) => submit(value)}
            aria-invalid={!!error}
            containerClassName="w-full justify-between gap-2"
          >
            <InputOTPGroup className="flex w-full items-center gap-2 sm:gap-2.5">
              {Array.from({ length: CODE_LENGTH }).map((_, index) => (
                <InputOTPSlot
                  key={index}
                  index={index}
                  className="h-14 w-full rounded-2xl border border-input bg-transparent font-heading text-xl font-semibold tabular-nums shadow-xs first:rounded-l-2xl first:border-l last:rounded-r-2xl"
                />
              ))}
            </InputOTPGroup>
          </InputOTP>
          {error ? (
            <FormError message={error} />
          ) : (
            <p className="text-xs text-muted-foreground">
              Paste the code and it will submit on its own.
            </p>
          )}
        </div>

        <Button
          loading={pending === "verify"}
          disabled={!!pending}
          type="submit"
          className="h-11 w-full rounded-xl text-sm font-semibold"
        >
          Verify code
        </Button>

        <p className="text-center text-sm text-muted-foreground">
          Did not get it?{" "}
          <Button
            type="button"
            variant="link"
            size="sm"
            loading={pending === "resend"}
            onClick={handleResend}
            disabled={!!pending || cooldown > 0}
            className="h-auto px-0 text-sm"
          >
            {cooldown > 0
              ? `Resend in ${cooldown}s`
              : pending === "resend"
                ? "Sending…"
                : "Resend code"}
          </Button>
        </p>
      </form>
    </AuthCard>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense
      fallback={
        <AuthCard
          eyebrow="Step 2 of 3"
          title="Verify your email"
          description="Enter the 6-digit code we sent you. It expires in 10 minutes."
        >
          <div className="h-14 animate-pulse rounded-2xl bg-muted" />
        </AuthCard>
      }
    >
      <VerifyOtpContent />
    </Suspense>
  );
}
