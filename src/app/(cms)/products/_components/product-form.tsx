"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { DeleteIcon } from "@/components/ui/delete";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { PlusIcon } from "@/components/ui/plus";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { UploadIcon } from "@/components/ui/upload";
import { FALLBACK_ERROR_MESSAGE } from "@/lib/api";
import { categoryApi, type CategoryRecord } from "@/lib/categories";
import { productApi, type ProductRecord, type ProductWritePlan } from "@/lib/products";
import {
  centsToDollars,
  createEmptyPlan,
  dollarsToCents,
  type PlanFormValues,
  PLAN_INTERVAL_LABELS,
  PLAN_INTERVAL_UNITS,
  PRODUCT_DESCRIPTION_LIMIT,
  PRODUCT_NAME_LIMIT,
  productFormSchema,
  productImageFileSchema,
  type ProductFormValues,
} from "@/lib/product-validation";
import { RichTextEditor } from "./rich-text-editor";
import { toast } from "@/lib/toast";

function errorMessage(error: unknown) {
  return error instanceof Error && error.message
    ? error.message
    : FALLBACK_ERROR_MESSAGE;
}

function productToForm(product: ProductRecord): ProductFormValues {
  const plans = product.plans.length
    ? product.plans.map((plan) => ({
        name: plan.name,
        dataLabel: plan.dataLabel ?? "",
        price: centsToDollars(plan.priceCents),
        isDefault: plan.isDefault,
        intervalCount: plan.intervalCount != null ? String(plan.intervalCount) : "",
        intervalUnit: (plan.intervalUnit ?? "") as PlanFormValues["intervalUnit"],
      }))
    : [createEmptyPlan(true)];
  return {
    name: product.name,
    description: product.description,
    data: product.data,
    categoryId: product.categoryId,
    plans,
  };
}

