"use client";

import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  Download,
  FileJson,
  FileSpreadsheet,
  FileText,
  Table2,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  getDownloadUrl,
  getSessionDetail,
  type Recommendation,
  type SessionDetail,
} from "@/src/lib/cleanset-api";
import { ProductRouteNav, ProductSidebar } from "./product-navigation";
import { TableScrollArea } from "./table-scroll-area";

function formatNumber(value: number | undefined) {
  return new Intl.NumberFormat("en").format(value ?? 0);
}

function formatDate(value: string | undefined) {
  if (!value) {
    return "-";
  }
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

export function ProjectDetailWorkspace({ projectId }: { projectId: string }) {
  const [session, setSession] = useState<SessionDetail | null>(null);
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let cancelled = false;
    getSessionDetail(projectId)
      .then((payload) => {
        if (!cancelled) {
          setSession(payload);
          setStatus("ready");
        }
      })
      .catch(() => {
        if (!cancelled) {
          setStatus("error");
        }
      });
    return () => {
      cancelled = true;
    };
  }, [projectId]);

  const profile = session?.cleaned_profile ?? session?.profile;
  const result = session?.cleaning_result;
  const recommendationByColumn = useMemo(() => {
    const recommendations = session?.recommendations?.recommendations ?? [];
    return new Map(recommendations.map((item: Recommendation) => [item.column, item]));
  }, [session?.recommendations?.recommendations]);
  const rows = result?.cleaned_preview.rows ?? profile?.preview.rows ?? [];
  const columns = result?.cleaned_preview.columns ?? profile?.preview.columns ?? [];
  const metrics = [
    ["Health Score", `${profile?.summary.health_score ?? 0}%`],
    ["Rows", formatNumber(profile?.summary.rows)],
    ["Columns", formatNumber(profile?.summary.columns)],
    ["Missing Values", formatNumber(profile?.summary.total_missing)],
  ];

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
          active="history"
          footerTitle="Stored project"
          footerText="This detail view reads profile, recommendations, result, and export links from backend storage."
        />

        <section className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200/80 bg-white/60 px-5 backdrop-blur-md sm:px-8">
            <div>
              <h2 className="mb-0.5 text-[11px] font-bold uppercase tracking-widest text-gray-400">
                Project Detail
              </h2>
              <p className="text-[13px] font-medium text-gray-600">
                Saved cleaning session: {projectId.slice(0, 12)}
              </p>
            </div>
            <Link
              href="/history"
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2 text-[13px] font-bold text-gray-700 shadow-sm transition-colors hover:bg-gray-50"
            >
              <ArrowLeft className="h-4 w-4" />
              Back to History
            </Link>
          </header>
          <ProductRouteNav active="history" />

          {status === "error" ? (
            <div className="mx-auto w-full max-w-[1440px] px-5 py-8 sm:px-8 lg:px-10">
              <div className="flex items-center gap-3 rounded-[1.25rem] border border-amber-100 bg-amber-50 p-5 text-[13px] font-bold text-amber-800">
                <AlertCircle className="h-4 w-4" />
                Project not found in the active backend storage.
              </div>
            </div>
          ) : (
            <div className="mx-auto grid w-full max-w-[1440px] flex-1 gap-6 overflow-y-auto px-5 py-6 sm:px-8 lg:grid-cols-[1fr_360px] lg:px-10">
              <div className="flex min-w-0 flex-col gap-6">
                <section className="rounded-[1.5rem] border border-gray-200/80 bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <p className="text-[13px] font-bold text-gray-500">
                        {session ? formatDate(session.uploaded_at) : "Loading session"}
                      </p>
                      <h1 className="mt-2 break-words text-3xl font-extrabold tracking-tight text-black">
                        {session?.filename ?? "Loading project..."}
                      </h1>
                      <p className="mt-3 max-w-2xl text-[14px] font-medium leading-relaxed text-gray-500">
                        Final cleaning report with selected methods, before-after metrics, risk
                        warnings, and export files from the backend result.
                      </p>
                    </div>
                    <span className="inline-flex w-fit items-center gap-1.5 rounded-lg border border-emerald-100 bg-emerald-50 px-3 py-1.5 text-[12px] font-bold text-emerald-700">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {session?.has_cleaning_result ? "Completed" : "Profiled"}
                    </span>
                  </div>

                  <div className="mt-6 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
                    {metrics.map(([label, value]) => (
                      <div
                        key={label}
                        className="rounded-xl border border-gray-100 bg-gray-50/60 p-4"
                      >
                        <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400">
                          {label}
                        </p>
                        <p className="mt-2 text-2xl font-extrabold tracking-tight text-black">
                          {value}
                        </p>
                      </div>
                    ))}
                  </div>
                </section>

                <section className="overflow-hidden rounded-[1.5rem] border border-gray-200/80 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                  <div className="border-b border-gray-200/70 bg-[#F8FAFC] px-6 py-4">
                    <div className="flex items-center gap-2 text-[13px] font-bold text-gray-900">
                      <ClipboardList className="h-4 w-4 text-gray-500" />
                      Selected cleaning methods
                    </div>
                  </div>
                  {result ? (
                    <TableScrollArea totalRows={result.cleaning_log.length}>
                      <table className="w-full min-w-[980px] border-collapse text-left">
                        <thead className="border-b border-gray-200 bg-white text-[11px] uppercase tracking-widest text-gray-400">
                          <tr>
                            {["Column", "Method", "Impact", "Reason", "Risk Warning"].map(
                              (heading) => (
                                <th key={heading} className="px-6 py-5 font-bold">
                                  {heading}
                                </th>
                              ),
                            )}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                          {result.cleaning_log.map((log) => {
                            const recommendation = recommendationByColumn.get(log.column);
                            return (
                              <tr key={`${log.column}-${log.method}`} className="bg-white hover:bg-gray-50/70">
                                <td className="px-6 py-5 text-[13px] font-bold text-black">
                                  {log.column}
                                </td>
                                <td className="px-6 py-5">
                                  <span className="rounded-lg bg-black px-2.5 py-1.5 text-[12px] font-bold text-white">
                                    {log.method}
                                  </span>
                                </td>
                                <td className="px-6 py-5 text-[13px] font-bold text-gray-700">
                                  {log.cells_filled
                                    ? `${log.cells_filled} cells`
                                    : log.rows_removed
                                      ? `${log.rows_removed} rows`
                                      : log.columns_removed
                                        ? `${log.columns_removed} column`
                                        : "No change"}
                                </td>
                                <td className="max-w-[260px] px-6 py-5 text-[13px] font-medium leading-relaxed text-gray-600">
                                  {recommendation?.reason ?? log.message}
                                </td>
                                <td className="max-w-[260px] px-6 py-5">
                                  <span className="inline-flex items-center gap-1.5 rounded-md border border-amber-100 bg-amber-50 px-2.5 py-1 text-[11px] font-bold text-amber-700">
                                    <AlertTriangle className="h-3 w-3" />
                                    {recommendation?.risk_warning ?? "Review cleaning impact."}
                                  </span>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </TableScrollArea>
                  ) : (
                    <div className="px-6 py-8 text-[13px] font-medium text-gray-500">
                      Cleaning has not been applied for this session yet.
                    </div>
                  )}
                </section>

                <section className="overflow-hidden rounded-[1.5rem] border border-gray-200/80 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                  <div className="border-b border-gray-200/70 bg-[#F8FAFC] px-6 py-4">
                    <div className="flex items-center gap-2 text-[13px] font-bold text-gray-900">
                      <Table2 className="h-4 w-4 text-gray-500" />
                      Dataset preview
                    </div>
                  </div>
                  <TableScrollArea totalRows={rows.length}>
                    <table className="w-full min-w-[760px] border-collapse text-left">
                      <thead className="border-b border-gray-200 bg-white text-[11px] uppercase tracking-widest text-gray-400">
                        <tr>
                          {columns.map((heading) => (
                            <th key={heading} className="px-6 py-5 font-bold">
                              {heading}
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {rows.map((row, rowIndex) => (
                          <tr key={rowIndex} className="bg-white hover:bg-gray-50/70">
                            {columns.map((column) => (
                              <td
                                key={`${rowIndex}-${column}`}
                                className="px-6 py-5 text-[13px] font-medium text-gray-700"
                              >
                                {/* truncate on an inner block is reliable; on a
                                    table-cell in auto layout max-width is only a hint. */}
                                <div className="max-w-[220px] truncate">
                                  {String(row[column] ?? "")}
                                </div>
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </TableScrollArea>
                </section>
              </div>

              <aside className="flex min-w-0 flex-col gap-5">
                <section className="rounded-[1.5rem] border border-gray-200/80 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                  <h2 className="mb-4 text-[14px] font-extrabold text-black">Export files</h2>
                  <div className="space-y-3">
                    {[
                      [FileSpreadsheet, "cleaned_dataset.csv", "csv"],
                      [FileText, "cleaning_report.txt", "report"],
                      [FileText, "cleaning_report.pdf", "pdf"],
                      [FileJson, "cleaning_log.json", "log"],
                    ].map(([Icon, label, kind]) => {
                      const TypedIcon = Icon as typeof FileSpreadsheet;
                      return session?.has_cleaning_result ? (
                        <a
                          key={label as string}
                          href={getDownloadUrl(projectId, kind as "csv" | "report" | "pdf" | "log")}
                          className="flex items-center justify-between gap-3 rounded-xl border border-gray-100 bg-gray-50/60 p-3 hover:bg-gray-100"
                        >
                          <span className="flex min-w-0 items-center gap-3">
                            <TypedIcon className="h-4 w-4 shrink-0 text-gray-500" />
                            <span className="truncate text-[13px] font-bold text-gray-800">
                              {label as string}
                            </span>
                          </span>
                          <Download className="h-4 w-4 shrink-0 text-gray-400" />
                        </a>
                      ) : (
                        <div
                          key={label as string}
                          className="flex items-center gap-3 rounded-xl border border-gray-100 bg-gray-50/60 p-3 text-[13px] font-bold text-gray-400"
                        >
                          <TypedIcon className="h-4 w-4 text-gray-400" />
                          {label as string}
                        </div>
                      );
                    })}
                  </div>
                </section>

                <section className="rounded-[1.5rem] border border-gray-200/80 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
                  <h2 className="text-[14px] font-extrabold text-black">Before / after</h2>
                  <div className="mt-4 space-y-3">
                    {result ? (
                      Object.entries(result.before_after_metrics).map(([key, value]) => (
                        <div
                          key={key}
                          className="rounded-xl border border-gray-100 bg-gray-50/60 p-3"
                        >
                          <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400">
                            {key.replaceAll("_", " ")}
                          </p>
                          <p className="mt-2 text-[15px] font-extrabold text-black">
                            {value.before} {"->"} {value.after}
                          </p>
                        </div>
                      ))
                    ) : (
                      <p className="text-[13px] font-medium leading-relaxed text-gray-500">
                        Apply cleaning to generate before-after metrics.
                      </p>
                    )}
                  </div>
                </section>
              </aside>
            </div>
          )}
        </section>
      </div>
    </main>
  );
}
