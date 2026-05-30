import { Sparkles } from "lucide-react";
import Link from "next/link";
import { LanguageSwitcher } from "@/src/components/language/language-switcher";

const menuItems = [
  { label: "Workspace", href: "/workspace" },
  { label: "Profile", href: "/workspace/profile" },
  { label: "Data Inputs", href: "/examples" },
  { label: "Docs", href: "/docs" },
];

export function Navbar() {
  return (
    <header className="sticky top-0 z-50 border-b border-neutral-200/70 bg-white/82 backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-5 sm:px-6 lg:px-8">
        <Link href="/" className="flex items-center gap-3" aria-label="CleanSet AI home">
          <span className="relative grid size-9 place-items-center rounded-xl border border-neutral-200 bg-white shadow-sm">
            <span className="grid size-4 grid-cols-2 gap-0.5">
              <span className="rounded-[2px] bg-neutral-950" />
              <span className="rounded-[2px] bg-neutral-300" />
              <span className="rounded-[2px] bg-neutral-300" />
              <span className="rounded-[2px] bg-neutral-950" />
            </span>
            <Sparkles className="absolute -right-1 -top-1 size-3.5 fill-emerald-300 text-emerald-500" />
          </span>
          <span className="text-sm font-semibold tracking-tight text-neutral-950 sm:text-base">
            CleanSet AI
          </span>
        </Link>

        <div className="hidden items-center gap-8 text-sm font-medium text-neutral-600 md:flex">
          {menuItems.map((item) => (
            <Link key={item.label} href={item.href} className="transition-colors hover:text-neutral-950">
              {item.label}
            </Link>
          ))}
        </div>

        <div className="flex items-center gap-2">
          <LanguageSwitcher compact />
          <Link
            href="/workspace"
            className="inline-flex h-10 items-center rounded-full bg-neutral-950 px-4 text-sm font-medium text-white shadow-sm transition-colors hover:bg-neutral-800"
          >
            Start Cleaning
          </Link>
        </div>
      </nav>
    </header>
  );
}
