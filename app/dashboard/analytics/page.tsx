import { PageHeader } from "@/components/Sidebar";
import { BarChart, Stat } from "@/components/Charts";
import { db } from "@/lib/db";
import { getWorkspace } from "@/lib/workspace";
import { fmtINR, pipeline, segmentLabel, segments, stageLabel } from "@/lib/data";

export default async function Analytics() {
  const { workspace } = await getWorkspace();
  const w = { workspaceId: workspace.id };
  const [customers, leads] = await Promise.all([
    db.customer.findMany({ where: w, select: { segment: true, ltv: true } }),
    db.lead.findMany({ where: w, select: { stage: true, value: true } }),
  ]);

  const avgLtv = customers.length ? Math.round(customers.reduce((a, c) => a + c.ltv, 0) / customers.length) : 0;
  const atRisk = customers.filter((c) => c.segment === "AT_RISK").length;
  const won = leads.filter((l) => l.stage === "WON");
  const closed = won.length + leads.filter((l) => l.stage === "LOST").length;
  const ltvBySegment = segments.map((s) => customers.filter((c) => c.segment === s).reduce((a, c) => a + c.ltv, 0));
  // Funnel: how many leads reached at least each stage (LOST leads are excluded).
  const reached = pipeline.map((_, i) => leads.filter((l) => pipeline.indexOf(l.stage) >= i).length);

  return (
    <>
      <PageHeader title="Analytics" sub="How your customers and pipeline are performing." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Avg. lifetime value" value={fmtINR(avgLtv)} delta={`${customers.length} customers`} />
        <Stat label="Churn risk" value={customers.length ? `${Math.round((atRisk / customers.length) * 100)}%` : "—"} delta={`${atRisk} customers flagged`} />
        <Stat label="Win rate" value={closed ? `${Math.round((won.length / closed) * 100)}%` : "—"} delta={`${won.length} won of ${closed} closed`} />
        <Stat label="Revenue won" value={fmtINR(won.reduce((a, l) => a + l.value, 0))} delta="From won leads" />
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-2">
        <div className="card p-6"><h2 className="mb-6 font-medium">Lifetime value by segment</h2>
          <BarChart data={ltvBySegment} labels={segments.map((s) => segmentLabel[s])} fmt={fmtINR} /></div>
        <div className="card p-6">
          <h2 className="mb-6 font-medium">Lead funnel</h2>
          <div className="space-y-4">
            {pipeline.map((s, i) => (
              <div key={s}>
                <div className="flex justify-between text-sm"><span>{stageLabel[s]}</span><span className="tabular-nums muted">{reached[i]}</span></div>
                <div className="mt-2 h-2 rounded-full bg-white/10"><div className="h-full rounded-full bg-white" style={{ width: `${reached[0] ? (reached[i] / reached[0]) * 100 : 0}%`, minWidth: 6 }} /></div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </>
  );
}
