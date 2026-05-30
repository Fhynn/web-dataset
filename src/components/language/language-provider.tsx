"use client";

import { usePathname } from "next/navigation";
import {
  createContext,
  ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { Language, translations } from "@/src/lib/i18n";

type LanguageContextValue = {
  language: Language;
  setLanguage: (language: Language) => void;
  toggleLanguage: () => void;
};

const LanguageContext = createContext<LanguageContextValue | null>(null);
const storageKey = "cleanset-ai-language";
const translatableAttributes = ["placeholder", "title", "aria-label", "alt"] as const;

function normalizeText(value: string) {
  return value.replace(/\s+/g, " ").trim();
}

function shouldSkipNode(node: Node) {
  const parent = node.parentElement;
  if (!parent) return true;
  if (parent.closest("[data-no-translate]")) return true;

  const tag = parent.tagName;
  return ["SCRIPT", "STYLE", "NOSCRIPT", "SVG", "PATH", "CODE", "PRE"].includes(tag);
}

function translateValue(value: string, language: Language) {
  const normalized = normalizeText(value);
  if (!normalized) return value;

  const translated = translations[language][normalized];
  if (!translated) return value;

  const leading = value.match(/^\s*/)?.[0] ?? "";
  const trailing = value.match(/\s*$/)?.[0] ?? "";
  return `${leading}${translated}${trailing}`;
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const [language, setLanguageState] = useState<Language>("en");
  // For each node we remember both the source string we translated FROM and the
  // value we rendered TO. If the live value later differs from what we rendered,
  // React (or the user) replaced the text, so we re-capture it as a new source
  // instead of reverting it to a stale original.
  type TranslationState = { source: string; rendered: string };
  const textState = useRef<WeakMap<Text, TranslationState>>(new WeakMap());
  const attrState = useRef<
    WeakMap<Element, Partial<Record<(typeof translatableAttributes)[number], TranslationState>>>
  >(new WeakMap());

  const setLanguage = useCallback((nextLanguage: Language) => {
    setLanguageState(nextLanguage);
    window.localStorage.setItem(storageKey, nextLanguage);
  }, []);

  const toggleLanguage = useCallback(() => {
    setLanguage(language === "en" ? "id" : "en");
  }, [language, setLanguage]);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      const queryLanguage = new URLSearchParams(window.location.search).get("lang");
      if (queryLanguage === "en" || queryLanguage === "id") {
        setLanguageState(queryLanguage);
        window.localStorage.setItem(storageKey, queryLanguage);
        return;
      }

      const storedLanguage = window.localStorage.getItem(storageKey);
      if (storedLanguage === "en" || storedLanguage === "id") {
        setLanguageState(storedLanguage);
      }
    }, 0);

    return () => window.clearTimeout(timeout);
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;

    const applyTranslations = () => {
      const root = document.body;
      if (!root) return;

      const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
      let current = walker.nextNode();

      while (current) {
        const textNode = current as Text;
        if (!shouldSkipNode(textNode)) {
          const live = textNode.nodeValue ?? "";
          const previous = textState.current.get(textNode);
          // If the live text is still what we last rendered, the source is
          // unchanged (re-run only to apply a new language). Otherwise React
          // wrote fresh content, so treat the live text as the new source.
          const source = previous && live === previous.rendered ? previous.source : live;

          const translated = translateValue(source, language);
          textState.current.set(textNode, { source, rendered: translated });
          if (live !== translated) {
            textNode.nodeValue = translated;
          }
        }
        current = walker.nextNode();
      }

      document.querySelectorAll<HTMLElement>(translatableAttributes.map((attr) => `[${attr}]`).join(",")).forEach(
        (element) => {
          if (element.closest("[data-no-translate]")) return;

          const states = attrState.current.get(element) ?? {};
          translatableAttributes.forEach((attr) => {
            const live = element.getAttribute(attr);
            if (!live) return;

            const previous = states[attr];
            const source = previous && live === previous.rendered ? previous.source : live;

            const translated = translateValue(source, language);
            states[attr] = { source, rendered: translated };
            if (live !== translated) {
              element.setAttribute(attr, translated);
            }
          });
          attrState.current.set(element, states);
        },
      );
    };

    applyTranslations();

    let frameId: number | null = null;
    const scheduleTranslations = () => {
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
      frameId = window.requestAnimationFrame(applyTranslations);
    };

    const observer = new MutationObserver(scheduleTranslations);
    observer.observe(document.body, {
      attributes: true,
      attributeFilter: [...translatableAttributes],
      characterData: true,
      childList: true,
      subtree: true,
    });

    return () => {
      observer.disconnect();
      if (frameId !== null) {
        window.cancelAnimationFrame(frameId);
      }
    };
  }, [language, pathname]);

  const value = useMemo(
    () => ({
      language,
      setLanguage,
      toggleLanguage,
    }),
    [language, setLanguage, toggleLanguage],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return context;
}
