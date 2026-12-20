import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductForm } from "../_components/product-form";

async function ProductFormLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <ProductForm
      key={id}
      id={id}
      title="Product Details"
      subtitle="View, update, or remove this product."
    />
  );
}

export default function ProductDetailPage({
  params,
}: PageProps<"/products/[id]">) {
  return (
    <Suspense
      fallback={<Skeleton className="h-96 w-full max-w-4xl rounded-xl" />}
    >
      <ProductFormLoader params={params} />
    </Suspense>
  );
}
