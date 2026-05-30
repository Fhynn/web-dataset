import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Database,
  FileText,
  Shield,
  Table2,
} from "lucide-react";
import Link from "next/link";
import { ProductRouteNav, ProductSidebar } from "./product-navigation";
import { TableScrollArea } from "./table-scroll-area";

const workflow = [
  ["1", "Upload Dataset", "Validate CSV format, size, and header row before profiling."],
  ["2", "Profile Dataset", "Detect missing values, duplicates, data types, ID flags, target flags, and risks."],
  ["3", "AI Recommendations", "Generate method suggestions from dataset summary only, not raw CSV rows."],
  ["4", "Apply Cleaning", "Let user accept, override, or skip each cleaning method before applying changes."],
  ["5", "Export Result", "Prepare cleaned CSV, report, and structured cleaning log."],
];

const methods = [
  ["Mean", "Numeric", "Stable numeric distributions", "Avoid when outliers are present"],
  ["Median", "Numeric", "Skewed values or outliers", "May hide distribution shape"],
  ["Mode", "Categorical", "Low missing categorical fields", "Can overrepresent common class"],
  ["Unknown", "Categorical", "Missing category should stay explicit", "Can add artificial category"],
  ["Forward Fill", "Date / sequence", "Ordered time-like rows", "Unsafe if row order is not meaningful"],
  ["Drop Rows", "Any", "Target labels or small missing count", "Can reduce dataset size"],
  ["Drop Column", "Any", "Very high missing rate", "May remove useful signal"],
  ["Skip", "ID / protected", "Identifier columns and sensitive columns", "Leaves original issue unchanged"],
];

const warnings = [
  "Do not impute target labels automatically.",
  "Do not impute ID columns or use them as predictive features.",
  "High missing percentages need human review before cleaning.",
  "Dropping rows from small datasets can bias analysis.",
  "Mean imputation can be unstable when numeric outliers exist.",
  "Raw CSV rows should not be sent to AI recommendation prompts.",
];

export function DocsWorkspace() {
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
          active="docs"
          footerTitle="Documentation UI"
          footerText="Static product documentation for the frontend prototype."
        />

        <section className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200/80 bg-white/60 px-5 backdrop-blur-md sm:px-8">
            <div>
              <h2 className="mb-0.5 text-[11px] font-bold uppercase tracking-widest text-gray-400">
                Docs
              </h2>
              <p className="text-[13px] font-medium text-gray-600">
                Understand the CleanSet AI workflow, cleaning methods, and risk rules.
              </p>
            </div>
            <Link
              href="/workspace"
              className="inline-flex items-center gap-2 rounded-lg bg-black px-4 py-2 text-[13px] font-bold text-white shadow-sm transition-colors hover:bg-gray-800 active:scale-95"
            >
              Start Cleaning
              <ArrowRight className="h-4 w-4" />
            </Link>
          </header>
          <ProductRouteNav active="docs" />

          <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-6 overflow-y-auto px-5 py-6 sm:px-8 lg:px-10">
            <section className="rounded-[1.5rem] border border-gray-200/80 bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
              <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-black text-white shadow-md">
                    <BookOpen className="h-5 w-5" />
                  </div>
                  <h1 className="text-3xl font-extrabold tracking-tight text-black">
                    CleanSet AI product guide
                  </h1>
                  <p className="mt-3 max-w-3xl text-[14px] font-medium leading-relaxed text-gray-500">
                    CleanSet AI helps users inspect CSV quality, understand missing value risk,
                    review AI-assisted method recommendations, and export a cleaner dataset with
                    a clear report.
                  </p>
                </div>
                <span className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-[12px] font-bold text-gray-600">
                  Frontend prototype
                </span>
              </div>
            </section>

            <section className="grid gap-5 xl:grid-cols-[1fr_380px]">
              <div className="overflow-hidden rounded-[1.5rem] border border-gray-200/80 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                <div className="border-b border-gray-200/70 bg-[#F8FAFC] px-6 py-4">
                  <div className="flex items-center gap-2 text-[13px] font-bold text-gray-900">
                    <Database className="h-4 w-4 text-gray-500" />
                    Main workflow
                  </div>
                </div>
                <div className="divide-y divide-gray-100">
                  {workflow.map(([step, title, description]) => (
                    <div key={step} className="grid gap-3 px-6 py-5 sm:grid-cols-[48px_220px_1fr]">
                      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-black text-[12px] font-bold text-white">
                        {step}
                      </div>
                      <h3 className="text-[14px] font-extrabold text-black">{title}</h3>
                      <p className="text-[13px] font-medium leading-relaxed text-gray-500">
                        {description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>

              <aside className="rounded-[1.5rem] border border-amber-100 bg-amber-50/70 p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                <h2 className="mb-4 flex items-center gap-2 text-[14px] font-extrabold text-amber-800">
                  <AlertTriangle className="h-4 w-4" />
                  Risk rules
                </h2>
                <div className="space-y-3">
                  {warnings.map((warning) => (
                    <div key={warning} className="flex items-start gap-3">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
                      <span className="text-[13px] font-medium leading-relaxed text-amber-700">
                        {warning}
                      </span>
                    </div>
                  ))}
                </div>
              </aside>
            </section>

            <section className="overflow-hidden rounded-[1.5rem] border border-gray-200/80 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
              <div className="border-b border-gray-200/70 bg-[#F8FAFC] px-6 py-4">
                <div className="flex items-center gap-2 text-[13px] font-bold text-gray-900">
                  <Table2 className="h-4 w-4 text-gray-500" />
                  Cleaning method reference
                </div>
              </div>

              <TableScrollArea totalRows={methods.length}>
                <table className="w-full min-w-[940px] border-collapse text-left">
                  <thead className="border-b border-gray-200 bg-white text-[11px] uppercase tracking-widest text-gray-400">
                    <tr>
                      {["Method", "Column Type", "Best Used For", "Risk"].map((heading) => (
                        <th key={heading} className="px-6 py-5 font-bold">
                          {heading}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {methods.map(([method, type, usage, risk]) => (
                      <tr key={method} className="bg-white hover:bg-gray-50/70">
                        <td className="px-6 py-5 text-[13px] font-bold text-black">{method}</td>
                        <td className="px-6 py-5 text-[13px] font-medium text-gray-600">{type}</td>
                        <td className="max-w-[280px] px-6 py-5 text-[13px] font-medium leading-relaxed text-gray-600">
                          {usage}
                        </td>
                        <td className="max-w-[280px] px-6 py-5">
                          <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-100 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                            <AlertTriangle className="h-3 w-3" />
                            {risk}
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScrollArea>
            </section>

            <section className="grid gap-4 md:grid-cols-3">
              {[
                [FileText, "Report-first export", "Every cleaning decision should be explainable in a report."],
                [Shield, "Privacy by default", "AI should receive summary data, not full raw CSV rows."],
                [Database, "User-controlled cleaning", "AI assists recommendations; users approve final methods."],
              ].map(([Icon, title, description]) => {
                const TypedIcon = Icon as typeof FileText;
                return (
                  <div
                    key={title as string}
                    className="rounded-[1.25rem] border border-gray-200/80 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.035)]"
                  >
                    <TypedIcon className="h-5 w-5 text-gray-500" />
                    <h3 className="mt-4 text-[15px] font-extrabold text-black">
                      {title as string}
                    </h3>
                    <p className="mt-2 text-[13px] font-medium leading-relaxed text-gray-500">
                      {description as string}
                    </p>
                  </div>
                );
              })}
            </section>
          </div>
        </section>
      </div>
    </main>
  );
}
