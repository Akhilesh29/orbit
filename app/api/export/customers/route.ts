import { resolveWorkspace } from "@/lib/workspace";
import { db } from "@/lib/db";
import { toCsv } from "@/lib/csv";
import { segmentLabel } from "@/lib/data";

const header = ["name", "email", "phone", "city", "language", "segment", "orders", "ltv", "last_seen", "notes", "ai_segment_reason", "created_at"];

export async function GET(req: Request) {
  const ctx = await resolveWorkspace();
  if (!ctx) return new Response("Sign in required", { status: 401 });
  const template = new URL(req.url).searchParams.has("template");
  const day = (d: Date) => d.toISOString().slice(0, 10);

  const rows = template
    ? [header.slice(0, 10), ["Aarav Sharma", "aarav@example.com", "+91 98100 00000", "Delhi", "Hindi", "Repeat buyer", "14", "48200", "2026-12-01", "Prefers WhatsApp"]]
    : [header, ...(await db.customer.findMany({ where: { workspaceId: ctx.workspace.id }, orderBy: { name: "asc" } })).map((c) => [
        c.name, c.email, c.phone, c.city, c.language, segmentLabel[c.segment], c.orders, c.ltv, day(c.lastSeenAt), c.notes, c.segmentReason, day(c.createdAt),
      ])];

  const name = template ? "orbit-customers-template.csv" : `orbit-customers-${day(new Date())}.csv`;
  return new Response("﻿" + toCsv(rows), { // BOM so Excel reads ₹ and Indic scripts correctly
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="${name}"`, "Cache-Control": "no-store" },
  });
}
