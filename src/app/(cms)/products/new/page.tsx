import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { ProductForm } from "../_components/product-form";

export default function NewProductPage() {
  return (
    <Suspense fallback={<Skeleton className="h-96 w-full max-w-4xl rounded-xl" />}>
      <ProductForm
        title="New Product"
        subtitle="Add a product to the Conyet catalog."
      />
    </Suspense>
  );
}
