import { PageHeader } from "@/components/Sidebar";
import { RoleSelect } from "@/components/RoleSelect";
import { SubmitButton } from "@/components/AiButtons";
import { ClearSampleButton, InviteCreator } from "@/components/TeamControls";
import { ChangePassword } from "@/components/ChangePassword";
import { db } from "@/lib/db";
import { getWorkspace } from "@/lib/workspace";
import { aiUsageToday } from "@/lib/quota";
import { auditLabel } from "@/lib/audit";
import { roleLabel, timeAgo } from "@/lib/data";
import { removeMember, revokeInvite, updateWorkspace } from "../team-actions";

export default async function Settings() {
  const { workspace, user, role } = await getWorkspace();
  const w = { workspaceId: workspace.id };
  const [members, invites, logs, usage, sampleCount] = await Promise.all([
    db.member.findMany({ where: w, include: { user: true }, orderBy: { createdAt: "asc" } }),
    db.invite.findMany({ where: { ...w, usedAt: null, expiresAt: { gt: new Date() } }, orderBy: { createdAt: "desc" } }),
    db.auditLog.findMany({ where: w, orderBy: { createdAt: "desc" }, take: 25 }),
    aiUsageToday(workspace.id),
    Promise.all([db.customer.count({ where: { ...w, sample: true } }), db.lead.count({ where: { ...w, sample: true } })]).then(([a, b]) => a + b),
  ]);
  const names = new Map(members.map((m) => [m.userId, m.user.name ?? m.user.email ?? "Someone"]));
  const isAdmin = role === "OWNER" || role === "ADMIN";

  return (
    <>
      <PageHeader title="Settings" sub={`${workspace.name} · ${workspace.plan} plan · You are ${roleLabel[role]}`} />
      <div className="grid gap-4 lg:grid-cols-2">
        {/* Workspace & knowledge base */}
        <form action={updateWorkspace} className="card p-6 lg:col-span-2">
          <h2 className="font-medium">Workspace</h2>
          <div className="mt-4 grid gap-4 md:grid-cols-3">
            <div>
              <label className="text-xs muted">Business name</label>
              <input name="name" defaultValue={workspace.name} disabled={!isAdmin} className="input mt-1" />
              <p className="mt-2 text-xs muted">Used by the AI in campaigns and chat replies.</p>
            </div>
            <div className="md:col-span-2">
              <label className="text-xs muted">✦ Knowledge base: facts the AI may use</label>
              <textarea name="knowledge" defaultValue={workspace.knowledge ?? ""} disabled={!isAdmin} rows={6} maxLength={8000}
                placeholder={"What you sell, prices, delivery areas and times, return & refund policy, store hours, payment options…\ne.g. Free delivery above ₹999 in Delhi NCR (2–3 days). Returns within 7 days, unused items only."}
                className="input mt-1 resize-y leading-relaxed" />
              <p className="mt-2 text-xs muted">The support chat answers only from this; without it, it won't state prices or policies.</p>
            </div>
          </div>
          {isAdmin && <div className="mt-4 flex justify-end"><div className="w-40"><SubmitButton pending="Saving…">Save</SubmitButton></div></div>}
        </form>

        {/* Team */}
        <div className="card p-6">
          <h2 className="font-medium">Team <span className="muted">{members.length}</span></h2>
          <div className="mt-4 divide-y divide-white/10">
            {members.map((m) => (
              <div key={m.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div className="min-w-0"><p className="truncate">{m.user.name ?? m.user.email}{m.userId === user.id && <span className="muted"> (you)</span>}</p><p className="truncate text-xs muted">{m.user.email}</p></div>
                <div className="flex shrink-0 items-center gap-2">
                  <RoleSelect memberId={m.id} role={m.role} disabled={role !== "OWNER" || m.userId === user.id} />
                  {role === "OWNER" && m.userId !== user.id && (
                    <form action={removeMember.bind(null, m.id)}><button className="text-xs text-white/40 hover:text-white">Remove</button></form>
                  )}
                </div>
              </div>
            ))}
          </div>
          {isAdmin && <InviteCreator canInviteAdmin={role === "OWNER"} />}
          {isAdmin && invites.length > 0 && (
            <div className="mt-4">
              <p className="text-xs muted">Pending invites</p>
              {invites.map((i) => (
                <div key={i.id} className="flex items-center justify-between py-2 text-xs">
                  <span>{roleLabel[i.role]} · expires {i.expiresAt.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}</span>
                  <form action={revokeInvite.bind(null, i.id)}><button className="text-white/40 hover:text-white">Revoke</button></form>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="space-y-4">
          {/* AI usage */}
          <div className="card p-6">
            <div className="flex justify-between"><h2 className="font-medium">AI usage today</h2><span className="text-sm tabular-nums">{usage.used} / {usage.limit}</span></div>
            <div className="mt-3 h-2 rounded-full bg-white/10"><div className="h-full rounded-full bg-white" style={{ width: `${(usage.used / usage.limit) * 100}%` }} /></div>
            <p className="mt-2 text-xs muted">AI requests across the workspace. Resets at midnight UTC.</p>
          </div>
          {/* Sample data */}
          {isAdmin && sampleCount > 0 && (
            <div className="card p-6">
              <h2 className="font-medium">Sample data</h2>
              <p className="mt-1 text-sm muted">{sampleCount} sample customers and leads were added so you could explore. Remove them before adding real data.</p>
              <div className="mt-4"><ClearSampleButton /></div>
            </div>
          )}
          <ChangePassword />
          {/* Security */}
          <div className="card p-6">
            <h2 className="font-medium">Security</h2>
            <ul className="mt-4 space-y-3 text-sm">
              {[["Sign-in", "Email & password"], ["Lockout", "15 min after 5 failed attempts"], ["Role-based access", "Owner · Admin · Manager · Agent"], ["Data isolation", "Per workspace"], ["Activity log", "Below"]].map(([k, v]) => (
                <li key={k} className="flex justify-between border-b border-white/5 pb-3"><span>{k}</span><span className="muted">{v}</span></li>
              ))}
            </ul>
          </div>
        </div>

        {/* Audit log */}
        <div className="card p-6 lg:col-span-2">
          <h2 className="font-medium">Activity log</h2>
          <div className="mt-4 divide-y divide-white/5">
            {logs.map((l) => (
              <div key={l.id} className="flex items-center justify-between gap-4 py-2.5 text-sm">
                <p className="min-w-0 truncate"><span>{(l.userId && names.get(l.userId)) ?? "Someone"}</span> <span className="muted">{auditLabel[l.action] ?? l.action}</span>{l.detail && <span className="text-white/70"> · {l.detail}</span>}</p>
                <span className="shrink-0 text-xs muted">{timeAgo(l.createdAt)}</span>
              </div>
            ))}
            {logs.length === 0 && <p className="py-4 text-sm muted">No activity yet.</p>}
          </div>
        </div>
      </div>
    </>
  );
}
