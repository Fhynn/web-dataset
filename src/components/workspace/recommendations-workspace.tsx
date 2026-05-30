"use client";

import {
  AlertTriangle,
  ArrowRight,
  Bot,
  CheckCircle2,
  FileWarning,
  Table2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { readDatasetSession, type StoredDatasetSession } from "@/src/lib/cleanset-session";
import { EmptySessionState } from "./empty-session-state";
import { ProductRouteNav, ProductSidebar } from "./product-navigation";
import { TableScrollArea } from "./table-scroll-area";

function formatConfidence(value: number) {
  return `${Math.round(value * 100)}%`;
}

function RiskBadge({ value }: { value: string }) {
  const isImportant = value.toLowerCase().includes("target") || value.toLowerCase().includes("id");

  return (
    <span
      className={`inline-flex max-w-[320px] items-start gap-1 rounded-md px-2 py-1 text-[11px] font-bold leading-relaxed ${
        isImportant
          ? "border border-amber-200 bg-amber-50 text-amber-700"
          : "border border-gray-200 bg-gray-50 text-gray-600"
      }`}
    >
      {isImportant ? <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" /> : null}
      {value}
    </span>
  );
}

function BackendRecommendationsView({ session }: { session: StoredDatasetSession }) {
  const payload = session.recommendations;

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
        active="recommendations"
        footerTitle="Summary only"
        footerText="Recommendations use backend summary fields instead of sending full raw CSV rows to AI."
      />

      <div className="relative z-10 flex h-full min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200/80 bg-white/60 px-5 backdrop-blur-md sm:px-8">
          <div>
            <h2 className="mb-0.5 text-[11px] font-bold uppercase tracking-widest text-gray-400">
              AI Recommendations
            </h2>
            <p className="text-[13px] font-medium text-gray-600">
              Step 3 of 5: review suggested cleaning methods per risky column.
            </p>
          </div>
          <Link
            href="/workspace/cleaning"
            className="inline-flex items-center gap-2 rounded-lg bg-black px-4 py-2 text-[13px] font-bold text-white shadow-sm transition-colors hover:bg-gray-800 active:scale-95"
          >
            Choose Methods
            <ArrowRight className="h-4 w-4" />
          </Link>
        </header>
        <ProductRouteNav active="recommendations" />

        <div className="flex min-w-0 flex-1 overflow-hidden">
          <main className="flex min-w-0 flex-1 flex-col overflow-y-auto p-6 sm:p-8 lg:p-10">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="mb-1 text-[14px] font-bold text-gray-900">Recommendation Table</h3>
                <h2 className="mb-3 break-words text-3xl font-extrabold tracking-tight text-black">
                  Cleaning plan for {session.filename}
                </h2>
                <p className="max-w-2xl text-[14px] font-medium leading-relaxed text-gray-500">
                  Backend generated method recommendations with confidence, reasons, risk warnings,
                  and alternatives. Gemini is used when configured; otherwise the backend rule
                  engine produces the same structured response.
                </p>
              </div>
              <div className="flex w-fit items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-[12px] font-bold text-gray-600 shadow-sm">
                <Bot className="h-3.5 w-3.5" />
                {payload.ai_available ? "Gemini response" : "Rule engine"}
              </div>
            </div>

            <div className="mb-6 grid gap-3 lg:grid-cols-3">
              {[
                ["Summary payload", "Ready", "Column names, types, missing rates, unique counts, and risk flags only."],
                ["Recommendation source", payload.generated_by, payload.ai_available ? "AI output validated by backend." : "Backend rules generated this response."],
                ["Columns reviewed", String(payload.recommendations.length), "Only risky or decision-worthy columns are listed."],
              ].map(([title, value, detail]) => (
                <section key={title} className="rounded-[1.25rem] border border-gray-200/80 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.035)]">
                  <p className="text-[12px] font-bold uppercase tracking-widest text-gray-400">
                    {title}
                  </p>
                  <h3 className="mt-3 break-words text-xl font-extrabold tracking-tight text-black">
                    {value}
                  </h3>
                  <p className="mt-3 text-[13px] font-medium leading-relaxed text-gray-500">
                    {detail}
                  </p>
                </section>
              ))}
            </div>

            <div className="mb-6 grid gap-4 xl:grid-cols-[1fr_0.9fr]">
              <section className="rounded-[1.5rem] border border-gray-200/80 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                <h3 className="text-[14px] font-bold text-gray-900">Dataset Understanding</h3>
                <p className="mt-2 break-words text-[13px] font-medium leading-relaxed text-gray-500">
                  {payload.dataset_understanding}
                </p>
                <div className="mt-4 grid gap-2 sm:grid-cols-2">
                  {payload.cleaning_plan.slice(0, 6).map((item) => (
                    <div key={item} className="flex items-start gap-2 rounded-xl bg-gray-50 px-3 py-2">
                      <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                      <span className="break-words text-[12px] font-medium leading-relaxed text-gray-600">
                        {item}
                      </span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-[1.5rem] border border-amber-100 bg-amber-50/80 p-5 shadow-[0_8px_30px_rgb(0,0,0,0.03)]">
                <h3 className="mb-3 flex items-center gap-2 text-[14px] font-bold text-amber-800">
                  <FileWarning className="h-4 w-4" />
                  Risk warnings
                </h3>
                <div className="space-y-2">
                  {payload.risk_warnings.map((warning) => (
                    <p key={warning} className="break-words rounded-xl border border-amber-200/70 bg-white/70 p-3 text-[13px] font-medium leading-relaxed text-amber-700">
                      {warning}
                    </p>
                  ))}
                </div>
              </section>
            </div>

            <div className="overflow-hidden rounded-[1.5rem] border border-gray-200/80 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
              <div className="border-b border-gray-200/70 bg-[#F8FAFC] px-6 py-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-[13px] font-bold text-gray-900">
                    <Table2 className="h-4 w-4 text-gray-500" />
                    {payload.recommendations.length} columns need decisions
                  </div>
                  <span className="rounded-md border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-bold text-gray-500">
                    Backend output
                  </span>
                </div>
              </div>

              <TableScrollArea
                totalRows={payload.recommendations.length}
                pageSize={4}
                pageSizeOptions={[4, 8, 12, 20, 50]}
              >
                <table className="w-full min-w-[1180px] border-collapse text-left">
                  <thead className="border-b border-gray-200 bg-white text-[11px] uppercase tracking-widest text-gray-400">
                    <tr>
                      {[
                        "Column",
                        "Type",
                        "Problem",
                        "AI Recommendation",
                        "Confidence",
                        "Reason",
                        "Risk Warning",
                        "Alternative",
                      ].map((heading) => (
                        <th key={heading} className="px-6 py-5 font-bold">{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {payload.recommendations.map((item) => (
                      <tr key={item.column} className="bg-white align-top hover:bg-gray-50/70">
                        <td className="px-6 py-5 text-[13px] font-bold text-black">{item.column}</td>
                        <td className="px-6 py-5 text-[13px] font-medium text-gray-600">{item.type}</td>
                        <td className="max-w-[260px] break-words px-6 py-5 text-[13px] font-medium leading-relaxed text-gray-600">{item.problem}</td>
                        <td className="px-6 py-5">
                          <span className="rounded-lg bg-black px-2.5 py-1.5 text-[12px] font-bold text-white">
                            {item.recommended_method}
                          </span>
                        </td>
                        <td className="px-6 py-5 text-[13px] font-bold text-gray-900">
                          {formatConfidence(item.confidence)}
                        </td>
                        <td className="max-w-[320px] break-words px-6 py-5 text-[13px] font-medium leading-relaxed text-gray-600">{item.reason}</td>
                        <td className="px-6 py-5"><RiskBadge value={item.risk_warning} /></td>
                        <td className="px-6 py-5 text-[13px] font-bold text-gray-700">
                          {item.alternative_method}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </TableScrollArea>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

export function RecommendationsWorkspace() {
  const [session, setSession] = useState<StoredDatasetSession | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      setSession(readDatasetSession());
      setLoaded(true);
    }, 0);
    return () => window.clearTimeout(timeout);
  }, []);

  if (!loaded) return null;
  if (session) return <BackendRecommendationsView session={session} />;

  return (
    <EmptySessionState
      active="recommendations"
      stepLabel="AI Recommendations"
      title="Upload a CSV before recommendations"
      description="Recommendations are generated from the backend profile of your uploaded CSV. Upload a real file first so every method, confidence score, and warning is data-driven."
    />
  );
}
