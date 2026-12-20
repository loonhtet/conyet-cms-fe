"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  inviteAdminSchema,
  type AdminInviteInput,
} from "@/lib/admin-validation";
import { adminApi } from "@/lib/admins";
import { toast } from "@/lib/toast";

export function InviteAdminDialog({
  open,
  onOpenChange,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<AdminInviteInput>({
    resolver: zodResolver(inviteAdminSchema),
    defaultValues: { email: "" },
  });

  function close() {
    reset({ email: "" });
    onOpenChange(false);
  }

  const onSubmit = handleSubmit(async (values) => {
    try {
      const { email } = await adminApi.invite(values);
      toast.add({
        type: "success",
        title: `Invitation sent to ${email}.`,
        timeout: 5000,
      });
      close();
    } catch {
      // The backend message (e.g. an existing account) surfaces via the global
      // error toast; keep the dialog open so the admin can adjust the email.
    }
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(next) => {
        if (isSubmitting) return;
        if (!next) reset({ email: "" });
        onOpenChange(next);
      }}
    >
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Invite admin</DialogTitle>
          <DialogDescription>
            Enter an email address. We&apos;ll send an invitation link so they
            can set up their account. The link expires in 7 days.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={onSubmit} noValidate className="space-y-2">
          <Label htmlFor="invite-email">Email</Label>
          <Input
            id="invite-email"
            type="email"
            className="h-11"
            placeholder="e.g. jane@conyet.com"
            disabled={isSubmitting}
            aria-invalid={Boolean(errors.email)}
            aria-describedby={errors.email ? "invite-email-error" : undefined}
            {...register("email")}
          />
          {errors.email?.message ? (
            <p id="invite-email-error" className="text-xs text-destructive">
              {errors.email.message}
            </p>
          ) : null}

          <DialogFooter className="mt-4">
            <Button
              type="button"
              variant="outline"
              disabled={isSubmitting}
              onClick={close}
            >
              Cancel
            </Button>
            <Button type="submit" loading={isSubmitting}>
              Send invite
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
