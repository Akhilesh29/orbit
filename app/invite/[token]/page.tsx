import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { Logo } from "@/components/Logo";
import { SubmitButton } from "@/components/AiButtons";
import { roleLabel } from "@/lib/data";
import { acceptInvite } from "@/app/dashboard/team-actions";

export default async function InvitePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect(`/signup?callbackUrl=/invite/${token}`);

  const invite = await db.invite.findUnique({ where: { token }, include: { workspace: true } });
  const valid = invite && !invite.usedAt && invite.expiresAt > new Date();
  const already = invite && (await db.member.findUnique({ where: { userId_workspaceId: { userId: session.user.id, workspaceId: invite.workspaceId } } }));

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm text-center">
        <div className="flex justify-center"><Logo /></div>
        {valid || already ? (
          <>
            <h1 className="mt-10 text-3xl font-semibold tracking-tight">Join {invite!.workspace.name}</h1>
            <p className="mt-2 text-sm muted">
              {already ? "You're already a member of this workspace." : `You've been invited as ${roleLabel[invite!.role]}. Signed in as ${session.user.email}.`}
            </p>
            <form action={acceptInvite.bind(null, token)} className="mt-10">
              <SubmitButton pending="Joining…">{already ? "Open workspace" : "Join workspace"}</SubmitButton>
            </form>
          </>
        ) : (
          <>
            <h1 className="mt-10 text-3xl font-semibold tracking-tight">Invite unavailable</h1>
            <p className="mt-2 text-sm muted">This invite link has expired, was already used, or was revoked. Ask your admin for a new one.</p>
            <Link href="/dashboard" className="btn-ghost mt-10 w-full">Go to my dashboard</Link>
          </>
        )}
      </div>
    </main>
  );
}
