"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ErrorState } from "@/components/error-state";
import { Button } from "@/components/ui/button";
import { DeleteIcon } from "@/components/ui/delete";
import { Empty } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PlusIcon } from "@/components/ui/plus";
import { Skeleton } from "@/components/ui/skeleton";
import { errorMessage } from "@/lib/format";
import { categoryApi, type CategoryRecord } from "@/lib/categories";
import { productApi } from "@/lib/products";
import {
  CATEGORY_NAME_LIMIT,
  categoryFormSchema,
  categoryNameSchema,
} from "@/lib/category-validation";
import { toast } from "@/lib/toast";

type Row = {
  key: string;
  id: string | null;
  name: string;
  saved: CategoryRecord | null;
};

const PRODUCTS_LISTED = 20;

let draftCount = 0;

type BlockedDelete = {
  category: CategoryRecord;
  products: { id: string; name: string }[];
  total: number;
};

function rowFromRecord(category: CategoryRecord): Row {
  return { key: category.id, id: category.id, name: category.name, saved: category };
}

export function CategoryManager() {
  const [rows, setRows] = useState<Row[]>([]);
  const [pendingDeletes, setPendingDeletes] = useState<CategoryRecord[]>([]);
  const [openIds, setOpenIds] = useState<string[]>([]);
  const [invalidKeys, setInvalidKeys] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [checkingKey, setCheckingKey] = useState<string | null>(null);
  const [blocked, setBlocked] = useState<BlockedDelete | null>(null);
  const router = useRouter();

  useEffect(() => {
    const controller = new AbortController();
    categoryApi
      .list(controller.signal)
      .then((list) => {
        setRows(list.map(rowFromRecord));
        setPendingDeletes([]);
        setInvalidKeys([]);
        setLoadError(null);
        setSaveError(null);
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

  const isDirty = useMemo(
    () =>
      pendingDeletes.length > 0 ||
      rows.some((row) => !row.saved || row.saved.name !== row.name.trim()),
    [rows, pendingDeletes],
  );

  const addCategory = () => {
    const key = `draft-${++draftCount}`;
    setRows((prev) => [...prev, { key, id: null, name: "", saved: null }]);
    setOpenIds((prev) => [...prev, key]);
  };

  const updateName = (key: string, value: string) => {
    setRows((prev) =>
      prev.map((row) => (row.key === key ? { ...row, name: value } : row)),
    );
    setInvalidKeys((prev) => prev.filter((item) => item !== key));
  };

  const remove = async (key: string) => {
    const row = rows.find((candidate) => candidate.key === key);
    if (row?.id && row.saved) {
      const saved = row.saved;
      // A category with products can't be deleted, so say which ones instead of
      // queueing a delete the backend will refuse on save.
      setCheckingKey(key);
      try {
        const used = await productApi.list(1, PRODUCTS_LISTED, {
          categoryId: saved.id,
        });
        if (used.items.length > 0) {
          setBlocked({
            category: saved,
            products: used.items.map((product) => ({
              id: product.id,
              name: product.name,
            })),
            total: used.pagination.total,
          });
          return;
        }
      } catch {
        // The failed request is already surfaced as a toast; leave the row alone
        // rather than queueing a delete we could not check.
        return;
      } finally {
        setCheckingKey(null);
      }
      setPendingDeletes((pending) =>
        pending.some((item) => item.id === saved.id) ? pending : [...pending, saved],
      );
    }
    setRows((prev) => prev.filter((candidate) => candidate.key !== key));
    setOpenIds((prev) => prev.filter((open) => open !== key));
    setInvalidKeys((prev) => prev.filter((item) => item !== key));
  };

  const saveAll = useCallback(async () => {
    const cleaned = rows.map((row) => ({
      ...row,
      name: row.name.trim(),
    }));
    setRows(cleaned);

    const invalid = cleaned.flatMap((row) => {
      const result = categoryFormSchema.safeParse({ name: row.name });
      return result.success
        ? []
        : [{ key: row.key, message: result.error.issues[0].message }];
    });

    if (invalid.length > 0) {
      const keys = invalid.map((row) => row.key);
      setInvalidKeys(keys);
      setOpenIds((prev) => [...new Set([...prev, ...keys])]);
      setSaveError(invalid[0].message);
      return;
    }

    setInvalidKeys([]);
    setSaveError(null);
    setSaving(true);

    const nextRows = [...cleaned];
    const stillPending: CategoryRecord[] = [];
    const renamedKeys = new Map<string, string>();
    const failures: string[] = [];

    for (const category of pendingDeletes) {
      try {
        await categoryApi.remove(category.id);
      } catch (error) {
        const message = errorMessage(error);
        // A row somebody else already deleted is simply gone; stop retrying it.
        if (/not found/i.test(message)) continue;
        failures.push(message);
        stillPending.push(category);
      }
    }

    for (let index = 0; index < nextRows.length; index += 1) {
      const row = nextRows[index];

      if (!row.saved) {
        try {
          const created = await categoryApi.create({ name: row.name });
          renamedKeys.set(row.key, created.id);
          nextRows[index] = rowFromRecord(created);
        } catch (error) {
          failures.push(errorMessage(error));
        }
        continue;
      }

      if (row.saved.name === row.name) continue;

      try {
        const updated = await categoryApi.update(row.id!, { name: row.name });
        nextRows[index] = rowFromRecord(updated);
      } catch (error) {
        failures.push(errorMessage(error));
      }
    }

    setPendingDeletes(stillPending);
    if (renamedKeys.size > 0) {
      setOpenIds((prev) => prev.map((open) => renamedKeys.get(open) ?? open));
    }

    if (failures.length > 0) {
      // Rows that did save are reconciled above, so saving again retries only
      // what failed instead of creating a second copy of a new category.
      setRows(nextRows);
      setSaving(false);
      // The backend message for each failure is shown as a toast; the banner is
      // a short, persistent nudge that the edits are preserved.
      setSaveError("Some changes couldn't be saved. Your edits are still here — try again.");
      return;
    }

    try {
      const list = await categoryApi.list();
      setRows(list.map(rowFromRecord));
      toast.add({ type: "success", title: "Category changes saved.", timeout: 4000 });
    } catch {
      setRows(nextRows);
      setSaveError("Your changes were saved, but the list could not be reloaded.");
    } finally {
      setSaving(false);
    }
  }, [rows, pendingDeletes]);

  return (
    <div className="flex flex-1 flex-col">
      <section className="w-full max-w-4xl space-y-5 pb-6">
        <header className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-semibold">
            Categories{" "}
            <span className="text-muted-foreground">
              {loading ? "" : `(${rows.length})`}
            </span>
          </h2>
          <Button
            type="button"
            size="lg"
            className="h-10 gap-2 px-4"
            onClick={addCategory}
            disabled={loading || Boolean(loadError) || saving}
          >
            <PlusIcon size={16} />
            Add
          </Button>
        </header>

        {saveError ? (
          <div
            role="alert"
            className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {saveError}
          </div>
        ) : null}

        {pendingDeletes.length > 0 && !saveError ? (
          <div className="rounded-xl border border-border bg-muted/40 p-3 text-xs text-muted-foreground">
            {pendingDeletes.length === 1
              ? "1 category will be deleted when you save."
              : `${pendingDeletes.length} categories will be deleted when you save.`}
          </div>
        ) : null}

        {loading ? (
          <div className="flex flex-col gap-3">
            {[0, 1, 2].map((placeholder) => (
              <Skeleton key={placeholder} className="h-16 rounded-xl" />
            ))}
          </div>
        ) : loadError ? (
          <ErrorState message={loadError} />
        ) : rows.length === 0 ? (
          <Empty />
        ) : (
          <Accordion
            className="flex flex-col gap-3"
            multiple
            value={openIds}
            onValueChange={(next) => setOpenIds(next as string[])}
          >
            {rows.map((row, index) => {
              const isInvalid = invalidKeys.includes(row.key);
              const nameResult = categoryNameSchema.safeParse(row.name);
              const nameError =
                !nameResult.success && (isInvalid || row.name.length > 0);

              return (
                <AccordionItem
                  key={row.key}
                  value={row.key}
                  className="relative rounded-xl border border-border bg-card shadow-sm not-last:border-b data-[invalid=true]:border-destructive/50"
                  data-invalid={isInvalid}
                >
                  <div className="relative">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => void remove(row.key)}
                      loading={checkingKey === row.key}
                      disabled={saving || checkingKey !== null}
                      aria-label={`Delete "${row.name.trim() || `Category ${index + 1}`}"`}
                      className="absolute right-14 top-1/2 -translate-y-1/2 z-10 size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <DeleteIcon size={16} />
                    </Button>
                    <AccordionTrigger className="items-center gap-4 px-8 py-6 pr-24 text-sm font-medium hover:no-underline [&_[data-slot=accordion-trigger-icon]]:absolute [&_[data-slot=accordion-trigger-icon]]:top-1/2 [&_[data-slot=accordion-trigger-icon]]:right-8 [&_[data-slot=accordion-trigger-icon]]:-translate-y-1/2">
                      <span className="flex-1 truncate text-left text-foreground">
                        {row.name.trim() === "" ? (
                          <span className="text-muted-foreground">
                            Category {index + 1}
                          </span>
                        ) : (
                          row.name
                        )}
                      </span>
                    </AccordionTrigger>
                  </div>
                  <AccordionContent className="px-8 pb-8">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-3">
                        <Label htmlFor={`cat-name-${row.key}`}>Name</Label>
                        <span
                          id={`cat-name-count-${row.key}`}
                          className={`text-xs ${nameError ? "text-destructive" : "text-muted-foreground"}`}
                        >
                          {row.name.length} / {CATEGORY_NAME_LIMIT}
                        </span>
                      </div>
                      <Input
                        id={`cat-name-${row.key}`}
                        className="h-11"
                        value={row.name}
                        maxLength={CATEGORY_NAME_LIMIT}
                        disabled={saving}
                        aria-invalid={nameError}
                        aria-describedby={`cat-name-count-${row.key}`}
                        onChange={(event) =>
                          updateName(row.key, event.target.value)
                        }
                        placeholder="e.g. Templates"
                      />
                    </div>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        )}
      </section>

      <ConfirmDialog
        open={blocked !== null}
        onOpenChange={(next) => {
          if (!next) setBlocked(null);
        }}
        title={
          <>
            <span className="font-bold">{blocked?.category.name ?? ""}</span> is
            still in use
          </>
        }
        description={
          blocked
            ? `${blocked.total === 1 ? "1 product uses" : `${blocked.total} products use`} this category. Move ${blocked.total === 1 ? "it" : "them"} to another category first, then delete it.`
            : undefined
        }
        confirmLabel="Go to products"
        cancelLabel="Close"
        onConfirm={() => {
          setBlocked(null);
          router.push("/products");
        }}
      >
        {blocked ? (
          <ul className="max-h-56 space-y-1 overflow-y-auto rounded-lg border border-border bg-muted/30 p-3">
            {blocked.products.map((product) => (
              <li key={product.id} className="truncate text-sm text-foreground">
                {product.name}
              </li>
            ))}
            {blocked.total > blocked.products.length ? (
              <li className="pt-1 text-xs text-muted-foreground">
                and {blocked.total - blocked.products.length} more
              </li>
            ) : null}
          </ul>
        ) : null}
      </ConfirmDialog>

      <div className="sticky bottom-0 z-20 mt-auto -mx-5 -mb-8 border-t border-border bg-background/95 px-5 py-3 backdrop-blur-sm md:-mx-10 md:-mb-10 md:px-10">
        <div className="flex w-full items-center justify-end">
          <Button
            type="button"
            size="lg"
            className="h-10 px-5"
            onClick={saveAll}
            loading={saving}
            disabled={!isDirty || saving || loading || Boolean(loadError)}
          >
            Save Changes
          </Button>
        </div>
      </div>
    </div>
  );
}
