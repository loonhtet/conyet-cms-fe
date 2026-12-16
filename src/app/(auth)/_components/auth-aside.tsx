import Image from "next/image";
import Link from "next/link";
import { CurrentYear } from "./current-year";

export function AuthAside() {
  return (
    <aside className="relative hidden overflow-hidden bg-gradient-to-br from-secondary via-accent to-muted lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-24 -left-20 size-[26rem] rounded-full bg-brand-bright/20 blur-3xl"
      />
      <div
        aria-hidden
        className="pointer-events-none absolute -right-28 bottom-[-6rem] size-[22rem] rounded-full bg-brand/20 blur-3xl"
      />

      <Link href="/" className="relative flex items-center gap-3">
        <Image
          src="/conyet-logo.jpg"
          alt=""
          width={40}
          height={40}
          className="rounded-xl object-cover ring-1 ring-foreground/10"
        />
        <span className="font-heading text-lg font-bold text-foreground">
          Conyet <span className="text-primary">CMS</span>
        </span>
      </Link>

      <h2 className="relative max-w-sm font-heading text-3xl leading-[1.15] font-bold tracking-tight text-balance text-foreground xl:text-4xl">
        The control room behind the Conyet storefront.
      </h2>

      <p className="relative text-xs text-foreground/50">
        &copy; <CurrentYear /> Conyet. Admin access only.
      </p>
    </aside>
  );
}
