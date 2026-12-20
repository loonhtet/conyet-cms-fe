import Image from "next/image";
import Link from "next/link";
import { CurrentYear } from "./current-year";

export function AuthAside() {
  return (
    <aside className="auth-aside-dark relative hidden overflow-hidden lg:flex lg:flex-col lg:justify-between lg:p-12 xl:p-16">
      <div aria-hidden className="auth-aurora auth-aurora-1" />
      <div aria-hidden className="auth-aurora auth-aurora-2" />
      <div aria-hidden className="auth-aurora auth-aurora-3" />
      <div aria-hidden className="auth-aurora auth-aurora-4" />
      <div aria-hidden className="auth-aurora auth-aurora-5" />
      <div aria-hidden className="auth-aurora auth-aurora-6" />

      <Link href="/" className="relative z-10 flex items-center gap-3">
        <Image
          src="/conyet-logo.jpg"
          alt=""
          width={40}
          height={40}
          className="rounded-xl object-cover ring-1 ring-white/15"
        />
        <span className="font-heading text-lg font-bold text-white">
          Conyet <span className="text-brand">CMS</span>
        </span>
      </Link>

      <h2 className="relative z-10 max-w-sm font-heading text-3xl leading-[1.15] font-bold tracking-tight text-balance text-white xl:text-4xl">
        The control room behind the Conyet storefront.
      </h2>

      <p className="relative z-10 text-xs text-white/50">
        &copy; <CurrentYear /> Conyet. Admin access only.
      </p>
    </aside>
  );
}
