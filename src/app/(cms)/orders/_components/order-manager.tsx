"use client";

import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { ErrorState } from "@/components/error-state";
import { Empty } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { XIcon } from "@/components/ui/x";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ListPagination } from "@/components/list-pagination";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { errorMessage, formatDateTime } from "@/lib/format";
import { formatKyat } from "@/lib/money";
import type { OrderRecord, OrderStatus } from "@/lib/order-validation";
import { formatOrderNumber, orderApi } from "@/lib/orders";
import { productApi } from "@/lib/products";
import { OrderStatusBadge } from "@/components/order-status-badge";

const PAGE_SIZE = 10;

const FILTERS: Array<{ label: string; value: OrderStatus | "ALL" }> = [
  { label: "All status", value: "ALL" },
  { label: "Pending", value: "PENDING" },
  { label: "Approved", value: "APPROVED" },
  { label: "Rejected", value: "REJECTED" },
];

// Maps value -> label so the Select trigger shows the label, not the raw value.
const STATUS_ITEMS = Object.fromEntries(FILTERS.map((f) => [f.value, f.label]));

export function OrderManager() {
  const router = useRouter();
  const [orders, setOrders] = useState<OrderRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [status, setStatus] = useState<OrderStatus | "ALL">("ALL");
  const [productId, setProductId] = useState<string>("ALL");
  const [searchInput, setSearchInput] = useState("");
  const [search, setSearch] = useState("");
  const [products, setProducts] = useState<Array<{ id: string; name: string }>>([]);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });

  // Populate the product filter once; the catalog is small.
  useEffect(() => {
    const controller = new AbortController();
    productApi
      .list(1, 100, { signal: controller.signal })
      .then((list) => setProducts(list.items.map(({ id, name }) => ({ id, name }))))
      .catch(() => {
        // A failed product list just leaves the filter empty; orders still load.
      });
    return () => controller.abort();
  }, []);

  // Debounce the search box so typing doesn't fire a request per keystroke.
  useEffect(() => {
    const timer = setTimeout(() => {
      setSearch(searchInput.trim());
      setCurrentPage(1);
    }, 350);
    return () => clearTimeout(timer);
  }, [searchInput]);

  useEffect(() => {
    const controller = new AbortController();
    orderApi
      .list(currentPage, PAGE_SIZE, {
        status: status === "ALL" ? undefined : status,
        productId: productId === "ALL" ? undefined : productId,
        search: search || undefined,
        signal: controller.signal,
      })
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
  }, [currentPage, status, productId, search]);

  const totalPages = Math.max(1, pagination.totalPages);
  const safePage = Math.min(currentPage, totalPages);

  function changePage(page: number) {
    if (page === currentPage || loading) return;
    setLoading(true);
    setCurrentPage(page);
  }

  function changeFilter(next: OrderStatus | "ALL") {
    if (next === status) return;
    setLoading(true);
    setStatus(next);
    setCurrentPage(1);
  }

  function changeProduct(next: string) {
    if (next === productId) return;
    setLoading(true);
    setProductId(next);
    setCurrentPage(1);
  }

  function openReview(order: OrderRecord) {
    router.push(`/orders/${encodeURIComponent(order.id)}`);
  }

  const productItems = useMemo(
    () => ({
      ALL: "All products",
      ...Object.fromEntries(products.map((product) => [product.id, product.name])),
    }),
    [products],
  );

  return (
    <div className="flex flex-1 flex-col">
      <section className="w-full space-y-5 pb-6">
        <header className="space-y-4">
          <h2 className="font-heading text-lg font-semibold">
            Orders{" "}
            <span className="text-muted-foreground">
              {loading ? "" : `(${pagination.total})`}
            </span>
          </h2>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="relative sm:max-w-xs sm:flex-1">
              <Input
                type="text"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="Search by order #, name, or email"
                className="h-10 pr-9"
                aria-label="Search orders"
              />
              {searchInput ? (
                <button
                  type="button"
                  onClick={() => setSearchInput("")}
                  aria-label="Clear search"
                  className="absolute inset-y-0 right-0 flex cursor-pointer items-center pr-3 text-muted-foreground hover:text-foreground"
                >
                  <XIcon size={16} />
                </button>
              ) : null}
            </div>
            <div className="flex gap-3 sm:ml-auto">
              <Select
                items={productItems}
                value={productId}
                onValueChange={(value) => changeProduct(value ?? "ALL")}
              >
                <SelectTrigger className="h-10 w-44">
                  <SelectValue placeholder="All products" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="ALL">All products</SelectItem>
                  {products.map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      {product.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Select
                items={STATUS_ITEMS}
                value={status}
                onValueChange={(value) => changeFilter(value as OrderStatus | "ALL")}
              >
                <SelectTrigger className="h-10 w-44">
                  <SelectValue placeholder="All status" />
                </SelectTrigger>
                <SelectContent>
                  {FILTERS.map((filter) => (
                    <SelectItem key={filter.value} value={filter.value}>
                      {filter.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>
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
                    onClick={() => openReview(order)}
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        openReview(order);
                      }
                    }}
                  >
                    <TableCell className="px-6 py-4 font-mono text-sm text-muted-foreground">
                      {formatOrderNumber(order.orderNumber)}
                    </TableCell>
                    <TableCell className="px-6 py-4">
                      <div className="font-medium">{order.contactName}</div>
                      <div className="text-xs text-muted-foreground">
                        {order.contactEmail}
                      </div>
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
                      {formatDateTime(order.createdAt)}
                    </TableCell>
                  </TableRow>
                ))}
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
