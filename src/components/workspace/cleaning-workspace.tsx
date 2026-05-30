"use client";

import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  ClipboardCheck,
  FileWarning,
  Settings2,
  Table2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { cleanDataset } from "@/src/lib/cleanset-api";
import {
  readDatasetSession,
  saveCleaningResult,
  type StoredDatasetSession,
} from "@/src/lib/cleanset-session";
import { EmptySessionState } from "./empty-session-state";
import { ProductRouteNav, ProductSidebar } from "./product-navigation";
import { TableScrollArea } from "./table-scroll-area";

const backendAllowedMethods: Record<string, string[]> = {
  Numeric: [
    "Mean",
    "Median",
    "Constant Value",
    "Forward Fill",
    "Backward Fill",
    "Interpolation",
    "Drop Rows",
    "Drop Column",
    "Skip Column",
  ],
  Categorical: ["Mode", "Unknown", "Constant Value", "Drop Rows", "Drop Column", "Skip Column"],
  Date: ["Forward Fill", "Backward Fill", "Interpolation", "Drop Rows", "Drop Column", "Skip Column"],
  Target: ["Drop Rows", "Drop Column", "Skip Column"],
  ID: ["Skip Column", "Drop Column"],
  Unknown: ["Constant Value", "Drop Rows", "Drop Column", "Skip Column"],
};

function normalizeBackendType(type: string, possibleId: boolean, possibleTarget: boolean) {
  if (possibleId) return "ID";
  if (possibleTarget) return "Target";
  return backendAllowedMethods[type] ? type : "Unknown";
}

function normalizeMethod(method: string) {
  return method === "Skip" ? "Skip Column" : method;
}

function getBackendImpact(missingCount: number, method: string) {
  if (method === "Skip Column") return "No change";
  if (method === "Drop Column") return "1 column removed";
  if (method === "Drop Rows") return `${missingCount.toLocaleString()} rows removed`;
  if (missingCount === 0) return "No change";
  return `${missingCount.toLocaleString()} cells filled`;
}

