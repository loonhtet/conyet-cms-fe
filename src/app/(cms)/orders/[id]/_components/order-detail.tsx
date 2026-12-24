"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ErrorState } from "@/components/error-state";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ChevronLeftIcon } from "@/components/ui/chevron-left";
import { AtSignIcon } from "@/components/ui/at-sign";
import { FileTextIcon } from "@/components/ui/file-text";
import { KeyIcon } from "@/components/ui/key";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { errorMessage, formatDateTime } from "@/lib/format";
import { formatKyat } from "@/lib/money";
import {
  approveOrderSchema,
  rejectOrderSchema,
  type OrderRecord,
} from "@/lib/order-validation";
import { formatOrderNumber, orderApi } from "@/lib/orders";
import { vpnServerApi, type VpnServerRecord } from "@/lib/vpn-servers";
import { OrderStatusBadge } from "@/components/order-status-badge";

/** Delivery preset for a Telegram gift. Like REJECTION_PRESETS, the label is the text. */
const telegramDeliveryPreset = (username: string, stars: boolean) =>
  stars
    ? `Your Stars have been sent to @${username}`
    : `Telegram Premium is now active on @${username}`;

const REJECTION_PRESETS = [
  "Payment not received",
  "Transaction ID not found",
  "Amount does not match the selected plan",
  "Payment proof is unclear or invalid",
  "Duplicate order",
];

