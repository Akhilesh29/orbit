import "server-only";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import type { Role } from "@prisma/client";
import { auth } from "@/auth";
import { db } from "@/lib/db";
import { seedWorkspace } from "@/lib/seed";

/** Cookie holding the workspace the user last switched to. */
export const WS_COOKIE = "orbit_ws";

/**
 * The signed-in user's current workspace, or null when signed out. The
 * workspace comes from the orbit_ws cookie when the user belongs to it,
 * otherwise their oldest membership. On first visit a workspace is created
 * with the user as OWNER and filled with sample data.
 */
export const resolveWorkspace = cache(async () => {
  const session = await auth();
  const userId = session?.user?.id;
  if (!userId) return null;

  const preferred = (await cookies()).get(WS_COOKIE)?.value;
  let member =
    (preferred && (await db.member.findFirst({ where: { userId, workspaceId: preferred }, include: { workspace: true } }))) ||
    (await db.member.findFirst({ where: { userId }, include: { workspace: true }, orderBy: { createdAt: "asc" } }));

  if (!member) {
    const user = await db.user.findUnique({ where: { id: userId } });
    if (!user) return null; // stale session for a deleted user
    const first = user.name?.split(" ")[0];
    member = await db.member.create({
      data: {
        role: "OWNER",
        user: { connect: { id: userId } },
        workspace: { create: { name: first ? `${first}'s Workspace` : "My Workspace" } },
      },
      include: { workspace: true },
    });
    await seedWorkspace(member.workspaceId);
  }

  return { user: session!.user, workspace: member.workspace, role: member.role };
});

/** Like resolveWorkspace, but sends signed-out users to /signin. */
export const getWorkspace = cache(async () => {
  const ctx = await resolveWorkspace();
  if (!ctx) redirect("/signin");
  return ctx;
});

const rank: Record<Role, number> = { AGENT: 0, MANAGER: 1, ADMIN: 2, OWNER: 3 };

/** Throws unless the current user has at least `min` role. */
export async function requireRole(min: Role) {
  const ctx = await getWorkspace();
  if (rank[ctx.role] < rank[min]) throw new Error(`Requires ${min} role`);
  return ctx;
}
