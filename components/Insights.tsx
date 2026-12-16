import Link from "next/link";
import { I } from "./Icons";
import { RefreshInsights } from "./RefreshInsights";
import { getInsights } from "@/lib/insights";
import { timeAgo } from "@/lib/data";

const dot = { high: "bg-white", medium: "bg-white/60", low: "bg-white/25" } as const;

function Frame({ children, meta }: { children: React.ReactNode; meta?: React.ReactNode }) {
  return (
    <div className="card mt-4 p-6">
      <div className="mb-5 flex items-center justify-between gap-4">
        <h2 className="flex items-center gap-2 font-medium"><I.spark className="h-4 w-4" /> AI insights</h2>
        <div className="flex items-center gap-3 text-xs muted">{meta}</div>
      </div>
      {children}
    </div>
  );
}

export async function Insights({ workspace }: { workspace: { id: string; name: string } }) {
  const { items, source, generatedAt, notice } = await getInsights(workspace);
  return (
    <Frame meta={<>
      <span>{source === "ai" && generatedAt ? `Claude · ${timeAgo(generatedAt)}` : "Basic insights"}</span>
      <RefreshInsights />
    </>}>
      {notice && <p className="mb-4 rounded-lg border border-white/15 px-3 py-2 text-xs text-white/70">{notice}</p>}
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {items.map((it, i) => (
          <div key={i} className="flex flex-col rounded-xl border border-white/10 p-4">
            <div className="flex items-center gap-2">
              <span className={`h-2 w-2 shrink-0 rounded-full ${dot[it.priority]}`} title={`${it.priority} priority`} />
              <p className="text-sm font-medium">{it.title}</p>
            </div>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-white/65">{it.detail}</p>
            <Link href={it.link} className="mt-3 inline-flex items-center gap-1 text-xs font-medium hover:underline">
              {it.action} <I.arrow className="h-3 w-3" />
            </Link>
          </div>
        ))}
      </div>
    </Frame>
  );
}

export function InsightsSkeleton() {
  return (
    <Frame meta={<span className="animate-pulse">Claude is analysing your data…</span>}>
      <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="animate-pulse rounded-xl border border-white/10 p-4">
            <div className="h-3 w-2/3 rounded bg-white/10" />
            <div className="mt-3 h-2.5 rounded bg-white/5" /><div className="mt-2 h-2.5 w-5/6 rounded bg-white/5" />
            <div className="mt-4 h-2.5 w-1/3 rounded bg-white/10" />
          </div>
        ))}
      </div>
    </Frame>
  );
}
