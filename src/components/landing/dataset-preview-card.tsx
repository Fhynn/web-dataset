import { AlertTriangle, BarChart3, Columns3, CopyCheck } from "lucide-react";
import { TableScrollArea } from "../workspace/table-scroll-area";

const metrics = [
  { label: "Dataset Health Score", value: "Backend", icon: BarChart3 },
  { label: "Missing Values", value: "Profile", icon: AlertTriangle },
  { label: "Columns with Issues", value: "Risks", icon: Columns3 },
  { label: "Duplicate Rows", value: "Checked", icon: CopyCheck },
];

const rows = [
  ["Upload", "CSV", "Validate file", "Create session"],
  ["Profile", "Pandas", "Analyze quality", "Return summary"],
  ["Recommend", "Gemini", "Use summary", "Suggest methods"],
  ["Clean", "Backend", "Apply choices", "Generate exports"],
];

export function DatasetPreviewCard() {
  return (
    <div className="rounded-[28px] border border-neutral-200 bg-white p-5 shadow-xl shadow-neutral-950/[0.06] sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-neutral-950">Dataset Preview</p>
          <p className="mt-1 text-sm text-neutral-500">Backend summary from uploaded CSV</p>
        </div>
        <span className="rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700">
          Real session
        </span>
      </div>

      <div className="mt-5 grid grid-cols-2 gap-3">
        {metrics.map(({ label, value, icon: Icon }) => (
          <div key={label} className="rounded-2xl border border-neutral-200 bg-neutral-50 p-4">
            <div className="flex items-center justify-between gap-3">
              <Icon className="size-4 text-neutral-500" />
              <p className="text-sm font-semibold tracking-tight text-neutral-950">{value}</p>
            </div>
            <p className="mt-3 text-xs font-medium leading-4 text-neutral-500">{label}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 overflow-hidden rounded-2xl border border-neutral-200">
        <TableScrollArea>
          <table className="w-full min-w-[560px] border-collapse text-left text-sm">
            <thead className="bg-neutral-50 text-xs uppercase tracking-wide text-neutral-500">
              <tr>
                {["Step", "Engine", "Work", "Output"].map((heading) => (
                  <th key={heading} className="px-4 py-3 font-semibold">
                    {heading}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-neutral-200">
              {rows.map(([step, engine, work, output]) => (
                <tr key={step} className="bg-white">
                  <td className="px-4 py-3 font-medium text-neutral-950">{step}</td>
                  <td className="px-4 py-3 text-neutral-600">{engine}</td>
                  <td className="px-4 py-3 text-neutral-600">{work}</td>
                  <td className="px-4 py-3">
                    <span className="rounded-full bg-neutral-100 px-2.5 py-1 text-xs font-semibold text-neutral-700">
                      {output}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </TableScrollArea>
      </div>
    </div>
  );
}