export function ProductForm({ id }: { id?: string }) {
  const isEdit = Boolean(id);
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [plansError, setPlansError] = useState<string | null>(null);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [reloadToken, setReloadToken] = useState(0);
  const [deleting, setDeleting] = useState(false);

  const [existingImage, setExistingImage] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  const {
    register,
    handleSubmit,
    control,
    reset,
    getValues,
    setValue,
    watch,
    formState: { errors, isDirty, isSubmitting },
  } = useForm<ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: "",
      description: "",
      data: "",
      categoryId: "",
      plans: [createEmptyPlan(true)],
    },
  });

  const { fields, append, remove } = useFieldArray({ control, name: "plans" });
  const plansWatch = watch("plans");

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    async function load() {
      try {
        const cats = await categoryApi.list(controller.signal);
        if (controller.signal.aborted) return;
        setCategories(cats);
        if (isEdit && id) {
          const product = await productApi.get(id, controller.signal);
          if (controller.signal.aborted) return;
          reset(productToForm(product));
          setExistingImage(product.image);
        }
        setLoadError(null);
      } catch (error) {
        if (controller.signal.aborted) return;
        setLoadError(errorMessage(error));
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }
    load();
    return () => controller.abort();
  }, [id, isEdit, reloadToken, reset]);

  function clearPendingImage() {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }
    setPendingFile(null);
    setPreviewUrl(null);
  }

  function handleFile(file: File | null) {
    if (!file) return;
    const parsed = productImageFileSchema.safeParse(file);
    if (!parsed.success) {
      setImageError(parsed.error.issues[0]?.message ?? "Invalid image file.");
      return;
    }
    if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
    const url = URL.createObjectURL(parsed.data);
    objectUrlRef.current = url;
    setPendingFile(parsed.data);
    setPreviewUrl(url);
    setImageError(null);
  }

  function makeDefault(index: number) {
    const plans = getValues("plans");
    plans.forEach((_, i) =>
      setValue(`plans.${i}.isDefault`, i === index, { shouldDirty: true }),
    );
    setPlansError(null);
  }

  function addPlan() {
    append(createEmptyPlan(fields.length === 0));
    setPlansError(null);
  }

  function removePlan(index: number) {
    const wasDefault = getValues(`plans.${index}.isDefault`);
    remove(index);
    const rest = getValues("plans");
    if (wasDefault && rest.length > 0 && !rest.some((plan) => plan.isDefault)) {
      setValue("plans.0.isDefault", true, { shouldDirty: true });
    }
  }

  const activeImageUrl = previewUrl ?? existingImage;
  const dirty = isDirty || Boolean(pendingFile);

  const onSubmit = handleSubmit(async (values) => {
    setSaveError(null);
    setPlansError(null);

    if (!pendingFile && !existingImage) {
      setImageError("Product image is required.");
      return;
    }
    if (values.plans.length === 0) {
      setPlansError("Add at least one plan.");
      return;
    }
    if (values.plans.filter((plan) => plan.isDefault).length !== 1) {
      setPlansError("Mark exactly one plan as the default.");
      return;
    }

    const plans: ProductWritePlan[] = values.plans.map((plan, index) => ({
      name: plan.name.trim(),
      ...(plan.dataLabel.trim() ? { dataLabel: plan.dataLabel.trim() } : {}),
      priceCents: dollarsToCents(plan.price),
      isDefault: plan.isDefault,
      sortOrder: index,
      ...(plan.intervalUnit !== "" && plan.intervalCount !== ""
        ? { intervalUnit: plan.intervalUnit, intervalCount: Number(plan.intervalCount) }
        : {}),
    }));

    const base = {
      name: values.name.trim(),
      description: values.description.trim(),
      data: values.data,
      categoryId: values.categoryId,
      plans,
    };

    try {
      if (isEdit && id) {
        const updated = await productApi.update(id, {
          ...base,
          image: pendingFile ?? undefined,
        });
        reset(productToForm(updated));
        setExistingImage(updated.image);
        clearPendingImage();
        toast.add({ type: "success", title: "Product saved.", timeout: 4000 });
      } else {
        await productApi.create({ ...base, image: pendingFile! });
        toast.add({ type: "success", title: "Product created.", timeout: 4000 });
        router.push("/products");
      }
    } catch {
      // The backend message is shown as a toast; the banner is a short nudge.
      setSaveError("Couldn't save your changes. Please try again.");
    }
  });

  async function handleDelete() {
    if (!id) return;
    if (!window.confirm("Delete this product? This can't be undone.")) return;
    setDeleting(true);
    setSaveError(null);
    try {
      await productApi.remove(id);
      toast.add({ type: "success", title: "Product deleted.", timeout: 4000 });
      router.push("/products");
    } catch {
      setSaveError("Couldn't delete this product. Please try again.");
      setDeleting(false);
    }
  }

  const busy = isSubmitting || deleting;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-1 flex-col">
      <section className="w-full max-w-4xl space-y-5 pb-6">
        {saveError ? (
          <div
            role="alert"
            className="rounded-xl border border-destructive/40 bg-destructive/10 p-3 text-sm text-destructive"
          >
            {saveError}
          </div>
        ) : null}

        {loading ? (
          <Skeleton className="h-96 rounded-xl" />
        ) : loadError ? (
          <div className="rounded-2xl border border-dashed border-destructive/40 bg-card p-10 text-center">
            <p className="font-heading text-base font-medium">
              Could not load this page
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
        ) : (
          <>
            <Card className="rounded-xl border border-border bg-card py-8 shadow-sm ring-0">
              <CardContent className="space-y-6 px-8">
                <div className="space-y-2">
                  <Label htmlFor="product-name">Name</Label>
                  <Input
                    id="product-name"
                    type="text"
                    className="h-11"
                    maxLength={PRODUCT_NAME_LIMIT}
                    placeholder="e.g. Outline VPN"
                    disabled={busy}
                    aria-invalid={Boolean(errors.name)}
                    aria-describedby={errors.name ? "product-name-error" : undefined}
                    {...register("name")}
                  />
                  {errors.name?.message ? (
                    <p id="product-name-error" className="text-xs text-destructive">
                      {errors.name.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="product-description">Short description</Label>
                  <Textarea
                    id="product-description"
                    rows={2}
                    maxLength={PRODUCT_DESCRIPTION_LIMIT}
                    placeholder="One or two lines shown on the product card."
                    disabled={busy}
                    aria-invalid={Boolean(errors.description)}
                    aria-describedby={
                      errors.description ? "product-description-error" : undefined
                    }
                    {...register("description")}
                  />
                  {errors.description?.message ? (
                    <p
                      id="product-description-error"
                      className="text-xs text-destructive"
                    >
                      {errors.description.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="product-category">Category</Label>
                  <Controller
                    control={control}
                    name="categoryId"
                    render={({ field }) => (
                      <Select
                        value={field.value}
                        onValueChange={field.onChange}
                        disabled={busy || categories.length === 0}
                      >
                        <SelectTrigger
                          id="product-category"
                          className="h-11 w-full"
                          aria-invalid={Boolean(errors.categoryId)}
                        >
                          <SelectValue placeholder="Select a category" />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.map((category) => (
                            <SelectItem key={category.id} value={category.id}>
                              {category.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    )}
                  />
                  {categories.length === 0 ? (
                    <p className="text-xs text-muted-foreground">
                      No categories yet.{" "}
                      <Link href="/categories" className="text-primary underline">
                        Create one first
                      </Link>
                      .
                    </p>
                  ) : null}
                  {errors.categoryId?.message ? (
                    <p className="text-xs text-destructive">
                      {errors.categoryId.message}
                    </p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="product-image">Image</Label>
                  <input
                    ref={fileInputRef}
                    id="product-image"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    disabled={busy}
                    className="sr-only"
                    onChange={(event) => {
                      handleFile(event.target.files?.[0] ?? null);
                      event.target.value = "";
                    }}
                  />
                  <div
                    className={`flex flex-wrap items-center gap-5 rounded-xl border bg-transparent p-4 dark:bg-input/30 ${
                      imageError ? "border-destructive/50" : "border-input"
                    }`}
                  >
                    {activeImageUrl ? (
                      <Image
                        src={activeImageUrl}
                        alt=""
                        width={80}
                        height={80}
                        unoptimized
                        className="size-20 rounded-lg border border-border object-cover"
                      />
                    ) : (
                      <span className="flex size-20 items-center justify-center rounded-lg border border-dashed border-border text-xs text-muted-foreground">
                        No image
                      </span>
                    )}
                    <div className="flex flex-1 flex-col items-start gap-3">
                      <Button
                        type="button"
                        variant="outline"
                        className="gap-2"
                        disabled={busy}
                        onClick={() => fileInputRef.current?.click()}
                      >
                        <UploadIcon size={16} />
                        {activeImageUrl ? "Replace" : "Upload"}
                      </Button>
                      <p className="text-xs text-muted-foreground">
                        {pendingFile
                          ? pendingFile.name
                          : "PNG, JPEG, or WebP up to 5 MB."}
                      </p>
                    </div>
                  </div>
                  {imageError ? (
                    <p className="text-xs text-destructive">{imageError}</p>
                  ) : null}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="product-data">Details</Label>
                  <Controller
                    control={control}
                    name="data"
                    render={({ field }) => (
                      <RichTextEditor
                        id="product-data"
                        value={field.value}
                        onChange={field.onChange}
                        onBlur={field.onBlur}
                        disabled={busy}
                        aria-invalid={Boolean(errors.data)}
                        aria-describedby={
                          errors.data ? "product-data-error" : undefined
                        }
                      />
                    )}
                  />
                  {errors.data?.message ? (
                    <p id="product-data-error" className="text-xs text-destructive">
                      {errors.data.message}
                    </p>
                  ) : null}
                </div>
              </CardContent>
            </Card>

            <Card className="rounded-xl border border-border bg-card py-8 shadow-sm ring-0">
              <CardContent className="space-y-5 px-8">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-heading text-base font-semibold">Plans</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                      One plan must be the default — its price shows on the card.
                    </p>
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    className="gap-2"
                    disabled={busy}
                    onClick={addPlan}
                  >
                    <PlusIcon size={16} />
                    Add plan
                  </Button>
                </div>

                {plansError ? (
                  <p className="text-xs text-destructive">{plansError}</p>
                ) : null}

                <div className="space-y-4">
                  {fields.map((field, index) => {
                    const planErrors = errors.plans?.[index];
                    const isDefault = plansWatch?.[index]?.isDefault ?? false;
                    return (
                      <div
                        key={field.id}
                        className="rounded-xl border border-border bg-muted/20 p-4"
                      >
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <div className="flex items-center gap-2">
                            <span className="text-sm font-medium">
                              Plan {index + 1}
                            </span>
                            {isDefault ? (
                              <span className="rounded-full bg-primary/15 px-2 py-0.5 text-xs font-medium text-primary">
                                Default
                              </span>
                            ) : (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-7 px-2 text-xs"
                                disabled={busy}
                                onClick={() => makeDefault(index)}
                              >
                                Make default
                              </Button>
                            )}
                          </div>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            disabled={busy || fields.length === 1}
                            aria-label={`Remove plan ${index + 1}`}
                            className="size-8 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => removePlan(index)}
                          >
                            <DeleteIcon size={16} />
                          </Button>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="space-y-2">
                            <Label htmlFor={`plan-${index}-name`}>Plan name</Label>
                            <Input
                              id={`plan-${index}-name`}
                              className="h-10"
                              placeholder="e.g. 1 month"
                              disabled={busy}
                              aria-invalid={Boolean(planErrors?.name)}
                              {...register(`plans.${index}.name`)}
                            />
                            {planErrors?.name?.message ? (
                              <p className="text-xs text-destructive">
                                {planErrors.name.message}
                              </p>
                            ) : null}
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor={`plan-${index}-price`}>
                              Price (USD)
                            </Label>
                            <div className="relative">
                              <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                                $
                              </span>
                              <Input
                                id={`plan-${index}-price`}
                                className="h-10 pl-7"
                                inputMode="decimal"
                                placeholder="5.00"
                                disabled={busy}
                                aria-invalid={Boolean(planErrors?.price)}
                                {...register(`plans.${index}.price`)}
                              />
                            </div>
                            {planErrors?.price?.message ? (
                              <p className="text-xs text-destructive">
                                {planErrors.price.message}
                              </p>
                            ) : null}
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor={`plan-${index}-data-label`}>
                              Data label{" "}
                              <span className="text-muted-foreground">
                                (optional)
                              </span>
                            </Label>
                            <Input
                              id={`plan-${index}-data-label`}
                              className="h-10"
                              placeholder="e.g. 100 GB data"
                              disabled={busy}
                              aria-invalid={Boolean(planErrors?.dataLabel)}
                              {...register(`plans.${index}.dataLabel`)}
                            />
                            {planErrors?.dataLabel?.message ? (
                              <p className="text-xs text-destructive">
                                {planErrors.dataLabel.message}
                              </p>
                            ) : null}
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor={`plan-${index}-interval-count`}>
                              Billing period{" "}
                              <span className="text-muted-foreground">
                                (optional)
                              </span>
                            </Label>
                            <div className="flex gap-2">
                              <Input
                                id={`plan-${index}-interval-count`}
                                className="h-10 w-20"
                                inputMode="numeric"
                                placeholder="1"
                                disabled={busy}
                                aria-invalid={Boolean(planErrors?.intervalCount)}
                                {...register(`plans.${index}.intervalCount`)}
                              />
                              <Controller
                                control={control}
                                name={`plans.${index}.intervalUnit`}
                                render={({ field }) => (
                                  <Select
                                    value={field.value === "" ? undefined : field.value}
                                    onValueChange={field.onChange}
                                    disabled={busy}
                                  >
                                    <SelectTrigger className="h-10 flex-1">
                                      <SelectValue placeholder="Unit" />
                                    </SelectTrigger>
                                    <SelectContent>
                                      {PLAN_INTERVAL_UNITS.map((unit) => (
                                        <SelectItem key={unit} value={unit}>
                                          {PLAN_INTERVAL_LABELS[unit]}
                                        </SelectItem>
                                      ))}
                                    </SelectContent>
                                  </Select>
                                )}
                              />
                            </div>
                            {planErrors?.intervalCount?.message ? (
                              <p className="text-xs text-destructive">
                                {planErrors.intervalCount.message}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </section>

      <div className="sticky bottom-0 z-20 mt-auto -mx-5 -mb-8 border-t border-border bg-background/95 px-5 py-3 backdrop-blur-sm md:-mx-10 md:-mb-10 md:px-10">
        <div className="flex w-full items-center justify-between gap-3">
          {isEdit ? (
            <Button
              type="button"
              variant="outline"
              size="lg"
              className="h-10 gap-2 px-4 text-destructive hover:bg-destructive/10 hover:text-destructive"
              loading={deleting}
              disabled={busy || loading || Boolean(loadError)}
              onClick={handleDelete}
            >
              <DeleteIcon size={16} />
              Delete
            </Button>
          ) : (
            <span />
          )}
          <Button
            type="submit"
            size="lg"
            className="h-10 px-5"
            loading={isSubmitting}
            disabled={
              busy || loading || Boolean(loadError) || (isEdit && !dirty)
            }
          >
            {isEdit ? "Save Changes" : "Create Product"}
          </Button>
        </div>
      </div>
    </form>
  );
}
