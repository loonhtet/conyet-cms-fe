"use client";

import Image from "next/image";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
import { Button } from "@/components/ui/button";
import { DeleteIcon } from "@/components/ui/delete";
import { Empty } from "@/components/ui/empty";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PlusIcon } from "@/components/ui/plus";
import { Skeleton } from "@/components/ui/skeleton";
import { UploadIcon } from "@/components/ui/upload";
import { FALLBACK_ERROR_MESSAGE } from "@/lib/api";
import {
  paymentMethodApi,
  type PaymentMethodRecord,
  type PaymentMethodWrite,
} from "@/lib/payment-methods";
import {
  PAYMENT_METHOD_NAME_LIMIT,
  PAYMENT_METHOD_QR_ACCEPTED_TYPES,
  paymentMethodNameSchema,
  paymentMethodQrImageSchema,
  qrImageFileSchema,
} from "@/lib/payment-method-validation";
import { toast } from "@/lib/toast";

type SavedPaymentMethod = {
  name: string;
  qr_image: string;
};

type Row = {
  key: string;
  id: string | null;
  name: string;
  qr_image: string;
  pendingFile: File | null;
  previewUrl: string | null;
  fileError: string | null;
  saved: SavedPaymentMethod | null;
};

let draftCount = 0;

function rowFromRecord(method: PaymentMethodRecord): Row {
  return {
    key: method.id,
    id: method.id,
    name: method.name,
    qr_image: method.qr_image,
    pendingFile: null,
    previewUrl: null,
    fileError: null,
    saved: {
      name: method.name,
      qr_image: method.qr_image,
    },
  };
}

function errorMessage(error: unknown) {
  return error instanceof Error && error.message
    ? error.message
    : FALLBACK_ERROR_MESSAGE;
}

