"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { ErrorState } from "@/components/error-state";
import { Button } from "@/components/ui/button";
import { Empty } from "@/components/ui/empty";
import { DeleteIcon } from "@/components/ui/delete";
import { GripVerticalIcon } from "@/components/ui/grip-vertical";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PlusIcon } from "@/components/ui/plus";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { FALLBACK_ERROR_MESSAGE } from "@/lib/api";
import { policyApi, type PolicyRecord, type PolicyWrite } from "@/lib/policies";
import {
  POLICY_TITLE_CHARACTER_LIMIT,
  POLICY_CONTENT_CHARACTER_LIMIT,
  policyTitleSchema,
  policyContentSchema,
  policyFormSchema,
} from "@/lib/policy-validation";
import { toast } from "@/lib/toast";

/** What the admin service holds for a row, so saving can send only real changes. */
type SavedPolicy = {
  title: string;
  content: string;
  sortOrder: number;
  index: number;
};

type Row = {
  /** Stable React and accordion key; the policy ID once the row exists remotely. */
  key: string;
  id: string | null;
  title: string;
  content: string;
  /** Null until the row has been created through the API. */
  saved: SavedPolicy | null;
};

let draftCount = 0;

function rowFromRecord(policy: PolicyRecord, index: number): Row {
  return {
    key: policy.id,
    id: policy.id,
    title: policy.title,
    content: policy.content,
    saved: {
      title: policy.title,
      content: policy.content,
      sortOrder: policy.sortOrder,
      index,
    },
  };
}

function errorMessage(error: unknown) {
  return error instanceof Error && error.message ? error.message : FALLBACK_ERROR_MESSAGE;
}

