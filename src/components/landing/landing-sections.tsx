import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Download,
  FileSpreadsheet,
  Shield,
  Table2,
  WandSparkles,
} from "lucide-react";
import Link from "next/link";
import { TableScrollArea } from "../workspace/table-scroll-area";

const workflow = [
  {
    title: "Upload CSV",
    description: "Start from a messy dataset and validate the file before profiling.",
  },
  {
    title: "Profile Quality",
    description: "Inspect missing values, duplicates, types, ID columns, target flags, and risks.",
  },
  {
    title: "Review Methods",
    description: "Compare AI recommendations with manual controls for each column.",
  },
  {
    title: "Export Report",
    description: "Download a cleaned CSV plus a clear report of every cleaning decision.",
  },
];

const features = [
  {
    title: "Missing Value Detection",
    description: "See missing counts, percentages, and risky columns before applying changes.",
    icon: Table2,
  },
  {
    title: "Method Recommendations",
    description: "Use dataset summary to suggest mean, median, mode, drop rows, or skip safely.",
    icon: WandSparkles,
  },
  {
    title: "Risk Warnings",
    description: "Protect target labels, ID columns, small datasets, and high missing fields.",
    icon: AlertTriangle,
  },
  {
    title: "Clean Export",
    description: "Prepare cleaned CSV, TXT report, and JSON cleaning log from one workflow.",
    icon: Download,
  },
];

const previewRows = [
  ["Upload", "CSV file", "Backend validation", "Session created", "Real file only"],
  ["Profile", "Dataset summary", "Pandas analysis", "Risk flags", "Stored with session"],
  ["Recommend", "Column issues", "Gemini or rules", "Method plan", "Summary-only prompt"],
  ["Export", "Cleaned result", "Backend files", "CSV and report", "Downloadable output"],
];

