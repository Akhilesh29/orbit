import { PageHeader } from "@/components/Sidebar";
import { SubmitButton } from "@/components/AiButtons";
import { db } from "@/lib/db";
import { getWorkspace } from "@/lib/workspace";
import { abStats } from "@/lib/abtest";
import { createAbTest, deleteAbTest, updateAbTest } from "../abtest-actions";

const num = "input mt-1 tabular-nums";

export default async function ABTests() {
  const { workspace, role } = await getWorkspace();
  const tests = await db.abTest.findMany({ where: { workspaceId: workspace.id }, orderBy: { createdAt: "desc" } });

  return (
    <>
      <PageHeader title="A/B Tests" sub="Enter visitors and conversions per variant. Orbit calculates significance and calls a winner at 95% confidence." action={
        <details className="relative">
          <summary className="btn-primary cursor-pointer list-none">+ New test</summary>
          <form action={createAbTest} className="card absolute right-0 z-10 mt-2 grid w-96 grid-cols-2 gap-3 bg-black p-5">
            <label className="col-span-2 text-xs muted">Test name *<input name="name" required placeholder="Diwali banner" className="input mt-1" /></label>
            <label className="col-span-2 text-xs muted">Metric<input name="metric" placeholder="Click-through" className="input mt-1" /></label>
            <label className="text-xs muted">Variant A *<input name="variantA" required placeholder="Gold lamps" className="input mt-1" /></label>
            <label className="text-xs muted">Variant B *<input name="variantB" required placeholder="Family gifting" className="input mt-1" /></label>
            <label className="text-xs muted">A visitors<input name="visitorsA" inputMode="numeric" placeholder="0" className={num} /></label>
            <label className="text-xs muted">B visitors<input name="visitorsB" inputMode="numeric" placeholder="0" className={num} /></label>
            <label className="text-xs muted">A conversions<input name="conversionsA" inputMode="numeric" placeholder="0" className={num} /></label>
            <label className="text-xs muted">B conversions<input name="conversionsB" inputMode="numeric" placeholder="0" className={num} /></label>
            <div className="col-span-2"><SubmitButton pending="Creating…">Create test</SubmitButton></div>
          </form>
        </details>
      } />
      <div className="grid gap-4 lg:grid-cols-2">
        {tests.map((t) => {
          const s = abStats(t.visitorsA, t.conversionsA, t.visitorsB, t.conversionsB);
          const max = Math.max(s.rateA, s.rateB, 0.0001);
          return (
            <div key={t.id} className="card p-6">
              <div className="flex items-start justify-between gap-3"><h2 className="font-medium">{t.name}</h2><span className="shrink-0 rounded-full border border-white/15 px-2.5 py-1 text-xs">{s.status}</span></div>
              <p className="mt-1 text-xs muted">
                {t.metric} · {s.confidence}% confidence{s.lift != null && ` · B is ${s.lift >= 0 ? "+" : ""}${s.lift}% vs A`}
              </p>
              {([["A", t.variantA, s.rateA, t.conversionsA, t.visitorsA], ["B", t.variantB, s.rateB, t.conversionsB, t.visitorsB]] as const).map(([k, label, rate, conv, vis]) => (
                <div key={k} className="mt-5">
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="truncate"><span className="muted">Variant {k} ·</span> {label}</span>
                    <span className="shrink-0 tabular-nums">{rate}% <span className="text-xs muted">({conv.toLocaleString("en-IN")}/{vis.toLocaleString("en-IN")})</span></span>
                  </div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/10">
                    <div className={`h-full rounded-full ${rate === max && s.confidence >= 95 ? "bg-white" : "bg-white/40"}`} style={{ width: `${(rate / max) * 100}%` }} />
                  </div>
                </div>
              ))}
              <details className="mt-5">
                <summary className="cursor-pointer text-xs muted hover:text-white">Update results</summary>
                <form action={updateAbTest.bind(null, t.id)} className="mt-3 grid grid-cols-2 gap-3">
                  <label className="text-xs muted">A visitors<input name="visitorsA" inputMode="numeric" defaultValue={t.visitorsA} className={num} /></label>
                  <label className="text-xs muted">B visitors<input name="visitorsB" inputMode="numeric" defaultValue={t.visitorsB} className={num} /></label>
                  <label className="text-xs muted">A conversions<input name="conversionsA" inputMode="numeric" defaultValue={t.conversionsA} className={num} /></label>
                  <label className="text-xs muted">B conversions<input name="conversionsB" inputMode="numeric" defaultValue={t.conversionsB} className={num} /></label>
                  <div className="col-span-2 flex items-center justify-between gap-3">
                    <div className="w-36"><SubmitButton pending="Saving…">Save results</SubmitButton></div>
                    {role !== "AGENT" && <button formAction={deleteAbTest.bind(null, t.id)} className="text-xs text-white/40 hover:text-white">Delete test</button>}
                  </div>
                </form>
              </details>
            </div>
          );
        })}
        {tests.length === 0 && <p className="text-sm muted">No tests yet. Create one to compare two versions of a banner, subject line or offer.</p>}
      </div>
    </>
  );
}