function BackendCleaningWorkspace({ session }: { session: StoredDatasetSession }) {
  const router = useRouter();
  const rows = useMemo(
    () =>
      session.recommendations.recommendations.map((recommendation) => {
        const profileColumn = session.profile.columns.find(
          (column) => column.name === recommendation.column,
        );
        const type = normalizeBackendType(
          recommendation.type,
          Boolean(profileColumn?.possible_id),
          Boolean(profileColumn?.possible_target),
        );
        // Clamp the recommended method to the ones valid for this column type.
        // The backend re-validates per type, so an out-of-type method (possible
        // from an AI provider) would otherwise leave the <select> without a
        // matching <option> and get rejected with a 422 on apply.
        const options = backendAllowedMethods[type] ?? backendAllowedMethods.Unknown;
        const normalized = normalizeMethod(recommendation.recommended_method);
        const recommendedMethod = options.includes(normalized) ? normalized : options[0];
        return {
          column: recommendation.column,
          type,
          issue: recommendation.problem,
          recommendation: recommendedMethod,
          missingCount: recommendation.missing_count,
          risk: recommendation.risk_warning,
        };
      }),
    [session],
  );
  const [selectedMethods, setSelectedMethods] = useState<Record<string, string>>(() =>
    Object.fromEntries(rows.map((row) => [row.column, row.recommendation])),
  );
  const [constantValues, setConstantValues] = useState<Record<string, string>>({});
  const [isApplying, setIsApplying] = useState(false);
  const [applyError, setApplyError] = useState<string | null>(null);

  const impactItems = useMemo(() => {
    let rowsRemoved = 0;
    let columnsChanged = 0;
    let cellsFilled = 0;
    let columnsSkipped = 0;

    rows.forEach((row) => {
      const method = selectedMethods[row.column] ?? row.recommendation;
      if (method === "Skip Column") {
        columnsSkipped += 1;
        return;
      }
      if (method === "Drop Column") {
        columnsChanged += 1;
        return;
      }
      if (method === "Drop Rows") {
        rowsRemoved += row.missingCount;
        return;
      }
      if (row.missingCount > 0) {
        columnsChanged += 1;
        cellsFilled += row.missingCount;
      }
    });

    return [
      ["Rows removed", rowsRemoved.toLocaleString()],
      ["Columns changed", columnsChanged.toLocaleString()],
      ["Cells filled", cellsFilled.toLocaleString()],
      ["Columns skipped", columnsSkipped.toLocaleString()],
    ];
  }, [rows, selectedMethods]);

  const applyBackendCleaning = async () => {
    setApplyError(null);
    setIsApplying(true);
    try {
      const result = await cleanDataset(
        session.sessionId,
        rows.map((row) => ({
          column: row.column,
          method: selectedMethods[row.column] ?? row.recommendation,
          constant_value: constantValues[row.column] || null,
        })),
      );
      saveCleaningResult(result);
      router.push("/workspace/result");
    } catch (error) {
      setApplyError(error instanceof Error ? error.message : "Failed to apply cleaning.");
    } finally {
      setIsApplying(false);
    }
  };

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
        active="cleaning"
        footerTitle="Backend ready"
        footerText="Selected methods are sent to FastAPI and applied to your uploaded CSV."
      />

      <div className="relative z-10 flex h-full min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200/80 bg-white/60 px-5 backdrop-blur-md sm:px-8">
          <div>
            <h2 className="mb-0.5 text-[11px] font-bold uppercase tracking-widest text-gray-400">
              Cleaning Workspace
            </h2>
            <p className="text-[13px] font-medium text-gray-600">
              Step 4 of 5: choose methods for {session.filename}.
            </p>
          </div>
          <button
            type="button"
            onClick={() => void applyBackendCleaning()}
            disabled={isApplying}
            className="inline-flex items-center gap-2 rounded-lg bg-black px-4 py-2 text-[13px] font-bold text-white shadow-sm transition-colors hover:bg-gray-800 active:scale-95 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isApplying ? "Applying..." : "Apply Cleaning"}
            <ArrowRight className="h-4 w-4" />
          </button>
        </header>
        <ProductRouteNav active="cleaning" />

        <div className="flex min-w-0 flex-1 overflow-hidden">
          <main className="flex min-w-0 flex-1 flex-col overflow-y-auto p-6 sm:p-8 lg:p-10">
            <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="mb-1 text-[14px] font-bold text-gray-900">Method Selection</h3>
                <h2 className="mb-3 text-3xl font-extrabold tracking-tight text-black">
                  Decide how each issue gets cleaned
                </h2>
                <p className="max-w-2xl text-[14px] font-medium leading-relaxed text-gray-500">
                  Defaults come from backend recommendations. You can override each method before
                  sending the final plan to FastAPI.
                </p>
              </div>
              <div className="flex w-fit items-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-[12px] font-bold text-gray-600 shadow-sm">
                <Settings2 className="h-3.5 w-3.5" />
                Backend session {session.sessionId.slice(0, 8)}
              </div>
            </div>

            {applyError ? (
              <div className="mb-5 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-left">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                <p className="text-[13px] font-bold text-red-800">{applyError}</p>
              </div>
            ) : null}

            <div className="overflow-hidden rounded-[1.5rem] border border-gray-200/80 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
              <div className="border-b border-gray-200/70 bg-[#F8FAFC] px-6 py-4">
                <div className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2 text-[13px] font-bold text-gray-900">
                    <Table2 className="h-4 w-4 text-gray-500" />
                    Cleaning method table
                  </div>
                  <span className="rounded-md border border-gray-200 bg-white px-2.5 py-1 text-[11px] font-bold text-gray-500">
                    Backend apply
                  </span>
                </div>
              </div>

              <TableScrollArea
                totalRows={rows.length}
                pagination={false}
                maxHeightClassName="h-[640px] max-h-[640px]"
              >
                <table className="w-full min-w-[1260px] border-collapse text-left">
                  <thead className="border-b border-gray-200 bg-white text-[11px] uppercase tracking-widest text-gray-400">
                    <tr>
                      {[
                        "Column",
                        "Type",
                        "Issue",
                        "AI Recommendation",
                        "Selected Method",
                        "Constant",
                        "Preview Impact",
                        "Risk",
                      ].map((heading) => (
                        <th key={heading} className="px-6 py-5 font-bold">{heading}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-100">
                    {rows.map((row) => {
                      const selectedMethod = selectedMethods[row.column] ?? row.recommendation;
                      const options = backendAllowedMethods[row.type] ?? backendAllowedMethods.Unknown;
                      const isConstant = selectedMethod === "Constant Value";

                      return (
                        <tr key={row.column} className="bg-white align-top hover:bg-gray-50/70">
                          <td className="px-6 py-5 text-[13px] font-bold text-black">{row.column}</td>
                          <td className="px-6 py-5 text-[13px] font-medium text-gray-600">{row.type}</td>
                          <td className="max-w-[260px] break-words px-6 py-5 text-[13px] font-medium leading-relaxed text-gray-600">{row.issue}</td>
                          <td className="px-6 py-5">
                            <button
                              type="button"
                              onClick={() =>
                                setSelectedMethods((current) => ({
                                  ...current,
                                  [row.column]: row.recommendation,
                                }))
                              }
                              className="rounded-lg border border-emerald-100 bg-emerald-50 px-2.5 py-1.5 text-[12px] font-bold text-emerald-700"
                            >
                              {row.recommendation}
                            </button>
                          </td>
                          <td className="px-6 py-5">
                            <select
                              value={selectedMethod}
                              onChange={(event) =>
                                setSelectedMethods((current) => ({
                                  ...current,
                                  [row.column]: event.target.value,
                                }))
                              }
                              className="h-10 min-w-[170px] rounded-lg border border-gray-200 bg-white px-3 text-[13px] font-bold text-gray-800 shadow-sm outline-none focus:border-black"
                            >
                              {options.map((method) => (
                                <option key={method} value={method}>{method}</option>
                              ))}
                            </select>
                            <p className="mt-2 text-[11px] font-medium text-gray-400">
                              {options.length} valid methods for {row.type.toLowerCase()}
                            </p>
                          </td>
                          <td className="px-6 py-5">
                            <input
                              value={constantValues[row.column] ?? ""}
                              onChange={(event) =>
                                setConstantValues((current) => ({
                                  ...current,
                                  [row.column]: event.target.value,
                                }))
                              }
                              disabled={!isConstant}
                              placeholder={isConstant ? "Enter value" : "Only for Constant"}
                              className={`h-10 w-[160px] rounded-lg border px-3 text-[13px] font-medium shadow-sm outline-none placeholder:text-gray-300 focus:border-black ${
                                isConstant
                                  ? "border-gray-200 bg-white text-gray-700"
                                  : "cursor-not-allowed border-gray-100 bg-gray-50 text-gray-300"
                              }`}
                            />
                          </td>
                          <td className="px-6 py-5 text-[13px] font-bold leading-relaxed text-gray-700">
                            {getBackendImpact(row.missingCount, selectedMethod)}
                          </td>
                          <td className="px-6 py-5">
                            <span className="inline-flex max-w-[320px] items-start gap-1 rounded-md border border-amber-100 bg-amber-50 px-2 py-1 text-[11px] font-bold leading-relaxed text-amber-700">
                              <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0" />
                              {row.risk}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                    {rows.length === 0 ? (
                      <tr>
                        <td colSpan={8} className="px-6 py-10 text-center text-[13px] font-medium text-gray-500">
                          No risky columns returned by backend recommendations.
                        </td>
                      </tr>
                    ) : null}
                  </tbody>
                </table>
              </TableScrollArea>
            </div>

            <div className="mt-6 grid gap-4 xl:grid-cols-[0.9fr_1fr]">
              <section className="rounded-[1.5rem] border border-gray-200/80 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.035)]">
                <div className="mb-4 flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-[14px] font-bold text-gray-900">Preview Impact</h3>
                    <p className="mt-0.5 text-[12px] font-medium text-gray-500">
                      Estimated before backend execution.
                    </p>
                  </div>
                  <ClipboardCheck className="h-5 w-5 text-gray-400" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  {impactItems.map(([label, value]) => (
                    <div key={label} className="rounded-xl border border-gray-100 bg-gray-50/50 p-4">
                      <p className="text-[11px] font-bold uppercase tracking-widest text-gray-400">
                        {label}
                      </p>
                      <p className="mt-2 text-[22px] font-extrabold tracking-tight text-black">
                        {value}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-[1.5rem] border border-amber-100 bg-amber-50/70 p-5 shadow-[0_8px_30px_rgb(0,0,0,0.03)]">
                <h3 className="mb-3 flex items-center gap-2 text-[14px] font-bold text-amber-800">
                  <FileWarning className="h-4 w-4" />
                  Confirmation required
                </h3>
                <p className="text-[13px] font-medium leading-relaxed text-amber-700">
                  Backend validates method rules again before applying changes. Target columns, ID
                  columns, and constant values are checked on the server.
                </p>
                <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-100 bg-white/70 p-3 text-[12px] font-bold text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  Output will be written to the backend session.
                </div>
              </section>
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}

export function CleaningWorkspace() {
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
  if (session) return <BackendCleaningWorkspace session={session} />;

  return (
    <EmptySessionState
      active="cleaning"
      stepLabel="Cleaning Workspace"
      title="Upload a CSV before applying cleaning"
      description="The cleaning table is built from backend recommendations for your uploaded file. Upload a CSV first, review recommendations, then apply cleaning."
    />
  );
}
