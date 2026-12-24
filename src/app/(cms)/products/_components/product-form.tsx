"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { Controller, useFieldArray, useForm } from "react-hook-form";
import { ConfirmDialog } from "@/components/confirm-dialog";
import { ErrorState } from "@/components/error-state";
import { Button } from "@/components/ui/button";
import { ChevronLeftIcon } from "@/components/ui/chevron-left";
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
import { Separator } from "@/components/ui/separator";
import { Skeleton } from "@/components/ui/skeleton";
import { Textarea } from "@/components/ui/textarea";
import { UploadIcon } from "@/components/ui/upload";
import { XIcon } from "@/components/ui/x";
import { errorMessage } from "@/lib/format";
import { categoryApi, type CategoryRecord } from "@/lib/categories";
import { productApi, type ProductRecord, type ProductWritePlan } from "@/lib/products";
import {
  amountToPriceInput,
  createEmptyPlan,
  priceInputToAmount,
  type PlanFormValues,
  PLAN_INTERVAL_LABELS,
  PLAN_INTERVAL_UNITS,
  PLAN_NAME_LIMIT,
  PRODUCT_DESCRIPTION_LIMIT,
  PRODUCT_FULFILLMENT_HINTS,
  PRODUCT_FULFILLMENT_LABELS,
  PRODUCT_FULFILLMENTS,
  PRODUCT_GALLERY_MAX,
  PRODUCT_NAME_LIMIT,
  productFormSchema,
  productImageFileSchema,
  type ProductFormValues,
  type ProductImageRecord,
} from "@/lib/product-validation";
import { RichTextEditor } from "./rich-text-editor";
import { toast } from "@/lib/toast";

