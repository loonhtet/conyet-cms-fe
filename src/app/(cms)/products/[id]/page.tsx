import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductForm } from "../_components/product-form";

async function ProductFormLoader({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <ProductForm key={id} id={id} />;
}

export default function ProductDetailPage({
  params,
}: PageProps<"/products/[id]">) {
  return (
    <div className="flex flex-1 flex-col gap-8">
      <div className="w-full max-w-4xl">
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          Product Details
        </h1>
        <p className="mt-2 text-muted-foreground">
          View, update, or remove this product.
        </p>
      </div>
      <Suspense
        fallback={<Skeleton className="h-96 w-full max-w-4xl rounded-xl" />}
      >
        <ProductFormLoader params={params} />
      </Suspense>
    </div>
  );
}
