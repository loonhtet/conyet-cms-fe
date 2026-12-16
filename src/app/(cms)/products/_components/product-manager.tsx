"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import {
  Pagination,
  PaginationContent,
  PaginationEllipsis,
  PaginationItem,
  PaginationLink,
  PaginationNext,
  PaginationPrevious,
} from "@/components/ui/pagination";
import { PlusIcon } from "@/components/ui/plus";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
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
import { categoryApi, type CategoryRecord } from "@/lib/categories";
import { productApi, type ProductRecord } from "@/lib/products";
import { formatPrice } from "@/lib/product-validation";

const PAGE_SIZE = 10;
const ALL_CATEGORIES = "all";

function errorMessage(error: unknown) {
  return error instanceof Error && error.message
    ? error.message
    : FALLBACK_ERROR_MESSAGE;
}

function formatDate(value: string) {
  return new Date(value).toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function defaultPrice(product: ProductRecord): string {
  const plan =
    product.plans.find((candidate) => candidate.isDefault) ?? product.plans[0];
  return plan ? formatPrice(plan.priceCents) : "—";
}

function getPageNumbers(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, index) => index + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("ellipsis");
  for (let page = start; page <= end; page += 1) pages.push(page);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export function ProductManager() {
  const router = useRouter();
  const [products, setProducts] = useState<ProductRecord[]>([]);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [categoryId, setCategoryId] = useState<string>(ALL_CATEGORIES);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, totalPages: 0 });
  const [reloadToken, setReloadToken] = useState(0);

  // Categories only feed the filter; a failure here shouldn't block the list.
  useEffect(() => {
    const controller = new AbortController();
    categoryApi
      .list(controller.signal)
      .then((list) => setCategories(list))
      .catch(() => {});
    return () => controller.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    productApi
      .list(currentPage, PAGE_SIZE, {
        categoryId: categoryId === ALL_CATEGORIES ? undefined : categoryId,
        signal: controller.signal,
      })
      .then((list) => {
        if (controller.signal.aborted) return;
        if (list.pagination.total > 0 && currentPage > list.pagination.totalPages) {
          controller.abort();
          setCurrentPage(list.pagination.totalPages);
          return;
        }
        setProducts(list.items);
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
  }, [currentPage, categoryId, reloadToken]);

  const totalPages = Math.max(1, pagination.totalPages);
  const safePage = Math.min(currentPage, totalPages);

  function changePage(page: number) {
    if (page === currentPage || loading) return;
    setLoading(true);
    setCurrentPage(page);
  }

  function changeCategory(next: string | null) {
    const value = next ?? ALL_CATEGORIES;
    if (value === categoryId) return;
    setLoading(true);
    setCurrentPage(1);
    setCategoryId(value);
  }

  const pageNumbers = useMemo(
    () => getPageNumbers(safePage, totalPages),
    [safePage, totalPages],
  );

  return (
    <div className="flex flex-1 flex-col">
      <section className="w-full space-y-5 pb-6">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-semibold">
            Catalog{" "}
            <span className="text-muted-foreground">
              {loading ? "" : `(${pagination.total})`}
            </span>
          </h2>
          <div className="flex items-center gap-3">
            <Select
              value={categoryId}
              onValueChange={changeCategory}
              disabled={loading && products.length === 0}
            >
              <SelectTrigger className="!h-10 w-44">
                <SelectValue placeholder="All categories" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={ALL_CATEGORIES}>All categories</SelectItem>
                {categories.map((category) => (
                  <SelectItem key={category.id} value={category.id}>
                    {category.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <Button
              type="button"
              size="lg"
              className="h-10 gap-2 px-4"
              onClick={() => router.push("/products/new")}
            >
              <PlusIcon size={16} />
              Add
            </Button>
          </div>
        </header>

        {loading ? (
          <div className="flex flex-col gap-3">
            {[0, 1, 2].map((placeholder) => (
              <Skeleton key={placeholder} className="h-16 rounded-xl" />
            ))}
          </div>
        ) : loadError ? (
          <div className="rounded-2xl border border-dashed border-destructive/40 bg-card p-10 text-center">
            <p className="font-heading text-base font-medium">
              Could not load products
            </p>
            <p className="mt-1 text-sm text-muted-foreground">{loadError}</p>
            <Button
              type="button"
              variant="outline"
              className="mt-4"
              onClick={() => {
                setLoading(true);
                setLoadError(null);
                setReloadToken((token) => token + 1);
              }}
            >
              Try again
            </Button>
          </div>
        ) : products.length === 0 ? (
          <Empty />
        ) : (
          <div className="overflow-hidden rounded-xl border border-border bg-card shadow-sm">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="px-6 py-3.5">Product</TableHead>
                  <TableHead className="px-6 py-3.5">Category</TableHead>
                  <TableHead className="px-6 py-3.5">Price</TableHead>
                  <TableHead className="px-6 py-3.5 text-right">Updated At</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {products.map((product) => (
                  <TableRow
                    key={product.id}
                    tabIndex={0}
                    className="cursor-pointer"
                    onClick={() =>
                      router.push(`/products/${encodeURIComponent(product.id)}`)
                    }
                    onKeyDown={(event) => {
                      if (event.key === "Enter" || event.key === " ") {
                        event.preventDefault();
                        router.push(
                          `/products/${encodeURIComponent(product.id)}`,
                        );
                      }
                    }}
                  >
                    <TableCell className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <span className="flex size-10 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border bg-muted">
                          {product.image ? (
                            <Image
                              src={product.image}
                              alt=""
                              width={40}
                              height={40}
                              unoptimized
                              className="size-10 object-cover"
                            />
                          ) : (
                            <span className="text-sm font-medium text-muted-foreground">
                              {product.name.charAt(0).toUpperCase()}
                            </span>
                          )}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium">{product.name}</p>
                          <p className="truncate text-xs text-muted-foreground">
                            {product.description}
                          </p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell className="px-6 py-4 text-muted-foreground">
                      {product.category.name}
                    </TableCell>
                    <TableCell className="px-6 py-4 font-medium">
                      {defaultPrice(product)}
                    </TableCell>
                    <TableCell className="px-6 py-4 text-right text-muted-foreground">
                      {formatDate(product.updatedAt)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        )}
      </section>

      {!loading && !loadError && pagination.totalPages > 1 ? (
        <div className="sticky bottom-0 z-20 mt-auto -mx-5 -mb-8 border-t border-border bg-background/95 px-5 py-3 backdrop-blur-sm md:-mx-10 md:-mb-10 md:px-10">
          <div className="flex w-full items-center justify-end">
            <Pagination className="mx-0 w-auto justify-end">
              <PaginationContent>
                <PaginationItem>
                  <PaginationPrevious
                    href="#prev"
                    aria-disabled={safePage <= 1}
                    className={
                      safePage <= 1 ? "pointer-events-none opacity-50" : undefined
                    }
                    onClick={(event) => {
                      event.preventDefault();
                      if (safePage > 1) changePage(safePage - 1);
                    }}
                  />
                </PaginationItem>

                {pageNumbers.map((item, index) =>
                  item === "ellipsis" ? (
                    <PaginationItem key={`ellipsis-${index}`}>
                      <PaginationEllipsis />
                    </PaginationItem>
                  ) : (
                    <PaginationItem key={item}>
                      <PaginationLink
                        href={`#page-${item}`}
                        isActive={item === safePage}
                        onClick={(event) => {
                          event.preventDefault();
                          changePage(item);
                        }}
                      >
                        {item}
                      </PaginationLink>
                    </PaginationItem>
                  ),
                )}

                <PaginationItem>
                  <PaginationNext
                    href="#next"
                    aria-disabled={safePage >= totalPages}
                    className={
                      safePage >= totalPages
                        ? "pointer-events-none opacity-50"
                        : undefined
                    }
                    onClick={(event) => {
                      event.preventDefault();
                      if (safePage < totalPages) changePage(safePage + 1);
                    }}
                  />
                </PaginationItem>
              </PaginationContent>
            </Pagination>
          </div>
        </div>
      ) : null}
    </div>
  );
}
