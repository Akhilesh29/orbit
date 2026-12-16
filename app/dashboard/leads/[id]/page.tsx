import Link from "next/link";
import { notFound } from "next/navigation";
import type { LeadStage } from "@prisma/client";
import { PageHeader } from "@/components/Sidebar";
import { ScoreBar } from "@/components/Charts";
import { AiActionButton, SubmitButton } from "@/components/AiButtons";
import { db } from "@/lib/db";
import { getWorkspace } from "@/lib/workspace";
import { fmtINR, stageLabel, timeAgo } from "@/lib/data";
import { deleteLead, scoreLeadAction, updateLead } from "../../actions";

const field = "input mt-1";
const stages = Object.keys(stageLabel) as LeadStage[];
const sources = ["Website", "Referral", "Instagram", "LinkedIn", "Walk-in", "Webinar", "Other"];

export default async function LeadPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { workspace, role } = await getWorkspace();
  const l = await db.lead.findFirst({ where: { id, workspaceId: workspace.id } });
  if (!l) notFound();

  return (
    <>
      <Link href="/dashboard/leads" className="text-xs muted hover:text-white">← Leads</Link>
      <PageHeader title={l.name} sub={[l.company, l.source, stageLabel[l.stage]].filter(Boolean).join(" · ")} action={
        <div className="flex items-start gap-2">
          <AiActionButton action={scoreLeadAction.bind(null, l.id)} label="✦ Re-score with AI" pending="Scoring…" />
          {role !== "AGENT" && <form action={deleteLead.bind(null, l.id, true)}><button className="btn-ghost">Delete</button></form>}
        </div>
      } />
      <div className="grid gap-4 lg:grid-cols-3">
        <form action={updateLead.bind(null, l.id)} className="card grid gap-4 p-6 sm:grid-cols-2 lg:col-span-2">
          <h2 className="font-medium sm:col-span-2">Details</h2>
          <label className="text-xs muted">Contact name *<input name="name" required defaultValue={l.name} className={field} /></label>
          <label className="text-xs muted">Company<input name="company" defaultValue={l.company ?? ""} className={field} /></label>
          <label className="text-xs muted">Email<input name="email" type="email" defaultValue={l.email ?? ""} className={field} /></label>
          <label className="text-xs muted">Source
            <select name="source" defaultValue={sources.includes(l.source) ? l.source : "Other"} className={field}>{sources.map((s) => <option key={s}>{s}</option>)}</select>
          </label>
          <label className="text-xs muted">Deal value (₹)<input name="value" inputMode="numeric" defaultValue={l.value} className={field} /></label>
          <label className="text-xs muted">Stage
            <select name="stage" defaultValue={l.stage} className={field}>{stages.map((s) => <option key={s} value={s}>{stageLabel[s]}</option>)}</select>
          </label>
          <div className="flex justify-end sm:col-span-2"><div className="w-40"><SubmitButton pending="Saving…">Save changes</SubmitButton></div></div>
        </form>
        <div className="card p-6">
          <h2 className="font-medium">AI lead score</h2>
          <div className="mt-4"><ScoreBar score={l.score} /></div>
          <p className="mt-3 text-sm text-white/70">✦ {l.scoreReason ?? "Not scored yet."}</p>
          <p className="mt-4 text-xs muted">Deal value {fmtINR(l.value)} · updated {timeAgo(l.updatedAt)} · created {timeAgo(l.createdAt)}</p>
          <p className="mt-2 text-xs muted">After editing, re-score so the AI sees the latest details.</p>
        </div>
      </div>
    </>
  );
}
