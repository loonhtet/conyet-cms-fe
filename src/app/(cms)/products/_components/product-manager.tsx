"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/button";
import { ErrorState } from "@/components/error-state";
import { ListPagination } from "@/components/list-pagination";
import { Empty } from "@/components/ui/empty";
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
import { ScrollArea } from "@/components/ui/scroll-area";
import { errorMessage, formatDate } from "@/lib/format";
import { categoryApi, type CategoryRecord } from "@/lib/categories";
import { productApi, type ProductRecord } from "@/lib/products";
import { formatPrice } from "@/lib/product-validation";

const PAGE_SIZE = 10;
const ALL_CATEGORIES = "all";

function defaultPrice(product: ProductRecord): string {
  const plan =
    product.plans.find((candidate) => candidate.isDefault) ?? product.plans[0];
  return plan ? formatPrice(plan.priceCents) : "—";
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
  }, [currentPage, categoryId]);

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
              <SelectTrigger className="h-10 w-44">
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
          <ErrorState message={loadError} />
        ) : products.length === 0 ? (
          <Empty />
        ) : (
          <ScrollArea className="rounded-xl border border-border bg-card shadow-sm [&_[data-slot=table-container]]:overflow-visible">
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
          </ScrollArea>
        )}
      </section>

      {!loading && !loadError ? (
        <ListPagination page={safePage} totalPages={totalPages} onPageChange={changePage} />
      ) : null}
    </div>
  );
}