function productToForm(product: ProductRecord): ProductFormValues {
  const plans = product.plans.length
    ? product.plans.map((plan) => ({
        name: plan.name,
        price: amountToPriceInput(plan.priceCents),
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
    fulfillmentType: product.fulfillmentType,
    plans,
  };
}

/** Blank create-form values; reused for the initial state and the on-leave reset. */
function emptyFormValues(): ProductFormValues {
  return {
    name: "",
    description: "",
    data: "",
    categoryId: "",
    fulfillmentType: "MANUAL",
    plans: [createEmptyPlan(true)],
  };
}

/** A gallery slot: an image already on the server, or a newly picked file. */
type GalleryItem =
  | { kind: "existing"; id: string; url: string }
  | { kind: "new"; file: File; previewUrl: string };

/**
 * Resolves a gallery slot to an uploadable file. The backend replaces the whole
 * gallery on save, so kept server images are re-fetched and re-uploaded.
 */
async function galleryItemToFile(item: GalleryItem): Promise<File> {
  if (item.kind === "new") return item.file;
  const response = await fetch(item.url);
  if (!response.ok) throw new Error("Could not load an existing gallery image");
  const blob = await response.blob();
  const name = item.url.split("/").at(-1) || "image.png";
  return new File([blob], name, { type: blob.type || "image/png" });
}

export function ProductForm({
  id,
  title,
  subtitle,
}: {
  id?: string;
  title: string;
  subtitle: string;
}) {
  const isEdit = Boolean(id);
  const router = useRouter();

  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [plansError, setPlansError] = useState<string | null>(null);
  const [categories, setCategories] = useState<CategoryRecord[]>([]);
  const [deleting, setDeleting] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [planToDelete, setPlanToDelete] = useState<number | null>(null);

  const [existingImage, setExistingImage] = useState<string | null>(null);
  const [pendingFile, setPendingFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  // Gallery (1–5): existing images stay unless removed; newly added files sit
  // alongside them in one list. `galleryDirty` tracks whether the set changed so
  // an untouched gallery is left as-is on save.
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [galleryDirty, setGalleryDirty] = useState(false);
  const [galleryError, setGalleryError] = useState<string | null>(null);
  const galleryInputRef = useRef<HTMLInputElement>(null);
  const galleryUrlsRef = useRef<string[]>([]);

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
    defaultValues: emptyFormValues(),
  });

  const { fields, append, remove } = useFieldArray({ control, name: "plans" });
  const plansWatch = watch("plans");
  const fulfillmentWatch = watch("fulfillmentType");

  useEffect(() => {
    return () => {
      if (objectUrlRef.current) URL.revokeObjectURL(objectUrlRef.current);
      galleryUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    };
  }, []);

  // cacheComponents keeps this form's React instance alive between visits, so its
  // draft state survives navigation. For the create form, clear every field when
  // leaving the page so returning to it starts from a blank form.
  useEffect(() => {
    if (isEdit) return;
    return () => {
      reset(emptyFormValues());
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
      galleryUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      galleryUrlsRef.current = [];
      setPendingFile(null);
      setPreviewUrl(null);
      setGalleryItems([]);
      setGalleryDirty(false);
      setSaveError(null);
      setPlansError(null);
      setImageError(null);
      setGalleryError(null);
    };
  }, [isEdit, reset]);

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
          setGalleryItems(
            product.images.map((img) => ({
              kind: "existing" as const,
              id: img.id,
              url: img.url,
            })),
          );
          setGalleryDirty(false);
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
  }, [id, isEdit, reset]);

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

  function addGalleryFiles(incoming: File[]) {
    if (incoming.length === 0) return;
    const accepted: File[] = [];
    for (const file of incoming) {
      const parsed = productImageFileSchema.safeParse(file);
      if (!parsed.success) {
        setGalleryError(parsed.error.issues[0]?.message ?? "Invalid image file.");
        return;
      }
      accepted.push(parsed.data);
    }
    if (galleryItems.length + accepted.length > PRODUCT_GALLERY_MAX) {
      setGalleryError(`Add at most ${PRODUCT_GALLERY_MAX} gallery images.`);
      return;
    }
    const items: GalleryItem[] = accepted.map((file) => {
      const previewUrl = URL.createObjectURL(file);
      galleryUrlsRef.current.push(previewUrl);
      return { kind: "new", file, previewUrl };
    });
    setGalleryItems((prev) => [...prev, ...items]);
    setGalleryDirty(true);
    setGalleryError(null);
  }

  function removeGalleryItem(index: number) {
    setGalleryItems((prev) => {
      const item = prev[index];
      if (item?.kind === "new") {
        URL.revokeObjectURL(item.previewUrl);
        galleryUrlsRef.current = galleryUrlsRef.current.filter(
          (url) => url !== item.previewUrl,
        );
      }
      return prev.filter((_, i) => i !== index);
    });
    setGalleryDirty(true);
    setGalleryError(null);
  }

  function resetGalleryFromRecord(images: ProductImageRecord[]) {
    galleryUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
    galleryUrlsRef.current = [];
    setGalleryItems(
      images.map((img) => ({ kind: "existing", id: img.id, url: img.url })),
    );
    setGalleryDirty(false);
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
  const dirty = isDirty || Boolean(pendingFile) || galleryDirty;

  const onSubmit = handleSubmit(async (values) => {
    setSaveError(null);
    setPlansError(null);

    if (!pendingFile && !existingImage) {
      setImageError("Product image is required.");
      return;
    }
    // Gallery holds 1–5 images; on edit it only changes if the user edited it.
    const galleryChanged = !isEdit || galleryDirty;
    if (
      galleryChanged &&
      (galleryItems.length < 1 || galleryItems.length > PRODUCT_GALLERY_MAX)
    ) {
      setGalleryError(
        galleryItems.length < 1
          ? "Add at least one gallery image."
          : `Add at most ${PRODUCT_GALLERY_MAX} gallery images.`,
      );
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

    // Build the gallery upload set (kept server images are re-fetched as files).
    let galleryImages: File[] | undefined;
    if (galleryChanged) {
      try {
        galleryImages = await Promise.all(galleryItems.map(galleryItemToFile));
      } catch {
        setGalleryError(
          "Couldn't prepare the gallery images. Please re-add them and try again.",
        );
        return;
      }
    }

    const plans: ProductWritePlan[] = values.plans.map((plan, index) => ({
      name: plan.name.trim(),
      priceCents: priceInputToAmount(plan.price),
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
      fulfillmentType: values.fulfillmentType,
      plans,
    };

    try {
      if (isEdit && id) {
        const updated = await productApi.update(id, {
          ...base,
          image: pendingFile ?? undefined,
          galleryImages,
        });
        reset(productToForm(updated));
        setExistingImage(updated.image);
        resetGalleryFromRecord(updated.images);
        clearPendingImage();
        toast.add({ type: "success", title: "Product saved.", timeout: 4000 });
      } else {
        await productApi.create({
          ...base,
          image: pendingFile!,
          galleryImages: galleryImages!,
        });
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
    setDeleting(true);
    setSaveError(null);
    try {
      await productApi.remove(id);
      toast.add({ type: "success", title: "Product deleted.", timeout: 4000 });
      router.push("/products");
    } catch {
      setSaveError("Couldn't delete this product. Please try again.");
      setDeleting(false);
      setConfirmOpen(false);
    }
  }

  const busy = isSubmitting || deleting;

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-1 flex-col">
      <header className="mb-8 flex w-full max-w-4xl flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="font-heading text-3xl font-bold tracking-tight">
            {title}
          </h1>
          <p className="mt-2 text-muted-foreground">{subtitle}</p>
        </div>
        {isEdit ? (
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-10 gap-2 px-4 text-destructive hover:bg-destructive/10 hover:text-destructive"
            loading={deleting}
            disabled={busy || loading || Boolean(loadError)}
            onClick={() => setConfirmOpen(true)}
          >
            <DeleteIcon size={16} />
            Delete
          </Button>
        ) : null}
      </header>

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
          <ErrorState message={loadError} />
        ) : (
          <>
            <div className="space-y-6">
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <Label htmlFor="product-name">Name</Label>
                    <span className={`text-xs ${errors.name ? "text-destructive" : "text-muted-foreground"}`}>
                      {watch("name")?.length ?? 0} / {PRODUCT_NAME_LIMIT}
                    </span>
                  </div>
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
                  <div className="flex items-center justify-between gap-3">
                    <Label htmlFor="product-description">Description</Label>
                    <span className={`text-xs ${errors.description ? "text-destructive" : "text-muted-foreground"}`}>
                      {watch("description")?.length ?? 0} / {PRODUCT_DESCRIPTION_LIMIT}
                    </span>
                  </div>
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

                <div className="grid gap-6 sm:grid-cols-2">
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
                    <Label htmlFor="product-fulfillment">Fulfillment</Label>
                    <Controller
                      control={control}
                      name="fulfillmentType"
                      render={({ field }) => (
                        <Select
                          value={field.value}
                          onValueChange={field.onChange}
                          disabled={busy}
                        >
                          <SelectTrigger
                            id="product-fulfillment"
                            className="h-11 w-full"
                          >
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {PRODUCT_FULFILLMENTS.map((type) => (
                              <SelectItem key={type} value={type}>
                                {PRODUCT_FULFILLMENT_LABELS[type]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      )}
                    />
                    <p className="text-xs text-muted-foreground">
                      How the buyer gets this product.{" "}
                      {PRODUCT_FULFILLMENT_HINTS[fulfillmentWatch]}
                    </p>
                  </div>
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
                  <Label htmlFor="product-gallery">
                    Gallery images{" "}
                    <span className="text-muted-foreground">(1–5)</span>
                  </Label>
                  <input
                    ref={galleryInputRef}
                    id="product-gallery"
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    multiple
                    disabled={busy}
                    className="sr-only"
                    onChange={(event) => {
                      addGalleryFiles(Array.from(event.target.files ?? []));
                      event.target.value = "";
                    }}
                  />
                  <div
                    className={`rounded-xl border bg-transparent p-4 dark:bg-input/30 ${
                      galleryError ? "border-destructive/50" : "border-input"
                    }`}
                  >
                    {galleryItems.length > 0 ? (
                      <>
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                          {galleryItems.map((item, index) => {
                            const src =
                              item.kind === "new" ? item.previewUrl : item.url;
                            const key =
                              item.kind === "new" ? item.previewUrl : item.id;
                            return (
                              <div
                                key={key}
                                className="group relative aspect-square overflow-hidden rounded-xl border border-border bg-muted"
                              >
                                <Image
                                  src={src}
                                  alt=""
                                  fill
                                  unoptimized
                                  sizes="(max-width: 640px) 50vw, 220px"
                                  className="object-cover"
                                />
                                <button
                                  type="button"
                                  aria-label={`Remove gallery image ${index + 1}`}
                                  disabled={busy}
                                  onClick={() => removeGalleryItem(index)}
                                  className="absolute right-2 top-2 flex size-7 cursor-pointer items-center justify-center rounded-full bg-background/80 text-muted-foreground opacity-0 shadow-sm backdrop-blur-sm transition hover:text-destructive focus-visible:opacity-100 group-hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-50"
                                >
                                  <XIcon size={14} />
                                </button>
                              </div>
                            );
                          })}
                          {galleryItems.length < PRODUCT_GALLERY_MAX ? (
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => galleryInputRef.current?.click()}
                              className="flex aspect-square cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-input text-muted-foreground transition hover:border-primary/60 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                            >
                              <PlusIcon size={22} />
                              <span className="text-xs font-medium">Add image</span>
                            </button>
                          ) : null}
                        </div>
                      </>
                    ) : (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => galleryInputRef.current?.click()}
                        className="flex min-h-44 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-input text-muted-foreground transition hover:border-primary/60 hover:text-foreground disabled:cursor-not-allowed disabled:opacity-50"
                      >
                        <UploadIcon size={26} />
                        <span className="text-sm font-medium text-foreground">
                          Upload images
                        </span>
                        <span className="text-xs">
                          PNG, JPEG, or WebP. Up to 5 images, 5 MB each.
                        </span>
                      </button>
                    )}
                  </div>
                  {galleryError ? (
                    <p className="text-xs text-destructive">{galleryError}</p>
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
            </div>

            <div className="py-10">
              <Separator />
            </div>

            <div className="space-y-5">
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
                    size="lg"
                    className="h-10 gap-2 px-4"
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
                        className="rounded-lg border border-border bg-card p-5"
                      >
                        <div className="flex items-center justify-between gap-3 border-b border-border pb-3">
                          <div className="flex items-center gap-2.5">
                            <span className="text-sm font-semibold">
                              Plan {index + 1}
                            </span>
                            {isDefault ? (
                              <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary">
                                Default
                              </span>
                            ) : (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                className="h-6 rounded-full px-2.5 text-xs text-muted-foreground hover:text-foreground"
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
                            className="size-7 text-muted-foreground hover:bg-destructive/10 hover:text-destructive"
                            onClick={() => setPlanToDelete(index)}
                          >
                            <DeleteIcon size={16} />
                          </Button>
                        </div>

                        <div className="grid gap-4 pt-4 sm:grid-cols-2">
                          <div className="space-y-2">
                            <div className="flex items-center justify-between gap-3">
                              <Label htmlFor={`plan-${index}-name`}>Plan name</Label>
                              <span className={`text-xs ${planErrors?.name ? "text-destructive" : "text-muted-foreground"}`}>
                                {watch(`plans.${index}.name`)?.length ?? 0} / {PLAN_NAME_LIMIT}
                              </span>
                            </div>
                            <Input
                              id={`plan-${index}-name`}
                              className="h-10"
                              maxLength={PLAN_NAME_LIMIT}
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
                              Price (MMK)
                            </Label>
                            <div className="relative">
                              <Input
                                id={`plan-${index}-price`}
                                className="h-10 pr-10"
                                inputMode="numeric"
                                placeholder="5000"
                                disabled={busy}
                                aria-invalid={Boolean(planErrors?.price)}
                                {...register(`plans.${index}.price`)}
                              />
                              <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-muted-foreground">
                                Ks
                              </span>
                            </div>
                            {planErrors?.price?.message ? (
                              <p className="text-xs text-destructive">
                                {planErrors.price.message}
                              </p>
                            ) : null}
                          </div>

                          <div className="space-y-2">
                            <Label htmlFor={`plan-${index}-interval-count`}>
                              Billing period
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
                                    <SelectTrigger
                                      className="h-10 flex-1"
                                      aria-invalid={Boolean(
                                        planErrors?.intervalUnit,
                                      )}
                                    >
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
                            {(planErrors?.intervalCount ?? planErrors?.intervalUnit)
                              ?.message ? (
                              <p className="text-xs text-destructive">
                                {
                                  (
                                    planErrors?.intervalCount ??
                                    planErrors?.intervalUnit
                                  )?.message
                                }
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
            </div>
          </>
        )}
      </section>

      <div className="sticky bottom-0 z-20 mt-auto -mx-5 -mb-8 border-t border-border bg-background/95 px-5 py-3 backdrop-blur-sm md:-mx-10 md:-mb-10 md:px-10">
        <div className="flex w-full items-center justify-between gap-3">
          <Button
            type="button"
            variant="outline"
            size="lg"
            className="h-10 gap-2 px-4"
            disabled={busy}
            onClick={() => router.back()}
          >
            <ChevronLeftIcon size={16} />
            Go back
          </Button>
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

      <ConfirmDialog
        open={confirmOpen}
        onOpenChange={setConfirmOpen}
        title="Delete product?"
        description="This can't be undone."
        confirmLabel="Delete"
        destructive
        loading={deleting}
        onConfirm={handleDelete}
      />

      <ConfirmDialog
        open={planToDelete !== null}
        onOpenChange={(open) => {
          if (!open) setPlanToDelete(null);
        }}
        title="Remove this plan?"
        description="This removes the plan from the product."
        confirmLabel="Remove"
        destructive
        onConfirm={() => {
          if (planToDelete !== null) removePlan(planToDelete);
          setPlanToDelete(null);
        }}
      />
    </form>
  );
}
