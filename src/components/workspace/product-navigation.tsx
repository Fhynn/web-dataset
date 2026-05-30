"use client";

import { CheckCircle2, ChevronRight, Shield, Sparkles } from "lucide-react";
import Link from "next/link";
import { LanguageSwitcher } from "@/src/components/language/language-switcher";

export type ProductNavKey =
  | "workspace"
  | "profile"
  | "recommendations"
  | "ask"
  | "cleaning"
  | "result"
  | "examples"
  | "docs"
  | "history"
  | "settings";

type ProductNavItem = {
  key: ProductNavKey;
  label: string;
  href: string;
};

const workspaceItems: ProductNavItem[] = [
  { key: "workspace", label: "Upload Dataset", href: "/workspace" },
  { key: "profile", label: "Profile Dataset", href: "/workspace/profile" },
  { key: "recommendations", label: "AI Recommendations", href: "/workspace/recommendations" },
  { key: "ask", label: "Ask Dataset", href: "/workspace/ask" },
  { key: "cleaning", label: "Apply Cleaning", href: "/workspace/cleaning" },
  { key: "result", label: "Export Result", href: "/workspace/result" },
];

const productItems: ProductNavItem[] = [
  { key: "examples", label: "Data Inputs", href: "/examples" },
  { key: "docs", label: "Docs", href: "/docs" },
  { key: "history", label: "History", href: "/history" },
  { key: "settings", label: "Settings", href: "/settings" },
];

const mobileItems = [...workspaceItems, ...productItems];

type ProductNavigationProps = {
  active: ProductNavKey;
  footerTitle?: string;
  footerText?: string;
};

export function ProductSidebar({
  active,
  footerTitle = "Connected workspace",
  footerText = "Use one navigation model across product pages, data inputs, docs, history, and settings.",
}: ProductNavigationProps) {
  return (
    <aside className="hidden w-[280px] shrink-0 flex-col justify-between border-r border-gray-200/80 bg-white p-6 shadow-[4px_0_24px_rgba(0,0,0,0.01)] lg:flex">
      <div>
        <Link href="/" className="mb-8 flex items-center gap-3">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-black shadow-md">
            <Sparkles className="h-4 w-4 text-white" />
          </div>
          <div>
            <h1 className="text-[16px] font-extrabold leading-none tracking-tight text-black">
              CleanSet AI
            </h1>
            <p className="mt-1 text-[12px] font-medium text-gray-500">
              Data cleaning workspace
            </p>
          </div>
        </Link>

        <nav className="space-y-5">
          <ProductNavGroup active={active} items={workspaceItems} title="Workspace flow" />
          <ProductNavGroup active={active} items={productItems} title="Product pages" />
        </nav>
      </div>

      <div className="space-y-3">
        <LanguageSwitcher />
        <div className="rounded-xl border border-emerald-100 bg-white p-4 shadow-[0_2px_10px_rgba(0,0,0,0.02)]">
          <h4 className="mb-2 flex items-center gap-2 text-[13px] font-bold text-gray-900">
            <Shield className="h-4 w-4 text-emerald-500" />
            {footerTitle}
          </h4>
          <p className="text-[12px] font-medium leading-relaxed text-gray-500">{footerText}</p>
        </div>
      </div>
    </aside>
  );
}

function ProductNavGroup({
  active,
  items,
  title,
}: {
  active: ProductNavKey;
  items: ProductNavItem[];
  title: string;
}) {
  const activeIndex = items.findIndex((item) => item.key === active);
  const canShowProgress = title === "Workspace flow" && activeIndex > -1;

  return (
    <div>
      <p className="mb-2 px-3 text-[11px] font-bold uppercase tracking-widest text-gray-400">
        {title}
      </p>
      <div className="flex flex-col gap-1">
        {items.map((item, index) => {
          const isActive = item.key === active;
          const isDone = canShowProgress && index < activeIndex;

          return (
            <Link
              key={item.key}
              href={item.href}
              className={`flex items-center gap-2 rounded-xl px-3 py-2.5 text-[13px] font-bold transition-colors ${
                isActive
                  ? "border border-gray-100 bg-gray-50 text-black shadow-sm"
                  : isDone
                    ? "border border-emerald-100 bg-emerald-50 text-emerald-700"
                  : "text-gray-500 hover:bg-gray-50 hover:text-black"
              }`}
            >
              {isDone ? <CheckCircle2 className="h-3.5 w-3.5 shrink-0" /> : null}
              {item.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}

export function ProductRouteNav({ active }: { active: ProductNavKey }) {
  const activeWorkspaceIndex = workspaceItems.findIndex((item) => item.key === active);

  return (
    <div className="shrink-0 border-b border-gray-200/80 bg-white/80 px-5 py-3 backdrop-blur-md sm:px-8 lg:hidden">
      <div className="max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex min-w-max items-center gap-2">
          <LanguageSwitcher compact className="mr-1" />
          {mobileItems.map((item, index) => {
            const isActive = item.key === active;
            const workspaceIndex = workspaceItems.findIndex(
              (workspaceItem) => workspaceItem.key === item.key,
            );
            const isDone =
              activeWorkspaceIndex > -1 &&
              workspaceIndex > -1 &&
              workspaceIndex < activeWorkspaceIndex;

            return (
              <div key={item.key} className="flex items-center gap-2">
                <Link
                  href={item.href}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-bold transition-colors ${
                    isActive
                      ? "bg-black text-white"
                      : isDone
                        ? "border border-emerald-100 bg-emerald-50 text-emerald-700"
                      : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {isActive || isDone ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
                  {item.label}
                </Link>
                {index < mobileItems.length - 1 ? (
                  <ChevronRight className="h-4 w-4 text-gray-300" />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
