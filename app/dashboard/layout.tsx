import { getWorkspace } from "@/lib/workspace";
import { Sidebar } from "@/components/Sidebar";
import { UserMenu } from "@/components/UserMenu";
import { roleLabel } from "@/lib/data";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const { user, workspace, role } = await getWorkspace(); // redirects to /signin if signed out
  return (
    <div className="flex min-h-screen">
      <Sidebar footer={<UserMenu user={user} workspace={`${workspace.name} · ${roleLabel[role]}`} />} />
      <main className="min-w-0 flex-1 px-6 py-8 md:px-10">{children}</main>
    </div>
  );
}
