"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ErrorState } from "@/components/error-state";
import { ListPagination } from "@/components/list-pagination";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Empty } from "@/components/ui/empty";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { errorMessage, formatDateTime } from "@/lib/format";
import { formatKyat } from "@/lib/money";
import type { OrderRecord } from "@/lib/order-validation";
import { formatOrderNumber, orderApi } from "@/lib/orders";

const PAGE_SIZE = 10;

export function ApprovalLogManager() {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });

  useEffect(() => {
    const controller = new AbortController();
    orderApi
      .list(currentPage, PAGE_SIZE, { status: "APPROVED", signal: controller.signal })
      .then((list) => {
        if (controller.signal.aborted) return;
        if (list.pagination.total > 0 && currentPage > list.pagination.totalPages) {
          controller.abort();
          setCurrentPage(list.pagination.totalPages);
          return;
        }
        setOrders(list.items);
        setPagination(list.pagination);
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
  }, [currentPage]);

  const totalPages = Math.max(1, pagination.totalPages);
  const safePage = Math.min(currentPage, totalPages);

  function changePage(page: number) {
    if (page === currentPage || loading) return;
    setLoading(true);
    setCurrentPage(page);
  }

  return (
    <div className="flex flex-1 flex-col">
      <section className="w-full space-y-5 pb-6">
        <header className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-semibold">
            Approvals{" "}
            <span className="text-muted-foreground">
              {loading ? "" : `(${pagination.total})`}
            </span>
          </h2>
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
          <Empty />
        ) : (
          <ScrollArea className="rounded-xl border border-border bg-card shadow-sm [&_[data-slot=table-container]]:overflow-visible">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="px-6 py-3.5">Order</TableHead>
                  <TableHead className="px-6 py-3.5">Product</TableHead>
                  <TableHead className="px-6 py-3.5">Customer</TableHead>
                  <TableHead className="px-6 py-3.5">Approved by</TableHead>
                  <TableHead className="px-6 py-3.5 text-right">Amount</TableHead>
                  <TableHead className="px-6 py-3.5 text-right">Approved at</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {orders.map((order) => {
                  const openOrder = () =>
                    router.push(`/orders/${encodeURIComponent(order.id)}`);
                  return (
                    <TableRow
                      key={order.id}
                      tabIndex={0}
                      className="cursor-pointer"
                      onClick={openOrder}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          openOrder();
                        }
                      }}
                    >
                      <TableCell className="px-6 py-4 font-medium">
                        {formatOrderNumber(order.orderNumber)}
                      </TableCell>
                      <TableCell className="px-6 py-4 text-muted-foreground">
                        {order.product.name}
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        <div className="font-medium">{order.customer.name}</div>
                        <div className="text-xs text-muted-foreground">
                          {order.customer.email}
                        </div>
                      </TableCell>
                      <TableCell className="px-6 py-4">
                        {order.reviewedBy ? (
                          order.reviewedBy.name
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell className="px-6 py-4 text-right font-medium tabular-nums">
                        {formatKyat(order.amountCents)}
                      </TableCell>
                      <TableCell className="px-6 py-4 text-right text-muted-foreground">
                        {order.reviewedAt ? formatDateTime(order.reviewedAt) : "—"}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </ScrollArea>
        )}
      </section>

      {!loading && !loadError ? (
        <ListPagination page={safePage} totalPages={totalPages} onPageChange={changePage} />
      ) : null}
    </div>
  );
}
