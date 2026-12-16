import { resolveWorkspace } from "@/lib/workspace";
import { db } from "@/lib/db";
import { toCsv } from "@/lib/csv";
import { stageLabel } from "@/lib/data";

export async function GET() {
  const ctx = await resolveWorkspace();
  if (!ctx) return new Response("Sign in required", { status: 401 });
  const day = (d: Date) => d.toISOString().slice(0, 10);
  const leads = await db.lead.findMany({ where: { workspaceId: ctx.workspace.id }, orderBy: { score: "desc" } });
  const rows = [
    ["name", "company", "email", "source", "stage", "value", "ai_score", "ai_reason", "created_at", "updated_at"],
    ...leads.map((l) => [l.name, l.company, l.email, l.source, stageLabel[l.stage], l.value, l.score, l.scoreReason, day(l.createdAt), day(l.updatedAt)]),
  ];
  return new Response("﻿" + toCsv(rows), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="orbit-leads-${day(new Date())}.csv"`, "Cache-Control": "no-store" },
  });
}
