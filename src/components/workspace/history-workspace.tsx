"use client";

import {
  AlertCircle,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  Database,
  Download,
  FileSpreadsheet,
  Search,
} from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { getDownloadUrl, listSessions, type SessionSummary } from "@/src/lib/cleanset-api";
import { ProductRouteNav, ProductSidebar } from "./product-navigation";
import { TableScrollArea } from "./table-scroll-area";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    month: "short",
    day: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(value));
}

function formatNumber(value: number) {
  return new Intl.NumberFormat("en").format(value);
}

export function HistoryWorkspace() {
  const [sessions, setSessions] = useState<SessionSummary[]>([]);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<"loading" | "ready" | "error">("loading");

  useEffect(() => {
    let cancelled = false;
    listSessions()
      .then((payload) => {
        if (!cancelled) {
          setSessions(payload.sessions);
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
  }, []);

  const filteredSessions = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) {
      return sessions;
    }
    return sessions.filter((session) =>
      `${session.session_id} ${session.filename} ${session.status}`.toLowerCase().includes(needle),
    );
  }, [query, sessions]);

  const summary = useMemo(() => {
    const rowsCleaned = sessions.reduce((total, session) => total + session.rows, 0);
    const missingFixed = sessions.reduce(
      (total, session) => total + Math.max(0, session.missing_before - session.missing_after),
      0,
    );
    const reports = sessions.filter((session) => session.has_cleaning_result).length;
    return [
      ["Sessions", formatNumber(sessions.length)],
      ["Rows cleaned", formatNumber(rowsCleaned)],
      ["Missing fixed", formatNumber(missingFixed)],
      ["Reports", formatNumber(reports)],
    ];
  }, [sessions]);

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
          footerTitle="Production history"
          footerText="Sessions are loaded from Firestore while CSV and report files live in Firebase Storage."
        />

        <section className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200/80 bg-white/60 px-5 backdrop-blur-md sm:px-8">
            <div>
              <h2 className="mb-0.5 text-[11px] font-bold uppercase tracking-widest text-gray-400">
                History
              </h2>
              <p className="text-[13px] font-medium text-gray-600">
                Review previous cleaning sessions and download reports.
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
          <ProductRouteNav active="history" />

          <div className="mx-auto flex w-full max-w-[1440px] flex-1 flex-col gap-6 overflow-y-auto px-5 py-6 sm:px-8 lg:px-10">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <h1 className="text-3xl font-extrabold tracking-tight text-black">
                  Saved cleaning sessions
                </h1>
                <p className="mt-3 max-w-2xl text-[14px] font-medium leading-relaxed text-gray-500">
                  Track cleaned datasets, quality improvements, and generated reports from the
                  active backend store.
                </p>
              </div>
              <div className="flex h-11 w-full max-w-sm items-center gap-2 rounded-xl border border-gray-200 bg-white px-3 shadow-sm sm:w-[320px]">
                <Search className="h-4 w-4 text-gray-400" />
                <input
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search sessions..."
                  className="min-w-0 flex-1 bg-transparent text-[13px] font-medium text-gray-700 outline-none placeholder:text-gray-400"
                />
              </div>
            </div>

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              {summary.map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-[1.25rem] border border-gray-200/80 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.035)]"
                >
                  <p className="text-[12px] font-bold uppercase tracking-widest text-gray-400">
                    {label}
                  </p>
                  <p className="mt-3 text-3xl font-extrabold tracking-tight text-black">{value}</p>
                </div>
              ))}
            </div>

            <div className="overflow-hidden rounded-[1.5rem] border border-gray-200/80 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
              <div className="border-b border-gray-200/70 bg-[#F8FAFC] px-6 py-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-[13px] font-bold text-gray-900">
                    <Database className="h-4 w-4 text-gray-500" />
                    Session table
                  </div>
                  <span className="rounded-md border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-bold text-gray-500">
                    {status === "loading" ? "Loading" : `${filteredSessions.length} records`}
                  </span>
                </div>
              </div>

              {status === "error" ? (
                <div className="flex items-center gap-3 px-6 py-8 text-[13px] font-bold text-amber-700">
                  <AlertCircle className="h-4 w-4" />
                  Backend history is unavailable. Start the FastAPI service and refresh this page.
                </div>
              ) : filteredSessions.length === 0 && status === "ready" ? (
                <div className="px-6 py-10 text-[13px] font-medium text-gray-500">
                  No saved sessions yet. Upload and clean a CSV to populate production history.
                </div>
              ) : (
                <TableScrollArea totalRows={filteredSessions.length}>
                  <table className="w-full min-w-[1040px] border-collapse text-left">
                    <thead className="border-b border-gray-200 bg-white text-[11px] uppercase tracking-widest text-gray-400">
                      <tr>
                        {[
                          "Session",
                          "Dataset",
                          "Date",
                          "Rows",
                          "Columns",
                          "Missing Fixed",
                          "Health",
                          "Status",
                          "Export",
                        ].map((heading) => (
                          <th key={heading} className="px-6 py-5 font-bold">
                            {heading}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {(status === "loading" ? [] : filteredSessions).map((session) => (
                        <tr key={session.session_id} className="bg-white hover:bg-gray-50/70">
                          <td className="px-6 py-5 text-[13px] font-bold text-black">
                            <Link href={`/project/${session.session_id}`} className="hover:underline">
                              {session.session_id.slice(0, 10)}
                            </Link>
                          </td>
                          <td className="px-6 py-5">
                            <div className="flex items-center gap-3">
                              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-50">
                                <FileSpreadsheet className="h-4 w-4 text-gray-600" />
                              </div>
                              <Link
                                href={`/project/${session.session_id}`}
                                className="max-w-[260px] truncate text-[13px] font-bold text-gray-900 hover:underline"
                              >
                                {session.filename}
                              </Link>
                            </div>
                          </td>
                          <td className="px-6 py-5 text-[13px] font-medium text-gray-600">
                            <div className="flex items-center gap-2">
                              <CalendarClock className="h-4 w-4 text-gray-400" />
                              {formatDate(session.uploaded_at)}
                            </div>
                          </td>
                          <td className="px-6 py-5 text-[13px] font-bold text-gray-700">
                            {formatNumber(session.rows)}
                          </td>
                          <td className="px-6 py-5 text-[13px] font-bold text-gray-700">
                            {formatNumber(session.columns)}
                          </td>
                          <td className="px-6 py-5 text-[13px] font-bold text-gray-700">
                            {formatNumber(session.missing_before)} {"->"}{" "}
                            {formatNumber(session.missing_after)}
                          </td>
                          <td className="px-6 py-5">
                            <span className="rounded-lg bg-black px-2.5 py-1.5 text-[12px] font-bold text-white">
                              {session.health_score}%
                            </span>
                          </td>
                          <td className="px-6 py-5">
                            <span className="inline-flex items-center gap-1.5 rounded-md border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                              <CheckCircle2 className="h-3 w-3" />
                              {session.status}
                            </span>
                          </td>
                          <td className="px-6 py-5">
                            {session.has_cleaning_result ? (
                              <a
                                href={getDownloadUrl(session.session_id, "csv")}
                                className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-3 py-2 text-[12px] font-bold text-gray-700 shadow-sm hover:bg-gray-50"
                              >
                                <Download className="h-3.5 w-3.5" />
                                CSV
                              </a>
                            ) : (
                              <span className="text-[12px] font-bold text-gray-400">Pending</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </TableScrollArea>
              )}
            </div>
          </div>
        </section>
      </div>
    </main>
  );
}
