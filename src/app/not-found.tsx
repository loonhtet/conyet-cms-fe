import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <main className="flex min-h-svh flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="space-y-2">
        <p className="font-heading text-8xl font-bold tracking-tight text-primary">
          404
        </p>
        <h1 className="font-heading text-2xl font-bold tracking-tight">
          Page not found
        </h1>
      </div>
      <Link href="/" className={buttonVariants({ size: "lg" })}>
        Back to dashboard
      </Link>
    </main>
  );
}
