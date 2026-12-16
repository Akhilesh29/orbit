import Link from "next/link";
import { PageHeader } from "@/components/Sidebar";
import { ScoreBar } from "@/components/Charts";
import { db } from "@/lib/db";
import { getWorkspace } from "@/lib/workspace";
import { fmtINR, pipeline, stageLabel } from "@/lib/data";
import { createLead, deleteLead, moveLead } from "../actions";
import { ScoreButton, SubmitButton } from "@/components/AiButtons";

export default async function Leads() {
  const { workspace, role } = await getWorkspace();
  const leads = await db.lead.findMany({ where: { workspaceId: workspace.id, stage: { not: "LOST" } }, orderBy: { score: "desc" } });

  return (
    <>
      <PageHeader title="Leads" sub="Your pipeline, sorted by AI lead score. Click a name to edit, or ✦ to re-score." action={
        <div className="flex items-center gap-2">
        <a href="/api/export/leads" className="btn-ghost">Export</a>
        <details className="relative">
          <summary className="btn-primary cursor-pointer list-none">+ Add lead</summary>
          <form action={createLead} className="card absolute right-0 z-10 mt-2 w-80 space-y-3 bg-black p-5">
            <input name="name" required placeholder="Contact name *" className="input" />
            <input name="company" placeholder="Company" className="input" />
            <input name="email" type="email" placeholder="Email" className="input" />
            <div className="grid grid-cols-2 gap-2">
              <select name="source" className="input">{["Website", "Referral", "Instagram", "LinkedIn", "Walk-in", "Webinar"].map((s) => <option key={s}>{s}</option>)}</select>
              <input name="value" inputMode="numeric" placeholder="Value ₹" className="input" />
            </div>
            <SubmitButton pending="Saving & scoring…">Save lead</SubmitButton>
          </form>
        </details>
        </div>
      } />
      <div className="grid gap-4 overflow-x-auto pb-4 md:grid-cols-5">
        {pipeline.map((s, i) => {
          const col = leads.filter((l) => l.stage === s);
          return (
            <div key={s} className="min-w-56">
              <div className="mb-3 flex items-center justify-between text-sm">
                <span className="font-medium">{stageLabel[s]} <span className="muted">{col.length}</span></span>
                <span className="text-xs muted">{fmtINR(col.reduce((a, l) => a + l.value, 0))}</span>
              </div>
              <div className="space-y-3">
                {col.map((l) => (
                  <div key={l.id} className="card group relative p-4">
                    <Link href={`/dashboard/leads/${l.id}`} className="text-sm font-medium hover:underline">{l.name}</Link>
                    <p className="text-xs muted">{[l.company, l.source].filter(Boolean).join(" · ")}</p>
                    <div className="mt-3"><ScoreBar score={l.score} /></div>
                    {l.scoreReason && <p className="mt-2 text-xs text-white/60">✦ {l.scoreReason}</p>}
                    <div className="mt-3 flex items-center justify-between text-xs">
                      <span className="tabular-nums muted">{fmtINR(l.value)}</span>
                      <div className="flex gap-1 opacity-0 transition group-hover:opacity-100">
                        <ScoreButton id={l.id} />
                        {i > 0 && <form action={moveLead.bind(null, l.id, pipeline[i - 1])}><button title={`Move to ${stageLabel[pipeline[i - 1]]}`} className="rounded-md border border-white/15 px-2 py-0.5 hover:bg-white/10">←</button></form>}
                        {i < pipeline.length - 1 && <form action={moveLead.bind(null, l.id, pipeline[i + 1])}><button title={`Move to ${stageLabel[pipeline[i + 1]]}`} className="rounded-md border border-white/15 px-2 py-0.5 hover:bg-white/10">→</button></form>}
                        <form action={moveLead.bind(null, l.id, "LOST")}><button title="Mark lost" className="rounded-md border border-white/15 px-2 py-0.5 hover:bg-white/10">✕</button></form>
                        {role !== "AGENT" && <form action={deleteLead.bind(null, l.id, false)}><button title="Delete" className="rounded-md border border-white/15 px-2 py-0.5 text-white/50 hover:bg-white/10">Del</button></form>}
                      </div>
                    </div>
                  </div>
                ))}
                {col.length === 0 && <div className="rounded-2xl border border-dashed border-white/10 p-4 text-center text-xs muted">Empty</div>}
              </div>
            </div>
          );
        })}
      </div>
    </>
  );
}
