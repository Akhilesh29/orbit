"use server";
import { randomBytes } from "node:crypto";
import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { getWorkspace, requireRole, WS_COOKIE } from "@/lib/workspace";
import { audit } from "@/lib/audit";

const INVITE_DAYS = 7;
const setWorkspaceCookie = async (id: string) =>
  (await cookies()).set(WS_COOKIE, id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });

// ─── Invites ──────────────────────────────────────────────────
/** Create a single-use invite link token. Only owners can invite admins. */
export async function createInvite(role: Role): Promise<{ token?: string; error?: string }> {
  const { workspace, user, role: myRole } = await requireRole("ADMIN");
  if (role === "OWNER") return { error: "Workspaces have one owner." };
  if (role === "ADMIN" && myRole !== "OWNER") return { error: "Only the owner can invite admins." };
  const token = randomBytes(24).toString("base64url");
  await db.invite.create({ data: { token, workspaceId: workspace.id, role, createdById: user.id, expiresAt: new Date(Date.now() + INVITE_DAYS * 86_400_000) } });
  await audit(workspace.id, user.id, "invite.create", role);
  revalidatePath("/dashboard/settings");
  return { token };
}

export async function revokeInvite(id: string) {
  const { workspace, user } = await requireRole("ADMIN");
  const { count } = await db.invite.deleteMany({ where: { id, workspaceId: workspace.id, usedAt: null } });
  if (count) await audit(workspace.id, user.id, "invite.revoke");
  revalidatePath("/dashboard/settings");
}

/** Join the invite's workspace as the signed-in user, then open it. */
export async function acceptInvite(token: string) {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) redirect(`/signin?callbackUrl=/invite/${token}`);

  const invite = await db.invite.findUnique({ where: { token } });
  if (!invite || invite.usedAt || invite.expiresAt < new Date()) redirect(`/invite/${token}`);

  const existing = await db.member.findUnique({ where: { userId_workspaceId: { userId, workspaceId: invite.workspaceId } } });
  if (!existing) {
    await db.$transaction([
      db.member.create({ data: { userId, workspaceId: invite.workspaceId, role: invite.role } }),
      db.invite.update({ where: { id: invite.id }, data: { usedAt: new Date(), usedById: userId } }),
    ]);
    await audit(invite.workspaceId, userId, "invite.accept", invite.role);
  }
  await setWorkspaceCookie(invite.workspaceId);
  redirect("/dashboard");
}

// ─── Members & workspaces ─────────────────────────────────────
export async function removeMember(memberId: string) {
  const { workspace, user } = await requireRole("OWNER");
  const target = await db.member.findFirst({ where: { id: memberId, workspaceId: workspace.id }, include: { user: true } });
  if (!target || target.userId === user.id) return;
  await db.member.delete({ where: { id: target.id } });
  await audit(workspace.id, user.id, "member.remove", target.user.name ?? target.user.email ?? undefined);
  revalidatePath("/dashboard/settings");
}

export async function switchWorkspace(workspaceId: string) {
  const session = await auth();
  if (!session?.user?.id) redirect("/signin");
  const member = await db.member.findFirst({ where: { userId: session.user.id, workspaceId } });
  if (member) await setWorkspaceCookie(workspaceId);
  redirect("/dashboard");
}

export async function updateWorkspace(form: FormData) {
  const { workspace, user } = await requireRole("ADMIN");
  const name = String(form.get("name") ?? "").trim().slice(0, 80);
  const knowledge = String(form.get("knowledge") ?? "").trim().slice(0, 8000);
  await db.workspace.update({ where: { id: workspace.id }, data: { ...(name && { name }), knowledge: knowledge || null } });
  await audit(workspace.id, user.id, "workspace.update");
  revalidatePath("/dashboard", "layout");
}

/** Delete all demo records created when the workspace was set up. */
export async function clearSampleData() {
  const { workspace, user } = await requireRole("ADMIN");
  const w = { workspaceId: workspace.id, sample: true };
  await db.$transaction([
    db.customer.deleteMany({ where: w }),
    db.lead.deleteMany({ where: w }),
    db.campaign.deleteMany({ where: w }),
    db.abTest.deleteMany({ where: w }),
    db.audience.deleteMany({ where: { workspaceId: workspace.id } }), // built from sample customers
    db.insightReport.deleteMany({ where: { workspaceId: workspace.id } }),
  ]);
  await audit(workspace.id, user.id, "sample.clear");
  revalidatePath("/dashboard", "layout");
}

/** Whether the current workspace still contains sample records. */
export async function hasSampleData() {
  const { workspace } = await getWorkspace();
  const w = { workspaceId: workspace.id, sample: true };
  const [c, l] = await Promise.all([db.customer.count({ where: w }), db.lead.count({ where: w })]);
  return c + l > 0;
}
