import { Suspense } from "react";
import { cookies } from "next/headers";
import { RESET_COOKIE } from "@/lib/admin-api";
import { AuthCard } from "../_components/auth-card";
import { ResetPasswordForm } from "./_components/reset-password-form";

async function ResetPasswordContent() {
  return <ResetPasswordForm hasToken={(await cookies()).has(RESET_COOKIE)} />;
}

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <AuthCard
          eyebrow="Step 3 of 3"
          title="Set a new password"
          description="Choose a password you have not used before."
        >
          <div className="space-y-4">
            <div className="h-11 animate-pulse rounded-xl bg-muted" />
            <div className="h-11 animate-pulse rounded-xl bg-muted" />
          </div>
        </AuthCard>
      }
    >
      <ResetPasswordContent />
    </Suspense>
  );
}