export function PaymentMethodManager() {
  const [rows, setRows] = useState<Row[]>([]);
  const [pendingDeletes, setPendingDeletes] = useState<PaymentMethodRecord[]>([]);
  const [openIds, setOpenIds] = useState<string[]>([]);
  const [invalidKeys, setInvalidKeys] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [reloadToken, setReloadToken] = useState(0);
  const fileInputRefs = useRef<Record<string, HTMLInputElement | null>>({});
  const objectUrlsRef = useRef<Set<string>>(new Set());

  const revokeUrl = useCallback((url: string | null) => {
    if (url && objectUrlsRef.current.has(url)) {
      URL.revokeObjectURL(url);
      objectUrlsRef.current.delete(url);
    }
  }, []);

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((url) => URL.revokeObjectURL(url));
      urls.clear();
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    paymentMethodApi
      .list(controller.signal)
      .then((list) => {
        setRows((prev) => {
          prev.forEach((row) => revokeUrl(row.previewUrl));
          return list.map(rowFromRecord);
        });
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
  }, [reloadToken, revokeUrl]);

  const isDirty = useMemo(
    () =>
      pendingDeletes.length > 0 ||
      rows.some(
        (row) =>
          !row.saved ||
          row.saved.name !== row.name.trim() ||
          row.pendingFile !== null,
      ),
    [rows, pendingDeletes],
  );

  const addMethod = () => {
    const key = `draft-${++draftCount}`;
    setRows((prev) => [
      ...prev,
      {
        key,
        id: null,
        name: "",
        qr_image: "",
        pendingFile: null,
        previewUrl: null,
        fileError: null,
        saved: null,
      },
    ]);
    setOpenIds((prev) => [...prev, key]);
  };

  const updateName = (key: string, value: string) => {
    setRows((prev) =>
      prev.map((row) => (row.key === key ? { ...row, name: value } : row)),
    );
    setInvalidKeys((prev) => prev.filter((item) => item !== key));
  };

  const handleFileChange = (key: string, file: File | null) => {
    if (!file) return;
    const parsed = qrImageFileSchema.safeParse(file);
    if (!parsed.success) {
      const message = parsed.error.issues[0]?.message ?? "Invalid QR image file.";
      setRows((prev) =>
        prev.map((row) =>
          row.key === key ? { ...row, fileError: message } : row,
        ),
      );
      return;
    }

    const previewUrl = URL.createObjectURL(parsed.data);
    objectUrlsRef.current.add(previewUrl);

    setRows((prev) =>
      prev.map((row) => {
        if (row.key !== key) return row;
        revokeUrl(row.previewUrl);
        return {
          ...row,
          pendingFile: parsed.data,
          previewUrl,
          fileError: null,
        };
      }),
    );
    setInvalidKeys((prev) => prev.filter((item) => item !== key));
  };

  const remove = (key: string) => {
    const row = rows.find((candidate) => candidate.key === key);
    if (row) {
      revokeUrl(row.previewUrl);
    }
    if (row?.id && row.saved) {
      const record: PaymentMethodRecord = {
        id: row.id,
        name: row.saved.name,
        qr_image: row.saved.qr_image,
      };
      setPendingDeletes((pending) =>
        pending.some((item) => item.id === record.id) ? pending : [...pending, record],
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
      const nameResult = paymentMethodNameSchema.safeParse(row.name);
      if (!nameResult.success) {
        return [{ key: row.key, message: nameResult.error.issues[0].message }];
      }
      if (row.pendingFile) {
        const fileResult = qrImageFileSchema.safeParse(row.pendingFile);
        if (!fileResult.success) {
          return [{ key: row.key, message: fileResult.error.issues[0].message }];
        }
      } else {
        const urlResult = paymentMethodQrImageSchema.safeParse(row.qr_image);
        if (!urlResult.success) {
          return [{ key: row.key, message: "QR image file is required" }];
        }
      }
      return [];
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
    const stillPending: PaymentMethodRecord[] = [];
    const renamedKeys = new Map<string, string>();
    const failures: string[] = [];

    for (const method of pendingDeletes) {
      try {
        await paymentMethodApi.remove(method.id);
      } catch (error) {
        const message = errorMessage(error);
        if (/not found/i.test(message)) continue;
        failures.push(message);
        stillPending.push(method);
      }
    }

    for (let index = 0; index < nextRows.length; index += 1) {
      const row = nextRows[index];
      let qrImageUrl = row.qr_image;

      if (row.pendingFile) {
        try {
          const uploaded = await paymentMethodApi.uploadQrImage(row.pendingFile);
          qrImageUrl = uploaded.url;
        } catch (error) {
          failures.push(errorMessage(error));
          continue;
        }
      }

      if (!row.saved) {
        try {
          const created = await paymentMethodApi.create({
            name: row.name,
            qr_image: qrImageUrl,
          });
          revokeUrl(row.previewUrl);
          renamedKeys.set(row.key, created.id);
          nextRows[index] = rowFromRecord(created);
        } catch (error) {
          failures.push(errorMessage(error));
        }
        continue;
      }

      const patch: PaymentMethodWrite = {};
      if (row.saved.name !== row.name) patch.name = row.name;
      if (row.saved.qr_image !== qrImageUrl) patch.qr_image = qrImageUrl;

      if (Object.keys(patch).length === 0) {
        continue;
      }

      try {
        const updated = await paymentMethodApi.update(row.id!, patch);
        revokeUrl(row.previewUrl);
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
      setRows(nextRows);
      setSaving(false);
      // The backend message for each failure is shown as a toast; the banner is
      // a short, persistent nudge that the edits are preserved.
      setSaveError("Some changes couldn't be saved. Your edits are still here — try again.");
      return;
    }

    try {
      const list = await paymentMethodApi.list();
      setRows((prev) => {
        prev.forEach((row) => revokeUrl(row.previewUrl));
        return list.map(rowFromRecord);
      });
      toast.add({
        type: "success",
        title: "Payment method changes saved.",
        timeout: 4000,
      });
    } catch {
      setRows(nextRows);
      setSaveError("Your changes were saved, but the list could not be reloaded.");
    } finally {
      setSaving(false);
    }
  }, [rows, pendingDeletes, revokeUrl]);

  return (
    <div className="flex flex-1 flex-col">
      <section className="w-full max-w-4xl space-y-5 pb-6">
        <header className="flex items-center justify-between gap-3">
          <h2 className="font-heading text-lg font-semibold">
            Methods{" "}
            <span className="text-muted-foreground">
              {loading ? "" : `(${rows.length})`}
            </span>
          </h2>
          <Button
            type="button"
            size="lg"
            className="h-10 gap-2 px-4"
            onClick={addMethod}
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
              ? "1 payment method will be deleted when you save."
              : `${pendingDeletes.length} payment methods will be deleted when you save.`}
          </div>
        ) : null}

        {loading ? (
          <div className="flex flex-col gap-3">
            {[0, 1, 2].map((placeholder) => (
              <Skeleton key={placeholder} className="h-16 rounded-xl" />
            ))}
          </div>
        ) : loadError ? (
          <div className="rounded-2xl border border-dashed border-destructive/40 bg-card p-10 text-center">
            <p className="font-heading text-base font-medium">
              Could not load payment methods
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
              const nameResult = paymentMethodNameSchema.safeParse(row.name);
              const nameError =
                !nameResult.success && (isInvalid || row.name.length > 0);
              const activeImageUrl = row.previewUrl ?? (row.qr_image || null);
              const missingFile = isInvalid && !row.pendingFile && !row.qr_image;
              const qrErrorMessage =
                row.fileError ?? (missingFile ? "QR image file is required" : null);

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
                      onClick={() => remove(row.key)}
                      disabled={saving}
                      aria-label={`Delete "${row.name.trim() || `Payment method ${index + 1}`}"`}
                      className="absolute right-14 top-1/2 -translate-y-1/2 z-10 size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                    >
                      <DeleteIcon size={16} />
                    </Button>
                    <AccordionTrigger className="items-center gap-4 px-8 py-6 pr-24 text-sm font-medium hover:no-underline [&_[data-slot=accordion-trigger-icon]]:absolute [&_[data-slot=accordion-trigger-icon]]:top-1/2 [&_[data-slot=accordion-trigger-icon]]:right-8 [&_[data-slot=accordion-trigger-icon]]:-translate-y-1/2">
                      <span className="flex-1 truncate text-left text-foreground">
                        {row.name.trim() === "" ? (
                          <span className="text-muted-foreground">
                            Payment method {index + 1}
                          </span>
                        ) : (
                          row.name
                        )}
                      </span>
                    </AccordionTrigger>
                  </div>
                  <AccordionContent className="px-8 pb-8">
                    <div className="space-y-6">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-3">
                          <Label htmlFor={`pm-name-${row.key}`}>Name</Label>
                          <span
                            id={`pm-name-count-${row.key}`}
                            className={`text-xs ${nameError ? "text-destructive" : "text-muted-foreground"}`}
                          >
                            {row.name.length} / {PAYMENT_METHOD_NAME_LIMIT}
                          </span>
                        </div>
                        <Input
                          id={`pm-name-${row.key}`}
                          className="h-11"
                          value={row.name}
                          maxLength={PAYMENT_METHOD_NAME_LIMIT}
                          disabled={saving}
                          aria-invalid={nameError}
                          aria-describedby={`pm-name-count-${row.key}`}
                          onChange={(event) =>
                            updateName(row.key, event.target.value)
                          }
                          placeholder="e.g. KBZPay"
                        />
                      </div>

                      <div className="space-y-2">
                        <Label htmlFor={`pm-qr-${row.key}`}>QR Image</Label>
                        <input
                          ref={(element) => {
                            fileInputRefs.current[row.key] = element;
                          }}
                          id={`pm-qr-${row.key}`}
                          type="file"
                          accept={PAYMENT_METHOD_QR_ACCEPTED_TYPES.join(",")}
                          disabled={saving}
                          className="sr-only"
                          onChange={(event) => {
                            const file = event.target.files?.[0] ?? null;
                            handleFileChange(row.key, file);
                            event.target.value = "";
                          }}
                        />
                        <div
                          className={`flex flex-wrap items-center gap-5 rounded-xl border bg-transparent p-4 dark:bg-input/30 ${
                            qrErrorMessage
                              ? "border-destructive/50"
                              : "border-input"
                          }`}
                        >
                          {activeImageUrl ? (
                            <Image
                              src={activeImageUrl}
                              alt={`${row.name.trim() || `Payment method ${index + 1}`} QR`}
                              width={80}
                              height={80}
                              unoptimized
                              className="size-20 rounded-lg border border-border object-cover"
                            />
                          ) : null}
                          <div className="flex flex-1 flex-col items-start gap-3">
                            <Button
                              type="button"
                              variant="outline"
                              className="gap-2"
                              disabled={saving}
                              onClick={() =>
                                fileInputRefs.current[row.key]?.click()
                              }
                            >
                              <UploadIcon size={16} />
                              {activeImageUrl ? "Replace" : "Upload"}
                            </Button>
                            <p className="text-xs text-muted-foreground">
                              {row.pendingFile
                                ? row.pendingFile.name
                                : "PNG, JPEG, WebP, or GIF up to 5 MB."}
                            </p>
                          </div>
                        </div>
                        {qrErrorMessage ? (
                          <p className="text-xs text-destructive">
                            {qrErrorMessage}
                          </p>
                        ) : null}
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
            Save Changes
          </Button>
        </div>
      </div>
    </div>
  );
}
