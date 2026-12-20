"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ErrorState } from "@/components/error-state";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { FALLBACK_ERROR_MESSAGE } from "@/lib/api";
import { formatKyat } from "@/lib/money";
import type { OrderRecord } from "@/lib/order-validation";
import { formatOrderNumber, orderApi } from "@/lib/orders";
import { OrderStatusBadge } from "../orders/_components/order-status-badge";

const LIMIT = 5;

function errorMessage(error: unknown) {
  return error instanceof Error && error.message ? error.message : FALLBACK_ERROR_MESSAGE;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

export function PendingOrders() {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    orderApi
      .list(1, LIMIT, { status: "PENDING", signal: controller.signal })
      .then((list) => {
        if (controller.signal.aborted) return;
        setOrders(list.items);
        setTotal(list.pagination.total);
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
  }, []);

  return (
    <section className="w-full space-y-4">
      <header className="flex items-center justify-between gap-3">
        <h2 className="font-heading text-lg font-semibold">
          Pending orders{" "}
          <span className="text-muted-foreground">{loading ? "" : `(${total})`}</span>
        </h2>
        <Link
          href="/orders"
          className="text-sm font-medium text-primary hover:underline"
        >
          View all
        </Link>
      </header>

      {loading ? (
        <div className="flex flex-col gap-3">
          {[0, 1, 2].map((placeholder) => (
            <Skeleton key={placeholder} className="h-14 rounded-xl" />
          ))}
        </div>
      ) : loadError ? (
        <ErrorState message={loadError} />
      ) : orders.length === 0 ? (
        <div className="rounded-xl border border-border bg-card p-8 text-center text-sm text-muted-foreground shadow-sm">
          No orders waiting for review.
        </div>
      ) : (
        <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
          <Table>
            <TableHeader>
              <TableRow className="hover:bg-transparent">
                <TableHead className="px-6 py-3.5">Order</TableHead>
                <TableHead className="px-6 py-3.5">Buyer</TableHead>
                <TableHead className="px-6 py-3.5">Product</TableHead>
                <TableHead className="px-6 py-3.5">Amount</TableHead>
                <TableHead className="px-6 py-3.5">Status</TableHead>
                <TableHead className="px-6 py-3.5 text-right">Placed</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {orders.map((order) => (
                <TableRow
                  key={order.id}
                  tabIndex={0}
                  className="cursor-pointer"
                  onClick={() => router.push(`/orders/${encodeURIComponent(order.id)}`)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      router.push(`/orders/${encodeURIComponent(order.id)}`);
                    }
                  }}
                >
                  <TableCell className="px-6 py-4 font-mono text-sm text-muted-foreground">
                    {formatOrderNumber(order.orderNumber)}
                  </TableCell>
                  <TableCell className="px-6 py-4">
                    <div className="font-medium">{order.contactName}</div>
                    <div className="text-xs text-muted-foreground">{order.contactEmail}</div>
                  </TableCell>
                  <TableCell className="px-6 py-4 text-muted-foreground">
                    {order.product.name}
                  </TableCell>
                  <TableCell className="px-6 py-4 font-medium">
                    {formatKyat(order.amountCents)}
                  </TableCell>
                  <TableCell className="px-6 py-4">
                    <OrderStatusBadge status={order.status} />
                  </TableCell>
                  <TableCell className="px-6 py-4 text-right text-muted-foreground">
                    {formatDate(order.createdAt)}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}
    </section>
  );
}
