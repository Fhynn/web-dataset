import {
  ArrowRight,
  Bell,
  CheckCircle2,
  Download,
  FileText,
  KeyRound,
  Lock,
  Settings2,
  WandSparkles,
} from "lucide-react";
import Link from "next/link";
import { ProductRouteNav, ProductSidebar } from "./product-navigation";

const preferenceGroups = [
  {
    title: "Workspace Defaults",
    description: "Control the first-pass behavior for profiling and recommendations.",
    icon: Settings2,
    items: [
      ["Auto-detect ID columns", "Enabled"],
      ["Auto-detect target columns", "Enabled"],
      ["Flag high missing values", "Above 30%"],
      ["Default risk view", "Show all warnings"],
    ],
  },
  {
    title: "AI Recommendation",
    description: "Gemini should assist with method suggestions without seeing raw CSV rows.",
    icon: WandSparkles,
    items: [
      ["AI provider", "Gemini"],
      ["Raw dataset sharing", "Disabled"],
      ["Summary-only prompts", "Enabled"],
      ["Confidence threshold", "75% minimum"],
    ],
  },
  {
    title: "Export Settings",
    description: "Choose which files are prepared after cleaning is applied.",
    icon: Download,
    items: [
      ["Cleaned CSV", "Always include"],
      ["Cleaning report TXT", "Always include"],
      ["Cleaning log JSON", "Always include"],
      ["PDF report", "Later"],
    ],
  },
];

const privacyItems = [
  "Firebase-backed session storage for production",
  "No login required for the upload workflow",
  "Dataset summaries can be sent to Gemini",
  "Raw CSV rows stay out of AI prompts",
];

export function SettingsWorkspace() {
  return (
    <main className="relative min-h-screen overflow-hidden bg-[#FAFAFA] font-sans text-gray-900">
      <div
        className="pointer-events-none absolute inset-0 z-0 opacity-[0.03]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #000 1px, transparent 1px), linear-gradient(to bottom, #000 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      <div className="relative z-10 flex min-h-screen">
        <ProductSidebar
          active="settings"
          footerTitle="Production defaults"
          footerText="Backend status, storage, and Gemini provider are controlled through deployment environment variables."
        />

        <section className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200/80 bg-white/60 px-5 backdrop-blur-md sm:px-8">
            <div>
              <h2 className="mb-0.5 text-[11px] font-bold uppercase tracking-widest text-gray-400">
                Settings
              </h2>
              <p className="text-[13px] font-medium text-gray-600">
                Configure safe defaults for profiling, recommendations, and exports.
              </p>
            </div>
            <Link
              href="/workspace"
              className="inline-flex items-center gap-2 rounded-lg bg-black px-4 py-2 text-[13px] font-bold text-white shadow-sm transition-colors hover:bg-gray-800 active:scale-95"
            >
              New Cleaning
              <ArrowRight className="h-4 w-4" />
            </Link>
          </header>
          <ProductRouteNav active="settings" />

          <div className="mx-auto grid w-full max-w-[1440px] flex-1 gap-6 overflow-y-auto px-5 py-6 sm:px-8 lg:grid-cols-[1fr_360px] lg:px-10">
            <div className="flex min-w-0 flex-col gap-6">
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-black">
                  Workspace settings
                </h1>
                <p className="mt-3 max-w-2xl text-[14px] font-medium leading-relaxed text-gray-500">
                  Set practical defaults for the CleanSet AI workflow. The UI mirrors how these
                  preferences can behave once persistence is added.
                </p>
              </div>

              <div className="grid gap-4">
                {preferenceGroups.map(({ title, description, icon: Icon, items }) => (
                  <section
                    key={title}
                    className="overflow-hidden rounded-[1.5rem] border border-gray-200/80 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)]"
                  >
                    <div className="border-b border-gray-200/70 bg-[#F8FAFC] px-6 py-4">
                      <div className="flex items-start gap-3">
                        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white shadow-sm">
                          <Icon className="h-5 w-5 text-gray-700" />
                        </div>
                        <div>
                          <h2 className="text-[15px] font-extrabold tracking-tight text-black">
                            {title}
                          </h2>
                          <p className="mt-1 text-[13px] font-medium leading-relaxed text-gray-500">
                            {description}
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="divide-y divide-gray-100">
                      {items.map(([label, value]) => (
                        <div
                          key={label}
                          className="flex flex-col gap-3 px-6 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <span className="text-[13px] font-bold text-gray-900">{label}</span>
                          <span className="w-fit rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-[12px] font-bold text-gray-600">
                            {value}
                          </span>
                        </div>
                      ))}
                    </div>
                  </section>
                ))}
              </div>
            </div>

            <aside className="flex min-w-0 flex-col gap-5">
              <section className="rounded-[1.5rem] border border-gray-200/80 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                <div className="flex items-center justify-between gap-4">
                  <div>
                    <h2 className="text-[14px] font-extrabold text-black">Privacy checklist</h2>
                    <p className="mt-1 text-[12px] font-medium text-gray-500">
                      Safe production defaults
                    </p>
                  </div>
                  <Lock className="h-5 w-5 text-gray-400" />
                </div>

                <div className="mt-5 flex flex-col gap-3">
                  {privacyItems.map((item) => (
                    <div key={item} className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      <span className="text-[13px] font-medium leading-relaxed text-gray-600">
                        {item}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-[1.5rem] border border-gray-200/80 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                <h2 className="mb-4 text-[14px] font-extrabold text-black">Notifications</h2>
                <div className="space-y-3">
                  {[
                    [Bell, "Cleaning complete", "In-app only"],
                    [FileText, "Report generated", "In-app only"],
                    [KeyRound, "Account security", "Later with auth"],
                  ].map(([Icon, label, value]) => {
                    const TypedIcon = Icon as typeof Bell;
                    return (
                      <div
                        key={label as string}
                        className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50/60 p-3"
                      >
                        <div className="flex items-center gap-3">
                          <TypedIcon className="h-4 w-4 text-gray-500" />
                          <span className="text-[13px] font-bold text-gray-800">
                            {label as string}
                          </span>
                        </div>
                        <span className="text-[12px] font-bold text-gray-500">
                          {value as string}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </section>
            </aside>
          </div>
        </section>
      </div>
    </main>
  );
}
