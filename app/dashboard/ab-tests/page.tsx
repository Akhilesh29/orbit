import { PageHeader } from "@/components/Sidebar";
import { db } from "@/lib/db";
import { getWorkspace } from "@/lib/workspace";

export default async function ABTests() {
  const { workspace } = await getWorkspace();
  const tests = await db.abTest.findMany({ where: { workspaceId: workspace.id }, orderBy: { createdAt: "desc" } });
  return (
    <>
      <PageHeader title="A/B Tests" sub="Test variants on real audiences and let the data pick the winner." />
      <div className="grid gap-4 lg:grid-cols-2">
        {tests.map((t) => {
          const max = Math.max(t.valueA, t.valueB, 0.0001);
          return (
            <div key={t.id} className="card p-6">
              <div className="flex justify-between"><h2 className="font-medium">{t.name}</h2><span className="rounded-full border border-white/15 px-2.5 py-1 text-xs">{t.status}</span></div>
              <p className="mt-1 text-xs muted">{t.metric} · {t.confidence}% confidence</p>
              {([["A", t.variantA, t.valueA], ["B", t.variantB, t.valueB]] as const).map(([k, label, value]) => (
                <div key={k} className="mt-5">
                  <div className="flex justify-between text-sm"><span><span className="muted">Variant {k} ·</span> {label}</span><span className="tabular-nums">{value}%</span></div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                    <div className={`h-full rounded-full ${value === max ? "bg-white" : "bg-white/35"}`} style={{ width: `${(value / max) * 100}%` }} />
                  </div>
                </div>
              ))}
            </div>
          );
        })}
        {tests.length === 0 && <p className="text-sm muted">No tests yet.</p>}
      </div>
    </>
  );
}
