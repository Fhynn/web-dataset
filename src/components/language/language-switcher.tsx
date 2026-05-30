"use client";

import { Languages } from "lucide-react";
import { languageNames, Language } from "@/src/lib/i18n";
import { useLanguage } from "./language-provider";

type LanguageSwitcherProps = {
  compact?: boolean;
  className?: string;
};

export function LanguageSwitcher({ compact = false, className = "" }: LanguageSwitcherProps) {
  const { language, setLanguage, toggleLanguage } = useLanguage();
  const nextLanguage = language === "en" ? "id" : "en";

  if (compact) {
    return (
      <button
        type="button"
        data-no-translate
        onClick={toggleLanguage}
        title={`Switch to ${languageNames[nextLanguage]}`}
        aria-label={`Switch to ${languageNames[nextLanguage]}`}
        className={`inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-full border border-gray-200 bg-white px-3 text-[12px] font-extrabold text-gray-800 shadow-sm transition-colors hover:bg-gray-50 ${className}`}
      >
        <Languages className="h-3.5 w-3.5 text-gray-500" />
        {nextLanguage.toUpperCase()}
      </button>
    );
  }

  return (
    <div
      data-no-translate
      className={`inline-flex w-full items-center justify-between gap-2 rounded-xl border border-gray-200 bg-gray-50 p-1 shadow-sm ${className}`}
    >
      <div className="flex min-w-0 items-center gap-2 px-2 text-[12px] font-bold text-gray-600">
        <Languages className="h-4 w-4 shrink-0 text-gray-500" />
        <span className="truncate">Language</span>
      </div>
      <div className="flex shrink-0 rounded-lg bg-white p-0.5">
        {(["en", "id"] as Language[]).map((item) => {
          const active = item === language;

          return (
            <button
              key={item}
              type="button"
              onClick={() => setLanguage(item)}
              className={`h-7 rounded-md px-2.5 text-[11px] font-extrabold transition-colors ${
                active ? "bg-black text-white" : "text-gray-500 hover:bg-gray-50 hover:text-black"
              }`}
            >
              {item.toUpperCase()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

