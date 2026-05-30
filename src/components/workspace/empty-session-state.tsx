"use client";

import { ArrowRight, FileSpreadsheet } from "lucide-react";
import Link from "next/link";
import {
  ProductRouteNav,
  ProductSidebar,
  type ProductNavKey,
} from "./product-navigation";

type EmptySessionStateProps = {
  active: ProductNavKey;
  title: string;
  description: string;
  stepLabel: string;
  footerTitle?: string;
  footerText?: string;
  actionHref?: string;
  actionLabel?: string;
};

export function EmptySessionState({
  active,
  title,
  description,
  stepLabel,
  footerTitle = "Upload required",
  footerText = "Workspace pages use a real backend session created from your uploaded CSV.",
  actionHref = "/workspace",
  actionLabel = "Upload CSV",
}: EmptySessionStateProps) {
  return (
    <div className="relative flex h-screen w-full overflow-hidden bg-[#FAFAFA] font-sans text-gray-900 selection:bg-blue-100 selection:text-blue-900">
      <div
        className="pointer-events-none absolute inset-0 z-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #000 1px, transparent 1px), linear-gradient(to bottom, #000 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      <ProductSidebar
        active={active}
        footerTitle={footerTitle}
        footerText={footerText}
      />

      <div className="relative z-10 flex h-full min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200/80 bg-white/60 px-5 backdrop-blur-md sm:px-8">
          <div>
            <h2 className="mb-0.5 text-[11px] font-bold uppercase tracking-widest text-gray-400">
              {stepLabel}
            </h2>
            <p className="text-[13px] font-medium text-gray-600">
              A backend dataset session is required for this page.
            </p>
          </div>
        </header>
        <ProductRouteNav active={active} />

        <main className="flex min-w-0 flex-1 items-center justify-center overflow-y-auto p-6 sm:p-8">
          <section className="w-full max-w-xl rounded-[1.5rem] border border-gray-200/80 bg-white p-8 text-center shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-black text-white shadow-md">
              <FileSpreadsheet className="h-7 w-7" strokeWidth={1.6} />
            </div>
            <h1 className="mt-6 text-2xl font-extrabold tracking-tight text-black">
              {title}
            </h1>
            <p className="mx-auto mt-3 max-w-md text-[14px] font-medium leading-relaxed text-gray-500">
              {description}
            </p>
            <Link
              href={actionHref}
              className="mt-6 inline-flex items-center justify-center gap-2 rounded-lg bg-black px-5 py-2.5 text-[13px] font-bold text-white transition-all hover:bg-gray-800 active:scale-95"
            >
              {actionLabel}
              <ArrowRight className="h-4 w-4" />
            </Link>
          </section>
        </main>
      </div>
    </div>
  );
}
