import Link from "next/link";
import { AUTH_ROUTES } from "@/navigation/auth-routes";
import { Button } from "@/components/ui/button";
import { CheckIcon } from "@/components/ui/check";
import { AuthCard } from "../_components/auth-card";

export default function ResetSuccessPage() {
  return (
    <AuthCard
      eyebrow="All set"
      title="Password updated"
      description="Your password has been changed. Use it the next time you sign in to the CMS."
      icon={<CheckIcon size={22} />}
    >
      <div className="space-y-5">
        <div className="rounded-2xl border border-primary/20 bg-primary/8 p-4 text-sm leading-relaxed text-foreground">
          For safety, any other sessions signed in with the old password will
          need to sign in again.
        </div>

        <Button
          className="h-11 w-full rounded-xl text-sm font-semibold"
          nativeButton={false}
          render={<Link href={AUTH_ROUTES.login} />}
        >
          Back to sign in
        </Button>
      </div>
    </AuthCard>
  );
}
