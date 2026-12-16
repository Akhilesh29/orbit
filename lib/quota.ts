import "server-only";
import { db } from "@/lib/db";

/** Max AI calls per workspace per UTC day. Override with AI_DAILY_LIMIT. */
export const AI_DAILY_LIMIT = Math.max(1, Number(process.env.AI_DAILY_LIMIT) || 300);

export class AiLimitError extends Error {
  constructor() {
    super(`Daily AI limit reached (${AI_DAILY_LIMIT} requests). It resets at midnight UTC.`);
    this.name = "AiLimitError";
  }
}

const today = () => new Date().toISOString().slice(0, 10);

/** Count `n` AI calls against the workspace's daily quota; throws AiLimitError when over. */
export async function consumeAi(workspaceId: string, n = 1) {
  const day = today();
  const row = await db.aiUsage.upsert({
    where: { workspaceId_day: { workspaceId, day } },
    create: { workspaceId, day, count: n },
    update: { count: { increment: n } },
  });
  if (row.count > AI_DAILY_LIMIT) throw new AiLimitError();
}

export async function aiUsageToday(workspaceId: string) {
  const row = await db.aiUsage.findUnique({ where: { workspaceId_day: { workspaceId, day: today() } } });
  return { used: Math.min(row?.count ?? 0, AI_DAILY_LIMIT), limit: AI_DAILY_LIMIT };
}
