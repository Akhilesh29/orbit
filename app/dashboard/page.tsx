import { Suspense } from "react";
import Link from "next/link";
import { PageHeader } from "@/components/Sidebar";
import { BarChart, Stat, ScoreBar } from "@/components/Charts";
import { Insights, InsightsSkeleton } from "@/components/Insights";
import { db } from "@/lib/db";
import { getWorkspace } from "@/lib/workspace";
import { fmtINR, pipeline, stageLabel } from "@/lib/data";

export default async function Dashboard() {
  const { user, workspace } = await getWorkspace();
  const w = { workspaceId: workspace.id };
  const weekAgo = new Date(Date.now() - 7 * 86_400_000);

  const [customers, newCustomers, ltv, leads, live] = await Promise.all([
    db.customer.count({ where: w }),
    db.customer.count({ where: { ...w, createdAt: { gte: weekAgo } } }),
    db.customer.aggregate({ where: w, _sum: { ltv: true } }),
    db.lead.findMany({ where: w, orderBy: { score: "desc" } }),
    db.campaign.findFirst({ where: { ...w, status: "LIVE" }, orderBy: { convRate: "desc" } }),
  ]);

  const open = leads.filter((l) => l.stage !== "WON" && l.stage !== "LOST");
  const byStage = pipeline.map((s) => leads.filter((l) => l.stage === s).reduce((a, l) => a + l.value, 0));
  const first = user.name?.split(" ")[0];

  return (
    <>
      <PageHeader title={`Welcome back${first ? ", " + first : ""}`} sub="Here's what's happening with your customers today." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Customer lifetime value" value={fmtINR(ltv._sum.ltv ?? 0)} delta="Total across all customers" />
        <Stat label="Customers" value={String(customers)} delta={`+${newCustomers} this week`} />
        <Stat label="Open leads" value={String(open.length)} delta={`${open.filter((l) => l.score >= 80).length} scored 80+`} />
        <Stat label="Best live campaign" value={live ? `${live.convRate}%` : "—"} delta={live ? live.name : "No live campaigns"} />
      </div>

      {/* Streams in after the rest of the page; cached per workspace. */}
      <Suspense fallback={<InsightsSkeleton />}>
        <Insights workspace={{ id: workspace.id, name: workspace.name }} />
      </Suspense>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <div className="card p-6 lg:col-span-2">
          <div className="mb-6 flex justify-between"><h2 className="font-medium">Pipeline value by stage</h2><span className="text-xs muted">Live</span></div>
          <BarChart data={byStage} labels={pipeline.map((s) => stageLabel[s])} fmt={fmtINR} />
        </div>
        <div className="card p-6">
          <div className="mb-4 flex justify-between">
            <h2 className="font-medium">Hottest open leads</h2>
            <Link href="/dashboard/leads" className="text-xs muted hover:text-white">View all →</Link>
          </div>
          <div className="divide-y divide-white/10">
            {open.slice(0, 5).map((l) => (
              <div key={l.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0"><p className="truncate">{l.name}</p><p className="truncate text-xs muted">{l.company}</p></div>
                <ScoreBar score={l.score} />
              </div>
            ))}
            {open.length === 0 && <p className="py-6 text-center text-sm muted">No open leads yet.</p>}
          </div>
        </div>
      </div>
    </>
  );
}