export function OrderDetail({ id }: { id: string }) {
  const router = useRouter();
  const [order, setOrder] = useState<OrderRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [deliveredContent, setDeliveredContent] = useState("");
  const [rejectionReason, setRejectionReason] = useState("");
  const [deliveryError, setDeliveryError] = useState<string | null>(null);
  const [rejectError, setRejectError] = useState<string | null>(null);
  const [action, setAction] = useState<"approve" | "reject" | null>(null);
  const [confirm, setConfirm] = useState<"approve" | "reject" | null>(null);
  const [servers, setServers] = useState<VpnServerRecord[]>([]);
  const [serverId, setServerId] = useState("");
  const [serversLoading, setServersLoading] = useState(true);

  const isOutline = order?.product.fulfillmentType === "OUTLINE_VPN";
  const isTelegramPremium =
    order?.product.fulfillmentType === "TELEGRAM_PREMIUM";
  const isTelegramStars = order?.product.fulfillmentType === "TELEGRAM_STARS";
  // Both Telegram products are gifted to a username and delivered by hand.
  const isTelegramGift = isTelegramPremium || isTelegramStars;
  const telegramMessage = order?.telegramUsername
    ? telegramDeliveryPreset(order.telegramUsername, isTelegramStars)
    : null;

  useEffect(() => {
    const controller = new AbortController();
    orderApi
      .get(id, controller.signal)
      .then((record) => {
        setOrder(record);
        setLoadError(null);
      })
      .catch((error) => {
        if (controller.signal.aborted) return;
        setLoadError(errorMessage(error));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [id]);

  const delivery = isOutline
    ? {
        title: "Outline access key",
        hint: "A unique key is generated and delivered to the buyer automatically on approval.",
      }
    : isTelegramGift
      ? {
          title: isTelegramStars ? "Telegram Stars gift" : "Telegram Premium gift",
          hint: "",
        }
      : {
          title: "Delivery content",
          hint: "What the buyer receives after approval — a key, credentials, or instructions.",
        };

  const pending = order?.status === "PENDING";
  const busy = action !== null;

  // Load the pool of servers the admin can issue an Outline key on. State is set
  // only in the async callbacks (serversLoading starts true), so the effect body
  // stays free of a synchronous setState.
  useEffect(() => {
    if (!pending || !isOutline) return;
    const controller = new AbortController();
    vpnServerApi
      .list(controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return;
        setServers(list.filter((server) => server.status === "ACTIVE"));
      })
      .catch(() => {
        // Active servers simply won't load; approval surfaces the error.
      })
      .finally(() => {
        if (!controller.signal.aborted) setServersLoading(false);
      });
    return () => controller.abort();
  }, [pending, isOutline]);

  // Validate before confirming, so the admin isn't asked to confirm an invalid action.
  function requestApprove() {
    if (isOutline) {
      if (!serverId) {
        setDeliveryError(
          servers.length === 0
            ? "No active VPN server available. Activate one first."
            : "Select a server to issue the key on.",
        );
        return;
      }
    } else {
      const parsed = approveOrderSchema.safeParse({ deliveredContent });
      if (!parsed.success) {
        setDeliveryError(parsed.error.issues[0]?.message ?? "Enter the delivery content.");
        return;
      }
    }
    setConfirm("approve");
  }

  function requestReject() {
    setRejectError(null);
    setConfirm("reject");
  }

  async function runConfirmed() {
    const which = confirm;
    if (!which) return;
    // The rejection reason is entered in the confirm dialog, so validate it here.
    if (which === "reject") {
      const parsed = rejectOrderSchema.safeParse({ rejectionReason });
      if (!parsed.success) {
        setRejectError(parsed.error.issues[0]?.message ?? "Enter a rejection reason.");
        return;
      }
    }
    setAction(which);
    try {
      const updated =
        which === "approve"
          ? await orderApi.approve(
              id,
              isOutline ? { serverId } : { deliveredContent: deliveredContent.trim() },
            )
          : await orderApi.reject(id, rejectionReason.trim() || undefined);
      setOrder(updated);
      setConfirm(null);
    } catch {
      // The backend message surfaces via the global error toast; keep the dialog open to retry.
    } finally {
      setAction(null);
    }
  }

  return (
    <div className="flex flex-1 flex-col">
      <header className="mb-8 w-full max-w-3xl">
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          Order review
        </h1>
        <p className="mt-2 text-muted-foreground">
          Confirm the payment, then approve to deliver the product or reject the
          order.
        </p>
      </header>

      <section className="w-full max-w-3xl space-y-5 pb-6">
        {loading ? (
          <Skeleton className="h-96 rounded-xl" />
        ) : loadError ? (
          <ErrorState message={loadError} />
        ) : order ? (
          <>
            <Card className="overflow-hidden rounded-xl border border-border bg-card shadow-sm ring-0">
              <CardContent className="p-6 md:p-10">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1.5">
                    <p className="font-heading text-2xl font-semibold tracking-tight">
                      Invoice
                    </p>
                    <p className="font-mono text-xs text-muted-foreground">
                      {formatOrderNumber(order.orderNumber)}
                    </p>
                  </div>
                  <div className="flex flex-col items-end gap-2">
                    <OrderStatusBadge status={order.status} />
                    <p className="text-xs text-muted-foreground">
                      {formatDateTime(order.createdAt)}
                    </p>
                  </div>
                </div>

                <div className="mt-8 grid gap-6 rounded-lg border border-border bg-muted/30 p-5 sm:grid-cols-2 sm:p-6">
                  <div className="space-y-1.5">
                    <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      Billed to
                    </p>
                    <p className="text-sm font-medium text-foreground">
                      {order.contactName}
                    </p>
                    <p className="text-sm text-muted-foreground">
                      {order.contactEmail}
                    </p>
                    {order.telegramUsername ? (
                      <a
                        href={`https://t.me/${order.telegramUsername}`}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-sm font-medium text-primary hover:underline"
                      >
                        <AtSignIcon size={14} />
                        {order.telegramUsername}
                      </a>
                    ) : null}
                  </div>
                  <div className="space-y-1.5 sm:text-right">
                    <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                      Payment
                    </p>
                    <p className="text-sm font-medium text-foreground">
                      {order.paymentMethodName}
                    </p>
                    {order.transactionId ? (
                      <p className="font-mono text-sm text-muted-foreground">
                        {order.transactionId}
                      </p>
                    ) : null}
                  </div>
                </div>

                <div className="mt-8">
                  <div className="flex items-center justify-between text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                    <span>Product</span>
                    <span>Amount</span>
                  </div>
                  <div className="mt-4 flex items-center gap-4 border-t border-border pt-4">
                    <span className="flex size-11 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                      {order.product.image ? (
                        <Image
                          src={order.product.image}
                          alt=""
                          width={44}
                          height={44}
                          unoptimized
                          className="size-11 object-cover"
                        />
                      ) : (
                        <span className="text-sm font-medium text-muted-foreground">
                          {order.product.name.charAt(0).toUpperCase()}
                        </span>
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-medium text-foreground">
                        {order.product.name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {order.planName}
                      </p>
                    </div>
                    <span className="text-sm font-medium text-foreground">
                      {formatKyat(order.amountCents)}
                    </span>
                  </div>
                </div>

                <div className="mt-8 flex items-center justify-between rounded-lg bg-primary/10 px-5 py-4">
                  <span className="text-sm font-semibold text-foreground">Total</span>
                  <span className="font-heading text-2xl font-bold text-primary">
                    {formatKyat(order.amountCents)}
                  </span>
                </div>
              </CardContent>
            </Card>

            {order.transactionPhoto ? (
              <Card className="rounded-xl border border-border bg-card py-6 shadow-sm ring-0">
                <CardContent className="space-y-3 px-6">
                  <Label>Payment screenshot</Label>
                  <a
                    href={order.transactionPhoto}
                    target="_blank"
                    rel="noreferrer"
                    className="block w-fit"
                  >
                    <Image
                      src={order.transactionPhoto}
                      alt="Payment transaction screenshot"
                      width={360}
                      height={360}
                      unoptimized
                      className="h-auto max-h-80 w-auto rounded-lg border border-border"
                    />
                  </a>
                </CardContent>
              </Card>
            ) : null}

            {pending ? (
              <Card className="mb-20 overflow-hidden rounded-xl border border-border bg-card py-0 shadow-sm ring-0">
                <CardContent className="px-0">
                  <div
                    className={`flex gap-3 border-b border-border px-6 py-4 ${
                      delivery.hint ? "items-start" : "items-center"
                    }`}
                  >
                    <span
                      className={`flex size-10 shrink-0 items-center justify-center rounded-lg ${
                        isOutline || isTelegramGift
                          ? "bg-brand/10 text-brand"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {isOutline ? (
                        <KeyIcon size={18} />
                      ) : isTelegramGift ? (
                        <AtSignIcon size={18} />
                      ) : (
                        <FileTextIcon size={18} />
                      )}
                    </span>
                    <div className="space-y-0.5">
                      <p className="font-heading text-sm font-semibold">
                        {delivery.title}
                      </p>
                      {delivery.hint ? (
                        <p className="text-xs text-muted-foreground">
                          {delivery.hint}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  {isOutline ? (
                    <div className="space-y-2 px-6 py-5">
                      <Label htmlFor="vpn-server">Issue on server</Label>
                      <Select
                        value={serverId}
                        onValueChange={(value) => {
                          setServerId(value ?? "");
                          if (deliveryError) setDeliveryError(null);
                        }}
                        disabled={busy || serversLoading || servers.length === 0}
                      >
                        <SelectTrigger
                          id="vpn-server"
                          className="h-11 w-full"
                          aria-invalid={Boolean(deliveryError)}
                        >
                          <SelectValue
                            placeholder={
                              serversLoading
                                ? "Loading servers…"
                                : servers.length === 0
                                  ? "No active servers available"
                                  : "Select a server"
                            }
                          />
                        </SelectTrigger>
                        <SelectContent>
                          {servers.map((server) => (
                            <SelectItem key={server.id} value={server.id}>
                              {server.name}
                              <span className="ml-2 text-xs text-muted-foreground">
                                {server.host}
                              </span>
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                      {deliveryError ? (
                        <p className="text-xs text-destructive">{deliveryError}</p>
                      ) : servers.length === 0 && !serversLoading ? (
                        <p className="text-xs text-muted-foreground">
                          Add or activate a server under VPN Management first.
                        </p>
                      ) : null}
                    </div>
                  ) : (
                    <div className="space-y-2 px-6 py-5">
                      {isTelegramGift && order.telegramUsername ? (
                        <div className="mb-5 space-y-2 rounded-lg border border-brand/30 bg-brand/5 p-4">
                          <p className="text-xs font-semibold tracking-wide text-muted-foreground uppercase">
                            Recipient
                          </p>
                          <a
                            href={`https://t.me/${order.telegramUsername}`}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-mono text-base font-semibold text-brand hover:underline"
                          >
                            <AtSignIcon size={16} />
                            {order.telegramUsername}
                          </a>
                        </div>
                      ) : null}
                      <Label htmlFor="delivered-content">Message to buyer</Label>
                      <Textarea
                        id="delivered-content"
                        rows={9}
                        className="min-h-48"
                        placeholder={
                          isTelegramGift
                            ? ""
                            : "Paste the access key, account credentials, or setup instructions the buyer should receive…"
                        }
                        value={deliveredContent}
                        disabled={busy}
                        aria-invalid={Boolean(deliveryError)}
                        onChange={(event) => {
                          setDeliveredContent(event.target.value);
                          if (deliveryError) setDeliveryError(null);
                        }}
                      />
                      {deliveryError ? (
                        <p className="text-xs text-destructive">{deliveryError}</p>
                      ) : null}
                      {isTelegramGift && telegramMessage ? (
                        <div className="flex flex-wrap gap-2 pt-1">
                          <Button
                            type="button"
                            size="xs"
                            variant="outline"
                            disabled={busy}
                            onClick={() => {
                              setDeliveredContent(telegramMessage);
                              if (deliveryError) setDeliveryError(null);
                            }}
                          >
                            {telegramMessage}
                          </Button>
                        </div>
                      ) : null}
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : order.status === "APPROVED" ? (
              <Card className="rounded-xl border border-border bg-card py-6 shadow-sm ring-0">
                <CardContent className="space-y-2 px-6">
                  <Label>Delivered content</Label>
                  <p className="rounded-lg border border-border bg-muted/40 p-3 text-sm whitespace-pre-wrap text-foreground">
                    {order.deliveredContent}
                  </p>
                  {order.expiresAt ? (
                    <p className="text-xs text-muted-foreground">
                      Expires {formatDateTime(order.expiresAt)}
                    </p>
                  ) : null}
                  {order.reviewedBy && order.reviewedAt ? (
                    <p className="pt-1 text-xs text-muted-foreground">
                      Approved by{" "}
                      <span className="font-medium text-foreground">
                        {order.reviewedBy.name}
                      </span>{" "}
                      on {formatDateTime(order.reviewedAt)}
                    </p>
                  ) : null}
                </CardContent>
              </Card>
            ) : (
              <Card className="rounded-xl border border-border bg-card py-6 shadow-sm ring-0">
                <CardContent className="space-y-2 px-6">
                  <Label>Rejection reason</Label>
                  <p className="text-sm text-foreground">
                    {order.rejectionReason || "No reason given."}
                  </p>
                </CardContent>
              </Card>
            )}
          </>
        ) : null}
      </section>

      <div className="sticky bottom-0 z-20 mt-auto -mx-5 -mb-8 flex items-center justify-between gap-3 border-t border-border bg-background/95 px-5 py-3 backdrop-blur-sm md:-mx-10 md:-mb-10 md:px-10">
        <Button
          type="button"
          variant="outline"
          size="lg"
          className="h-10 gap-2 px-4"
          disabled={busy}
          onClick={() => router.push("/orders")}
        >
          <ChevronLeftIcon size={16} />
          Go back
        </Button>
        {order && pending ? (
          <div className="flex gap-2">
            <Button
              type="button"
              variant="destructive"
              size="lg"
              className="h-10 w-28 px-4"
              loading={action === "reject"}
              disabled={busy}
              onClick={requestReject}
            >
              Reject
            </Button>
            <Button
              type="button"
              size="lg"
              className="h-10 w-28 bg-brand px-4 text-background hover:bg-brand/90"
              loading={action === "approve"}
              disabled={busy}
              onClick={requestApprove}
            >
              Approve
            </Button>
          </div>
        ) : null}
      </div>

      <ConfirmDialog
        open={confirm !== null}
        onOpenChange={(next) => {
          if (!next) {
            setConfirm(null);
            setRejectError(null);
          }
        }}
        title={confirm === "reject" ? "Reject this order?" : "Approve this order?"}
        description={
          confirm === "reject"
            ? undefined
            : isOutline
              ? "A unique Outline access key will be generated and delivered to the buyer. This can't be undone."
              : "The delivery content will be sent to the buyer and the product marked as delivered. This can't be undone."
        }
        confirmLabel={confirm === "reject" ? "Reject" : "Approve"}
        destructive={confirm === "reject"}
        loading={busy}
        onConfirm={runConfirmed}
        contentClassName="max-w-sm sm:max-w-md"
      >
        {confirm === "reject" ? (
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="rejection-reason">Rejection reason</Label>
              <Textarea
                id="rejection-reason"
                rows={4}
                value={rejectionReason}
                disabled={busy}
                aria-invalid={Boolean(rejectError)}
                onChange={(event) => {
                  setRejectionReason(event.target.value);
                  if (rejectError) setRejectError(null);
                }}
              />
              {rejectError ? (
                <p className="text-xs text-destructive">{rejectError}</p>
              ) : null}
            </div>
            <div className="flex flex-wrap gap-2">
              {REJECTION_PRESETS.map((preset) => (
                <Button
                  key={preset}
                  type="button"
                  size="xs"
                  variant="outline"
                  disabled={busy}
                  onClick={() => {
                    setRejectionReason(preset);
                    if (rejectError) setRejectError(null);
                  }}
                >
                  {preset}
                </Button>
              ))}
            </div>
          </div>
        ) : null}
      </ConfirmDialog>
    </div>
  );
}
