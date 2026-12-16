import { getWorkspace } from "@/lib/workspace";
import { db } from "@/lib/db";
import { Sidebar } from "@/components/Sidebar";
import { UserMenu } from "@/components/UserMenu";
import { roleLabel } from "@/lib/data";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, workspace, role } = await getWorkspace(); // redirects to /signin if signed out
  const memberships = await db.member.findMany({ where: { userId: user.id }, include: { workspace: { select: { id: true, name: true } } }, orderBy: { createdAt: "asc" } });
  return (
    <div className="min-h-screen md:flex">
      <Sidebar footer={<UserMenu user={user} workspace={`${workspace.name} · ${roleLabel[role]}`} current={workspace.id} workspaces={memberships.map((m) => m.workspace)} />} />
      <main className="min-w-0 flex-1 px-4 py-6 sm:px-6 md:px-10 md:py-8">{children}</main>
    </div>
  );
}
