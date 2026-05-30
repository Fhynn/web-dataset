"use client";

import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  LayoutList,
  Lock,
  Rows3,
  UploadCloud,
} from "lucide-react";
import Link from "next/link";
import { ChangeEvent, DragEvent, KeyboardEvent, useEffect, useRef, useState } from "react";
import { saveDatasetSession } from "@/src/lib/cleanset-session";
import { getBackendStatus, uploadDataset } from "@/src/lib/cleanset-api";
import { ProductRouteNav, ProductSidebar } from "./product-navigation";

const DEFAULT_MAX_UPLOAD_MB = 25;

type DatasetSummary = {
  filename: string;
  sizeLabel: string;
  rows: number;
  columns: number;
  missingValues: number;
  status: "Ready for profiling";
  source: "Uploaded";
};

function formatFileSize(bytes: number) {
  if (bytes < 1024 * 1024) {
    return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  }

  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function SummaryStat({
  label,
  value,
  icon: Icon,
  tone = "neutral",
}: {
  label: string;
  value: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: "neutral" | "success";
}) {
  return (
    <div
      className={`flex flex-col gap-3 rounded-xl border p-4 ${
        tone === "success"
          ? "border-emerald-100 bg-emerald-50/60"
          : "border-gray-100 bg-gray-50/50"
      }`}
    >
      <div className="flex items-center justify-between">
        <Icon className={tone === "success" ? "h-4 w-4 text-emerald-600" : "h-4 w-4 text-gray-400"} />
        <span className="text-[16px] font-bold text-gray-900">{value}</span>
      </div>
      <span className="text-[12px] font-medium text-gray-500">{label}</span>
    </div>
  );
}

export function UploadWorkspace() {
  const [isHovering, setIsHovering] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [datasetSummary, setDatasetSummary] = useState<DatasetSummary | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [maxUploadMb, setMaxUploadMb] = useState(DEFAULT_MAX_UPLOAD_MB);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const hasSelectedFile = datasetSummary !== null;
  const maxFileSize = maxUploadMb * 1024 * 1024;

  useEffect(() => {
    let cancelled = false;
    getBackendStatus()
      .then((status) => {
        if (!cancelled && status.max_upload_mb > 0) {
          setMaxUploadMb(status.max_upload_mb);
        }
      })
      .catch(() => {
        // Keep the default limit; the backend still enforces the real one.
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const validationChecklist = [
    {
      label: "CSV format only",
      passed: Boolean(datasetSummary) && !validationError,
      detail: datasetSummary ? datasetSummary.filename : "Waiting for .csv file",
    },
    {
      label: `Maximum size ${maxUploadMb}MB`,
      passed: Boolean(datasetSummary) && !validationError,
      detail: datasetSummary ? datasetSummary.sizeLabel : "No file selected",
    },
    {
      label: "Header row required",
      passed: Boolean(datasetSummary) && !validationError,
      detail: datasetSummary ? `${datasetSummary.columns} columns detected` : "Header not checked",
    },
  ];

  const processFile = async (file: File) => {
    setValidationError(null);
    setIsUploading(true);

    if (!file.name.toLowerCase().endsWith(".csv")) {
      setDatasetSummary(null);
      setValidationError("File must use .csv format.");
      setIsUploading(false);
      return;
    }

    if (file.size > maxFileSize) {
      setDatasetSummary(null);
      setValidationError(`File is larger than the ${maxUploadMb}MB upload limit.`);
      setIsUploading(false);
      return;
    }

    try {
      const response = await uploadDataset(file);
      const session = saveDatasetSession(response);
      const summary = session.profile.summary;

      setDatasetSummary({
        filename: session.filename,
        sizeLabel: formatFileSize(session.fileSize),
        rows: summary.rows,
        columns: summary.columns,
        missingValues: summary.total_missing,
        status: "Ready for profiling",
        source: "Uploaded",
      });
    } catch (error) {
      setDatasetSummary(null);
      setValidationError(
        error instanceof Error
          ? error.message
          : "Backend upload failed. Make sure FastAPI is running on port 8000.",
      );
    } finally {
      setIsUploading(false);
    }
  };

  const handleFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files[0];
    if (file) {
      void processFile(file);
    }
  };

  const handleBrowseKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      fileInputRef.current?.click();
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
        active="workspace"
        footerTitle="Private by default"
        footerText="Production deployments persist metadata in Firestore and files in Firebase Storage."
      />

      <div className="relative z-10 flex h-full min-w-0 flex-1 flex-col">
        <header className="flex h-16 shrink-0 items-center justify-between border-b border-gray-200/80 bg-white/60 px-5 backdrop-blur-md sm:px-8">
          <div>
            <h2 className="mb-0.5 text-[11px] font-bold uppercase tracking-widest text-gray-400">
              Workspace
            </h2>
            <p className="text-[13px] font-medium text-gray-600">
              Step 1 of 5: upload and validate a CSV file.
            </p>
          </div>
          <div className="hidden text-[12px] font-bold uppercase tracking-widest text-gray-400 sm:block">
            Backend upload
          </div>
        </header>
        <ProductRouteNav active="workspace" />

        <div className="flex min-w-0 flex-1 overflow-hidden">
          <main className="flex min-w-0 flex-1 flex-col items-center overflow-y-auto p-6 sm:p-8 lg:p-12">
            <div className="w-full max-w-3xl">
              <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <h3 className="mb-1 text-[14px] font-bold text-gray-900">Upload Dataset</h3>
                  <h2 className="mb-3 text-3xl font-extrabold tracking-tight text-black">
                    Start with a messy CSV
                  </h2>
                  <p className="max-w-xl text-[14px] font-medium leading-relaxed text-gray-500">
                    Choose a CSV file to prepare the profiling step. Format, size, and header
                    checks run before the next step becomes available.
                  </p>
                </div>
                <div className="flex w-fit items-center gap-1.5 rounded-lg border border-emerald-200/60 bg-emerald-50 px-3 py-1.5 text-[12px] font-bold text-emerald-600 shadow-sm">
                  <Lock className="h-3.5 w-3.5" />
                  Local preview
                </div>
              </div>

              <div className="overflow-hidden rounded-[1.5rem] border border-gray-200/80 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-300 hover:shadow-[0_8px_30px_rgb(0,0,0,0.08)]">
                <div className="p-6 md:p-10">
                  <div
                    role="button"
                    tabIndex={0}
                    className={`relative flex cursor-pointer flex-col items-center justify-center rounded-[1rem] border-2 border-dashed p-8 text-center transition-all duration-300 ease-out sm:p-12 ${
                      isHovering || isDragging
                        ? "scale-[1.01] border-black bg-gray-50/50"
                        : "border-gray-200 bg-white hover:border-gray-300 hover:bg-gray-50/30"
                    }`}
                    onClick={() => fileInputRef.current?.click()}
                    onKeyDown={handleBrowseKeyDown}
                    onDragEnter={(event) => {
                      event.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragOver={(event) => {
                      event.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    onMouseEnter={() => setIsHovering(true)}
                    onMouseLeave={() => setIsHovering(false)}
                  >
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept=".csv,text/csv"
                      className="sr-only"
                      onChange={handleFileInput}
                    />
                    <div
                      className={`mb-6 flex h-16 w-16 items-center justify-center rounded-2xl bg-black text-white shadow-md transition-all duration-300 ${
                        isHovering || isDragging ? "-translate-y-1 shadow-lg" : ""
                      }`}
                    >
                      {hasSelectedFile ? (
                        <FileSpreadsheet className="h-8 w-8" strokeWidth={1.5} />
                      ) : isUploading ? (
                        <Database className="h-8 w-8 animate-pulse" strokeWidth={1.5} />
                      ) : (
                        <UploadCloud className="h-8 w-8" strokeWidth={1.5} />
                      )}
                    </div>

                    {isUploading ? (
                      <>
                        <h3 className="mb-2 text-xl font-bold tracking-tight text-black">
                          Profiling dataset...
                        </h3>
                        <p className="mb-8 text-[14px] font-medium text-gray-500">
                          Uploading CSV to FastAPI and generating profile summary.
                        </p>
                      </>
                    ) : hasSelectedFile ? (
                      <>
                        <h3 className="mb-2 text-xl font-bold tracking-tight text-black">
                          {datasetSummary.filename}
                        </h3>
                        <p className="mb-8 text-[14px] font-medium text-gray-500">
                          {datasetSummary.sizeLabel} • {datasetSummary.rows.toLocaleString()} rows •{" "}
                          {datasetSummary.columns.toLocaleString()} columns •{" "}
                          {datasetSummary.missingValues.toLocaleString()} missing values
                        </p>
                      </>
                    ) : (
                      <>
                        <h3 className="mb-2 text-xl font-bold tracking-tight text-black">
                          Drop your CSV file here
                        </h3>
                        <p className="mb-8 text-[14px] font-medium text-gray-500">
                          or{" "}
                          <span className="text-black underline decoration-gray-300 underline-offset-4 transition-colors hover:decoration-black">
                            click to browse
                          </span>{" "}
                          from your device
                        </p>
                      </>
                    )}

                    <div className="flex flex-wrap justify-center gap-3">
                      {validationChecklist.map((rule) => (
                        <span
                          key={rule.label}
                          className={`inline-flex items-center gap-1.5 rounded-full border px-4 py-1.5 text-[12px] font-semibold shadow-sm ${
                            rule.passed
                              ? "border-emerald-100 bg-emerald-50 text-emerald-700"
                              : "border-gray-200 bg-white text-gray-600"
                          }`}
                        >
                          {rule.passed ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
                          {rule.label}
                        </span>
                      ))}
                    </div>
                  </div>

                  {validationError ? (
                    <div className="mt-4 flex items-start gap-3 rounded-xl border border-red-100 bg-red-50 p-4 text-left">
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
                      <div>
                        <p className="text-[13px] font-bold text-red-800">File not valid</p>
                        <p className="mt-1 text-[12px] font-medium leading-relaxed text-red-700">
                          {validationError}
                        </p>
                      </div>
                    </div>
                  ) : null}
                </div>

                <div className="flex flex-col gap-3 border-t border-gray-200/60 bg-[#F8FAFC] px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2 text-[13px] font-medium text-gray-500">
                    <Database className="h-4 w-4 text-gray-400" />
                    {isUploading
                      ? "Backend is analyzing this CSV now."
                      : hasSelectedFile
                      ? `${datasetSummary.source} dataset is validated and ready for profiling.`
                      : "Select a CSV file to continue."}
                  </div>
                  {hasSelectedFile && !isUploading ? (
                    <Link
                      href="/workspace/profile"
                      className="flex items-center justify-center gap-2 rounded-lg bg-black px-5 py-2.5 text-[13px] font-bold text-white transition-all hover:bg-gray-800 active:scale-95"
                    >
                      Analyze Dataset
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  ) : (
                    <button
                      type="button"
                      disabled
                      className="flex cursor-not-allowed items-center justify-center gap-2 rounded-lg bg-gray-400 px-5 py-2.5 text-[13px] font-bold text-white transition-all"
                    >
                      {isUploading ? "Analyzing Dataset" : "Analyze Dataset"}
                      <ArrowRight className="h-4 w-4" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          </main>

          <aside className="z-10 hidden w-[320px] shrink-0 overflow-y-auto border-l border-gray-200/80 bg-white p-6 min-[1800px]:block">
            <div className="mb-8">
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="text-[14px] font-bold text-gray-900">Dataset Summary</h3>
                  <p className="mt-0.5 text-[12px] font-medium text-gray-500">
                    Ready for profiling after upload
                  </p>
                </div>
                <span className="rounded-md border border-gray-200 bg-gray-100 px-2.5 py-1 text-[11px] font-bold text-gray-500">
                  {hasSelectedFile ? "Ready" : "Waiting"}
                </span>
              </div>

              <div className="flex flex-col gap-3">
                <SummaryStat
                  label="Total Rows"
                  value={datasetSummary ? datasetSummary.rows.toLocaleString() : "--"}
                  icon={LayoutList}
                />
                <SummaryStat
                  label="Total Columns"
                  value={datasetSummary ? datasetSummary.columns.toLocaleString() : "--"}
                  icon={Rows3}
                />
                <SummaryStat
                  label="Missing Values"
                  value={datasetSummary ? datasetSummary.missingValues.toLocaleString() : "--"}
                  icon={AlertCircle}
                />
                <SummaryStat
                  label="Status"
                  value={datasetSummary ? "Ready" : "--"}
                  icon={CheckCircle2}
                  tone={datasetSummary ? "success" : "neutral"}
                />
              </div>
            </div>

            <div>
              <h3 className="mb-4 text-[14px] font-bold text-gray-900">
                Validation checklist
              </h3>

              <div className="flex flex-col gap-3">
                {validationChecklist.map((rule) => (
                  <div key={rule.label} className="flex items-start gap-3">
                    <div
                      className={`mt-0.5 flex h-4 w-4 flex-shrink-0 items-center justify-center rounded-full border shadow-sm ${
                        rule.passed
                          ? "border-emerald-200 bg-emerald-50"
                          : "border-gray-300 bg-white"
                      }`}
                    >
                      {rule.passed ? <CheckCircle2 className="h-3 w-3 text-emerald-600" /> : null}
                    </div>
                    <div>
                      <span className="block text-[13px] font-bold text-gray-700">
                        {rule.label}
                      </span>
                      <span className="text-[12px] font-medium text-gray-400">{rule.detail}</span>
                    </div>
                  </div>
                ))}
              </div>

            </div>
          </aside>
        </div>
      </div>
    </div>
  );
}