export function PolicyManager() {
  const [rows, setRows] = useState<Row[]>([]);
  /** Rows removed locally whose DELETE has not succeeded yet. */
  const [pendingDeletes, setPendingDeletes] = useState<PolicyRecord[]>([]);
  const [openIds, setOpenIds] = useState<string[]>([]);
  const [blankKeys, setBlankKeys] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [draggedKey, setDraggedKey] = useState<string | null>(null);
  const [dragOverKey, setDragOverKey] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    policyApi
      .list(controller.signal)
      .then((list) => {
        setRows(list.map(rowFromRecord));
        setPendingDeletes([]);
        setBlankKeys([]);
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
      rows.some(
        (row, index) =>
          !row.saved ||
          row.saved.title !== row.title.trim() ||
          row.saved.content !== row.content.trim() ||
          row.saved.index !== index,
      ),
    [rows, pendingDeletes],
  );

  const addPolicy = () => {
    const key = `draft-${++draftCount}`;
    setRows((prev) => [...prev, { key, id: null, title: "", content: "", saved: null }]);
    setOpenIds((prev) => [...prev, key]);
  };

  const updateField = (key: string, field: "title" | "content", value: string) => {
    setRows((prev) =>
      prev.map((row) => (row.key === key ? { ...row, [field]: value } : row)),
    );
    setBlankKeys((prev) => prev.filter((blank) => blank !== key));
  };

  const reorder = (fromKey: string | null, toKey: string) => {
    if (!fromKey || fromKey === toKey) return;
    setRows((prev) => {
      const fromIndex = prev.findIndex((row) => row.key === fromKey);
      const toIndex = prev.findIndex((row) => row.key === toKey);
      if (fromIndex === -1 || toIndex === -1) return prev;
      const next = [...prev];
      const [moved] = next.splice(fromIndex, 1);
      next.splice(toIndex, 0, moved);
      return next;
    });
  };

  const remove = (key: string) => {
    const row = rows.find((candidate) => candidate.key === key);
    if (row?.id && row.saved) {
      const record: PolicyRecord = {
        id: row.id,
        title: row.saved.title,
        content: row.saved.content,
        sortOrder: row.saved.sortOrder,
      };
      setPendingDeletes((pending) =>
        pending.some((policy) => policy.id === record.id) ? pending : [...pending, record],
      );
    }
    setRows((prev) => prev.filter((candidate) => candidate.key !== key));
    setOpenIds((prev) => prev.filter((open) => open !== key));
    setBlankKeys((prev) => prev.filter((blank) => blank !== key));
  };

  const saveAll = useCallback(async () => {
    const cleaned = rows.map((row) => ({
      ...row,
      title: row.title.trim(),
      content: row.content.trim(),
    }));
    setRows(cleaned);

    const invalid = cleaned.flatMap((row) => {
      const result = policyFormSchema.safeParse(row);
      return result.success ? [] : [{ key: row.key, message: result.error.issues[0].message }];
    });
    if (invalid.length > 0) {
      const keys = invalid.map((row) => row.key);
      setBlankKeys(keys);
      setOpenIds((prev) => [...new Set([...prev, ...keys])]);
      setSaveError(invalid[0].message);
      return;
    }

    setBlankKeys([]);
    setSaveError(null);
    setSaving(true);

    const nextRows = [...cleaned];
    const stillPending: PolicyRecord[] = [];
    const renamedKeys = new Map<string, string>();
    const failures: string[] = [];

    for (const policy of pendingDeletes) {
      try {
        await policyApi.remove(policy.id);
      } catch (error) {
        const message = errorMessage(error);
        // A row somebody else already deleted is simply gone; stop retrying it.
        if (/not found/i.test(message)) continue;
        failures.push(message);
        stillPending.push(policy);
      }
    }

    // Only renumber when the list itself changed, so untouched rows keep the
    // sort order the admin service already holds.
    const renumber =
      pendingDeletes.length > 0 ||
      cleaned.some((row, index) => !row.saved || row.saved.index !== index);

    for (let index = 0; index < nextRows.length; index += 1) {
      const row = nextRows[index];

      if (!row.saved) {
        try {
          const created = await policyApi.create({
            title: row.title,
            content: row.content,
            sortOrder: index,
          });
          renamedKeys.set(row.key, created.id);
          nextRows[index] = rowFromRecord(created, index);
        } catch (error) {
          failures.push(errorMessage(error));
        }
        continue;
      }

      const patch: PolicyWrite = {};
      if (row.saved.title !== row.title) patch.title = row.title;
      if (row.saved.content !== row.content) patch.content = row.content;
      if (renumber && row.saved.sortOrder !== index) patch.sortOrder = index;

      if (Object.keys(patch).length === 0) {
        nextRows[index] = { ...row, saved: { ...row.saved, index } };
        continue;
      }

      try {
        const updated = await policyApi.update(row.id!, patch);
        nextRows[index] = rowFromRecord(updated, index);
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
      // what failed instead of creating a second copy of a new policy.
      setRows(nextRows);
      setSaving(false);
      setSaveError(
        `${failures[0]} ${
          failures.length > 1 ? `${failures.length - 1} more change(s) also failed. ` : ""
        }Your edits are still here — try saving again.`,
      );
      return;
    }

    try {
      const list = await policyApi.list();
      setRows(list.map(rowFromRecord));
      toast.add({ type: "success", title: "Policy changes saved.", timeout: 4000 });
    } catch (error) {
      setRows(nextRows);
      setSaveError(`Your changes were saved, but the list could not be reloaded. ${errorMessage(error)}`);
    } finally {
      setSaving(false);
    }
  }, [rows, pendingDeletes]);

  return (
    <div className="flex flex-1 flex-col">
      <section className="w-full max-w-4xl space-y-5 pb-6">
        <header className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-semibold">
            Policy Sections{" "}
            <span className="text-muted-foreground">
              {loading ? "" : `(${rows.length})`}
            </span>
          </h2>
          <Button
            type="button"
            size="lg"
            className="h-10 gap-2 px-4"
            onClick={addPolicy}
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
              ? "1 policy section will be deleted when you save."
              : `${pendingDeletes.length} policy sections will be deleted when you save.`}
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
              const isBlank = blankKeys.includes(row.key);
              const titleResult = policyTitleSchema.safeParse(row.title);
              const contentResult = policyContentSchema.safeParse(row.content);
              const titleError = !titleResult.success && (isBlank || row.title.length > 0);
              const contentError =
                !contentResult.success && (isBlank || row.content.length > 0);
              const number = String(index + 1).padStart(2, "0");
              return (
                <AccordionItem
                  key={row.key}
                  value={row.key}
                  draggable={!saving}
                  onDragStart={(event) => {
                    if (
                      saving ||
                      (event.target as HTMLElement | null)?.closest("input, textarea")
                    ) {
                      event.preventDefault();
                      return;
                    }
                    event.dataTransfer.effectAllowed = "move";
                    event.dataTransfer.setData("text/plain", row.key);
                    setDraggedKey(row.key);
                  }}
                  onDragOver={(event) => {
                    if (saving || !draggedKey) return;
                    event.preventDefault();
                    event.dataTransfer.dropEffect = "move";
                    if (dragOverKey !== row.key) setDragOverKey(row.key);
                  }}
                  onDrop={(event) => {
                    if (saving) return;
                    event.preventDefault();
                    const fromKey =
                      draggedKey ?? event.dataTransfer.getData("text/plain");
                    reorder(fromKey || null, row.key);
                    setDraggedKey(null);
                    setDragOverKey(null);
                  }}
                  onDragEnd={() => {
                    setDraggedKey(null);
                    setDragOverKey(null);
                  }}
                  className="relative rounded-xl border border-border bg-card shadow-sm transition-opacity not-last:border-b data-[blank=true]:border-destructive/50 data-[drag-over=true]:border-primary data-[drag-over=true]:ring-2 data-[drag-over=true]:ring-primary/30 data-[dragging=true]:opacity-50"
                  data-blank={isBlank}
                  data-dragging={draggedKey === row.key}
                  data-drag-over={dragOverKey === row.key && draggedKey !== row.key}
                >
                  <div className="relative">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => remove(row.key)}
                      disabled={saving}
                      aria-label={`Delete "${row.title.trim() || `Section ${index + 1}`}"`}
                      className="absolute right-11 inset-y-0 my-auto z-10 size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <DeleteIcon size={16} />
                    </Button>
                    <AccordionTrigger className="items-center gap-4 px-5 py-5 pr-20 text-sm font-medium hover:no-underline [&_[data-slot=accordion-trigger-icon]]:absolute [&_[data-slot=accordion-trigger-icon]]:top-1/2 [&_[data-slot=accordion-trigger-icon]]:right-5 [&_[data-slot=accordion-trigger-icon]]:-translate-y-1/2">
                      <span
                        aria-hidden="true"
                        className="flex size-7 cursor-grab items-center justify-center rounded-md text-muted-foreground/70 active:cursor-grabbing"
                        title="Drag to reorder"
                      >
                        <GripVerticalIcon size={18} />
                      </span>
                      <span
                        aria-hidden="true"
                        className="text-sm font-semibold text-primary tabular-nums"
                      >
                        {number}
                      </span>
                      <span className="flex-1 truncate text-left text-foreground">
                        {row.title.trim() === "" ? (
                          <span className="text-muted-foreground">Section {index + 1}</span>
                        ) : (
                          row.title
                        )}
                      </span>
                    </AccordionTrigger>
                  </div>
                  <AccordionContent className="px-5 pb-6">
                    <div className="space-y-5 pl-11 pr-2">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <Label htmlFor={`t-${row.key}`}>Title</Label>
                          <span id={`t-count-${row.key}`} className={`text-xs ${titleError ? "text-destructive" : "text-muted-foreground"}`}>
                            {row.title.length} / {POLICY_TITLE_CHARACTER_LIMIT}
                          </span>
                        </div>
                        <Input
                          id={`t-${row.key}`}
                          className="h-11"
                          value={row.title}
                          maxLength={POLICY_TITLE_CHARACTER_LIMIT}
                          disabled={saving}
                          aria-invalid={titleError}
                          aria-describedby={`t-count-${row.key}`}
                          onChange={(event) =>
                            updateField(row.key, "title", event.target.value)
                          }
                          placeholder="e.g. Terms & Conditions"
                        />
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <Label htmlFor={`d-${row.key}`}>Content</Label>
                          <span id={`d-count-${row.key}`} className={`text-xs ${contentError ? "text-destructive" : "text-muted-foreground"}`}>
                            {row.content.length} / {POLICY_CONTENT_CHARACTER_LIMIT}
                          </span>
                        </div>
                        <Textarea
                          id={`d-${row.key}`}
                          rows={6}
                          className="min-h-40 leading-relaxed"
                          value={row.content}
                          maxLength={POLICY_CONTENT_CHARACTER_LIMIT}
                          disabled={saving}
                          aria-invalid={contentError}
                          aria-describedby={`d-count-${row.key}`}
                          onChange={(event) =>
                            updateField(row.key, "content", event.target.value)
                          }
                          placeholder="Plain text the storefront visitor will read. Leave a blank line between paragraphs."
                        />
                      </div>
                    </div>
                  </AccordionContent>
                </AccordionItem>
              );
            })}
          </Accordion>
        )}
      </section>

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
            {saving ? "Saving…" : "Save Changes"}
          </Button>
        </div>
      </div>
    </div>
  );
}
