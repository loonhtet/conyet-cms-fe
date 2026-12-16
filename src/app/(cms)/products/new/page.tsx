import { ProductForm } from "../_components/product-form";

export default function NewProductPage() {
  return (
    <div className="flex flex-1 flex-col gap-8">
      <div className="w-full max-w-4xl">
        <h1 className="font-heading text-3xl font-bold tracking-tight">
          New Product
        </h1>
        <p className="mt-2 text-muted-foreground">
          Add a product to the Conyet catalog.
        </p>
      </div>
      <ProductForm />
    </div>
  );
}