export function LandingSections() {
  return (
    <section className="relative bg-[#FAFAFA] text-gray-950">
      <div
        className="pointer-events-none absolute inset-0 opacity-[0.035]"
        style={{
          backgroundImage:
            "linear-gradient(to right, #000 1px, transparent 1px), linear-gradient(to bottom, #000 1px, transparent 1px)",
          backgroundSize: "24px 24px",
        }}
      />

      <div className="relative mx-auto flex w-full max-w-[1200px] flex-col gap-16 px-5 py-20 sm:px-8 lg:px-10">
        <div className="grid gap-5 lg:grid-cols-[0.9fr_1.1fr] lg:items-start">
          <div>
            <p className="text-[12px] font-bold uppercase tracking-[0.22em] text-gray-400">
              Product Workflow
            </p>
            <h2 className="mt-4 max-w-xl text-4xl font-extrabold tracking-tight text-black">
              A practical CSV cleaning flow from upload to report
            </h2>
            <p className="mt-4 max-w-xl text-[15px] font-medium leading-7 text-gray-500">
              CleanSet AI is designed as a controlled workspace. The AI helps explain and
              recommend, but users still approve every method before cleaning is applied.
            </p>
            <Link
              href="/workspace"
              className="mt-6 inline-flex items-center gap-2 rounded-lg bg-black px-4 py-2.5 text-[13px] font-bold text-white shadow-sm transition-colors hover:bg-gray-800"
            >
              Start workspace
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {workflow.map((item, index) => (
              <div
                key={item.title}
                className="rounded-[1.25rem] border border-gray-200/80 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.035)]"
              >
                <div className="flex h-9 w-9 items-center justify-center rounded-full bg-black text-[12px] font-bold text-white">
                  {index + 1}
                </div>
                <h3 className="mt-5 text-[15px] font-extrabold text-black">{item.title}</h3>
                <p className="mt-2 text-[13px] font-medium leading-relaxed text-gray-500">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>

        <div className="overflow-hidden rounded-[1.5rem] border border-gray-200/80 bg-white shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <div className="border-b border-gray-200/70 bg-[#F8FAFC] px-6 py-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2 text-[13px] font-bold text-gray-900">
                <FileSpreadsheet className="h-4 w-4 text-gray-500" />
                Production cleaning flow
              </div>
              <div className="flex items-center gap-2 rounded-md border border-emerald-100 bg-emerald-50 px-2.5 py-1 text-[11px] font-bold text-emerald-700">
                <CheckCircle2 className="h-3 w-3" />
                Summary-only AI recommendations
              </div>
            </div>
          </div>

          <div className="grid gap-0 lg:grid-cols-[1fr_320px]">
            <TableScrollArea>
              <table className="w-full min-w-[760px] border-collapse text-left">
                <thead className="border-b border-gray-200 bg-white text-[11px] uppercase tracking-widest text-gray-400">
                  <tr>
                    {["Step", "Input", "Backend Work", "Output", "Data Policy"].map(
                      (heading) => (
                        <th key={heading} className="px-6 py-5 font-bold">
                          {heading}
                        </th>
                      ),
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {previewRows.map((row) => (
                    <tr key={row[0]} className="bg-white">
                      {row.map((cell, index) => (
                        <td
                          key={`${row[0]}-${index}`}
                          className="px-6 py-5 text-[13px] font-medium text-gray-700"
                        >
                          {index === 3 ? (
                            <span className="rounded-lg bg-black px-2.5 py-1.5 text-[12px] font-bold text-white">
                              {cell}
                            </span>
                          ) : (
                            cell
                          )}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableScrollArea>

            <aside className="border-t border-gray-200 bg-[#F8FAFC] p-6 lg:border-l lg:border-t-0">
              <div className="grid gap-3">
                {[
                  ["Profile Engine", "Pandas", BarChart3],
                  ["Storage", "Firebase", ClipboardList],
                  ["AI Assist", "Gemini", AlertTriangle],
                ].map(([label, value, Icon]) => {
                  const TypedIcon = Icon as typeof BarChart3;
                  return (
                    <div key={label as string} className="rounded-xl border border-gray-200 bg-white p-4">
                      <div className="flex items-center justify-between">
                        <TypedIcon className="h-4 w-4 text-gray-500" />
                        <span className="text-xl font-extrabold text-black">{value as string}</span>
                      </div>
                      <p className="mt-3 text-[12px] font-bold uppercase tracking-widest text-gray-400">
                        {label as string}
                      </p>
                    </div>
                  );
                })}
              </div>
            </aside>
          </div>
        </div>

        <div>
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="text-[12px] font-bold uppercase tracking-[0.22em] text-gray-400">
                Feature Set
              </p>
              <h2 className="mt-3 text-3xl font-extrabold tracking-tight text-black">
                Built for data cleaning decisions
              </h2>
            </div>
            <Link
              href="/docs"
              className="inline-flex w-fit items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-[13px] font-bold text-gray-700 shadow-sm hover:bg-gray-50"
            >
              Read docs
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              href="/examples"
              className="inline-flex w-fit items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-[13px] font-bold text-gray-700 shadow-sm hover:bg-gray-50"
            >
              Data inputs
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ title, description, icon: Icon }) => (
              <article
                key={title}
                className="rounded-[1.25rem] border border-gray-200/80 bg-white p-5 shadow-[0_8px_30px_rgb(0,0,0,0.035)]"
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gray-50">
                  <Icon className="h-5 w-5 text-gray-800" />
                </div>
                <h3 className="mt-5 text-[15px] font-extrabold text-black">{title}</h3>
                <p className="mt-2 text-[13px] font-medium leading-relaxed text-gray-500">
                  {description}
                </p>
              </article>
            ))}
          </div>
        </div>

        <div className="rounded-[1.5rem] border border-gray-200/80 bg-white p-6 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600">
                <Shield className="h-5 w-5" />
              </div>
              <h2 className="text-2xl font-extrabold tracking-tight text-black">
                Clean data with transparent decisions
              </h2>
              <p className="mt-3 max-w-2xl text-[14px] font-medium leading-7 text-gray-500">
                Upload a CSV, understand quality risks, review method recommendations, and
                export a cleaner dataset with a decision report.
              </p>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link
                href="/workspace"
                className="inline-flex items-center justify-center gap-2 rounded-lg bg-black px-4 py-2.5 text-[13px] font-bold text-white shadow-sm transition-colors hover:bg-gray-800"
              >
                Start Cleaning
                <ArrowRight className="h-4 w-4" />
              </Link>
              <Link
                href="/workspace/ask"
                className="inline-flex items-center justify-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-[13px] font-bold text-gray-700 shadow-sm hover:bg-gray-50"
              >
                Ask Dataset
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
