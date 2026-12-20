import { Suspense } from "react";
import { Skeleton } from "@/components/ui/skeleton";
import { CategoryManager } from "./_components/category-manager";

export default function CategoriesPage() {
  return (
    <div className="flex flex-1 flex-col gap-8">
      <div className="w-full max-w-4xl">
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          Categories
        </h1>
        <p className="mt-2 text-muted-foreground">
          Manage the product categories shown on the Conyet storefront.
        </p>
      </div>
      {/* The manager renders animated (motion) icons, which read the clock
          during render; a Suspense boundary keeps that out of the prerender. */}
      <Suspense
        fallback={<Skeleton className="h-96 w-full max-w-4xl rounded-xl" />}
      >
        <CategoryManager />
      </Suspense>
    </div>
  );
}
