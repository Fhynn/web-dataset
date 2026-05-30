import {
  ArrowLeft,
  Database,
  FileWarning,
  Search,
  Shield,
  Sparkles,
} from "lucide-react";
import Link from "next/link";

const helpfulLinks = [
  ["Start Cleaning", "/workspace"],
  ["Dataset Profile", "/workspace/profile"],
  ["Recommendations", "/workspace/recommendations"],
  ["Docs", "/docs"],
];

export default function NotFound() {
  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-[#FAFAFA] px-5 py-10 font-sans text-gray-900">
      <div
        className="pointer-events-none absolute inset-0 z-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #000 1px, transparent 1px), linear-gradient(to bottom, #000 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      <section className="relative z-10 w-full max-w-4xl overflow-hidden rounded-[1.5rem] border border-gray-200/80 bg-white shadow-[0_24px_80px_rgba(0,0,0,0.08)]">
        <div className="border-b border-gray-200/70 bg-[#F8FAFC] px-6 py-4">
          <Link href="/" className="flex w-fit items-center gap-3">
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-black shadow-md">
              <Sparkles className="h-4 w-4 text-white" />
            </div>
            <div>
              <h1 className="text-[15px] font-extrabold leading-none tracking-tight text-black">
                CleanSet AI
              </h1>
              <p className="mt-1 text-[12px] font-medium text-gray-500">
                Data cleaning workspace
              </p>
            </div>
          </Link>
        </div>

        <div className="grid gap-0 lg:grid-cols-[1fr_320px]">
          <div className="p-6 sm:p-8 lg:p-10">
            <div className="mb-6 flex h-12 w-12 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
              <FileWarning className="h-6 w-6" />
            </div>
            <p className="text-[12px] font-bold uppercase tracking-[0.22em] text-gray-400">
              404 Not Found
            </p>
            <h2 className="mt-3 max-w-2xl text-4xl font-extrabold tracking-tight text-black">
              This dataset workspace page does not exist
            </h2>
            <p className="mt-4 max-w-2xl text-[15px] font-medium leading-7 text-gray-500">
              The route may be incomplete, renamed, or not part of the current frontend
              prototype. Use the workspace links below to continue the cleaning flow.
            </p>

            <div className="mt-7 flex flex-col gap-2 sm:flex-row">
              <Link
                href="/workspace"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-black px-4 py-2.5 text-[13px] font-bold text-white shadow-sm transition-colors hover:bg-gray-800"
              >
                <ArrowLeft className="h-4 w-4" />
                Back to Workspace
              </Link>
              <Link
                href="/docs"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-[13px] font-bold text-gray-700 shadow-sm hover:bg-gray-50"
              >
                Open Docs
              </Link>
            </div>
          </div>

          <aside className="border-t border-gray-200 bg-[#F8FAFC] p-6 lg:border-l lg:border-t-0">
            <div className="mb-5 flex items-center justify-between gap-4">
              <div>
                <h3 className="text-[14px] font-extrabold text-black">Useful routes</h3>
                <p className="mt-1 text-[12px] font-medium text-gray-500">
                  Continue from a valid screen
                </p>
              </div>
              <Search className="h-5 w-5 text-gray-400" />
            </div>

            <div className="space-y-2">
              {helpfulLinks.map(([label, href]) => (
                <Link
                  key={href}
                  href={href}
                  className="flex items-center justify-between rounded-xl border border-gray-200 bg-white px-4 py-3 text-[13px] font-bold text-gray-700 shadow-sm transition-colors hover:bg-gray-50"
                >
                  {label}
                  <Database className="h-4 w-4 text-gray-400" />
                </Link>
              ))}
            </div>

            <div className="mt-5 rounded-xl border border-emerald-100 bg-white p-4">
              <h4 className="mb-2 flex items-center gap-2 text-[13px] font-bold text-gray-900">
                <Shield className="h-4 w-4 text-emerald-500" />
                Prototype scope
              </h4>
              <p className="text-[12px] font-medium leading-relaxed text-gray-500">
                This app currently focuses on frontend UI screens. Backend routes are not added
                yet.
              </p>
            </div>
          </aside>
        </div>
      </section>
    </main>
  );
}
