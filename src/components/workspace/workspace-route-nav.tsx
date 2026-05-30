import { CheckCircle2, ChevronRight } from "lucide-react";
import Link from "next/link";

const routes = [
  { key: "upload", label: "Upload", href: "/workspace" },
  { key: "profile", label: "Profile", href: "/workspace/profile" },
  { key: "recommendations", label: "Recommendations", href: "/workspace/recommendations" },
  { key: "ask", label: "Ask Dataset", href: "/workspace/ask" },
  { key: "cleaning", label: "Cleaning", href: "/workspace/cleaning" },
  { key: "result", label: "Result", href: "/workspace/result" },
];

const routeIndex = Object.fromEntries(routes.map((route, index) => [route.key, index]));

export function WorkspaceRouteNav({ active }: { active: string }) {
  const activeIndex = routeIndex[active] ?? 0;

  return (
    <div className="shrink-0 border-b border-gray-200/80 bg-white/80 px-5 py-3 backdrop-blur-md sm:px-8 lg:hidden">
      <div className="max-w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        <div className="flex min-w-max items-center gap-2">
          {routes.map((route, index) => {
            const isActive = route.key === active;
            const isDone = index < activeIndex && route.key !== "ask";

            return (
              <div key={route.key} className="flex items-center gap-2">
                <Link
                  href={route.href}
                  className={`inline-flex h-8 items-center gap-1.5 rounded-full px-3 text-[12px] font-bold transition-colors ${
                    isActive
                      ? "bg-black text-white"
                      : isDone
                        ? "border border-emerald-100 bg-emerald-50 text-emerald-700"
                        : "border border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  {isDone ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
                  {route.label}
                </Link>
                {index < routes.length - 1 ? (
                  <ChevronRight className="h-4 w-4 text-gray-300" />
                ) : null}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
