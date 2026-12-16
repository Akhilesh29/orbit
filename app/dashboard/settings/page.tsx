import { PageHeader } from "@/components/Sidebar";
import { RoleSelect } from "@/components/RoleSelect";
import { db } from "@/lib/db";
import { getWorkspace } from "@/lib/workspace";

export default async function Settings() {
  const { workspace, user, role } = await getWorkspace();
  const members = await db.member.findMany({ where: { workspaceId: workspace.id }, include: { user: true }, orderBy: { createdAt: "asc" } });
  return (
    <>
      <PageHeader title="Settings" sub={`${workspace.name} · ${workspace.plan} plan`} />
      <div className="grid gap-4 lg:grid-cols-2">
        <div className="card p-6">
          <div className="flex justify-between"><h2 className="font-medium">Team</h2>
            <button disabled title="Coming soon" className="btn-ghost !py-1.5 !text-xs opacity-50">Invite</button></div>
          <div className="mt-4 divide-y divide-white/10">
            {members.map((m) => (
              <div key={m.id} className="flex items-center justify-between py-3 text-sm">
                <div><p>{m.user.name ?? m.user.email}{m.userId === user.id && <span className="muted"> (you)</span>}</p><p className="text-xs muted">{m.user.email}</p></div>
                <RoleSelect memberId={m.id} role={m.role} disabled={role !== "OWNER" || m.userId === user.id} />
              </div>
            ))}
          </div>
        </div>
        <div className="card p-6">
          <h2 className="font-medium">Security</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {[["Google sign-in", "Enabled"], ["Role-based access", "Owner · Admin · Manager · Agent"], ["Data isolation", "Per-workspace"], ["Audit log", "Coming soon"]].map(([k, v]) => (
              <li key={k} className="flex justify-between border-b border-white/5 pb-3"><span>{k}</span><span className="muted">{v}</span></li>
            ))}
          </ul>
        </div>
      </div>
    </>
  );
}
