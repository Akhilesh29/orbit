import "server-only";
import type { Customer, Workspace } from "@prisma/client";
import { db } from "@/lib/db";
import { classifyCustomers, proposeAudiences, type CustomerRow } from "@/lib/ai";
import { audienceWhere } from "@/lib/audience";
import { segmentLabel } from "@/lib/data";
import { consumeAi } from "@/lib/quota";

type Ws = Pick<Workspace, "id" | "name">;
const daysSince = (d: Date) => Math.floor((Date.now() - d.getTime()) / 86_400_000);
const BATCH = 25; // small batches fit the Groq free tier's per-minute token limit
const PARALLEL = 1;

function median(xs: number[]) {
  if (!xs.length) return 0;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.floor(s.length / 2)];
}

/** A one-line description of the whole base, so segments are judged relative to it. */
async function baseContext(workspaceId: string) {
  const all = await db.customer.findMany({ where: { workspaceId }, select: { ltv: true, orders: true } });
  const ltvs = all.map((c) => c.ltv);
  const top = [...ltvs].sort((a, b) => b - a)[Math.max(0, Math.floor(ltvs.length * 0.2) - 1)] ?? 0;
  return `${all.length} customers; median LTV ₹${median(ltvs)}, top-20% LTV threshold ₹${top}; median orders ${median(all.map((c) => c.orders))}.`;
}

/**
 * AI-assign lifecycle segments. Pass ids to segment specific customers,
 * or omit to segment everyone. Returns how many were updated / changed.
 */
export async function segmentCustomers(workspace: Ws, ids?: string[]) {
  const customers = await db.customer.findMany({ where: { workspaceId: workspace.id, ...(ids && { id: { in: ids } }) } });
  if (!customers.length) return { updated: 0, changed: 0 };
  const context = await baseContext(workspace.id);

  const batches: Customer[][] = [];
  for (let i = 0; i < customers.length; i += BATCH) batches.push(customers.slice(i, i + BATCH));

  await consumeAi(workspace.id, batches.length);
  let updated = 0, changed = 0;
  const run = async (batch: Customer[]) => {
    // Short refs instead of database ids keep the prompt small and unambiguous.
    const byRef = new Map(batch.map((c, i) => [`c${i + 1}`, c]));
    const rows: CustomerRow[] = [...byRef].map(([ref, c]) => ({
      ref, city: c.city, language: c.language, orders: c.orders, ltv: c.ltv,
      daysSinceSeen: daysSince(c.lastSeenAt), daysAsCustomer: daysSince(c.createdAt), notes: c.notes?.slice(0, 200) ?? null,
    }));
    const result = await classifyCustomers(rows, workspace.name, context);
    const now = new Date();
    await db.$transaction(result.flatMap((a) => {
      const c = byRef.get(a.ref);
      if (!c) return []; // ignore refs we didn't send
      byRef.delete(a.ref); // and duplicates
      updated++;
      if (c.segment !== a.segment) changed++;
      return [db.customer.update({ where: { id: c.id }, data: { segment: a.segment, segmentReason: a.reason.trim(), segmentedAt: now } })];
    }));
  };
  for (let i = 0; i < batches.length; i += PARALLEL) await Promise.all(batches.slice(i, i + PARALLEL).map(run));
  return { updated, changed };
}

/** Ask the AI for fresh audiences, replacing previous AI-made ones. Returns how many were kept. */
export async function discoverAudiences(workspace: Ws) {
  const customers = await db.customer.findMany({ where: { workspaceId: workspace.id }, orderBy: { ltv: "desc" }, take: 400 });
  if (customers.length < 3) return 0;

  const count = (key: (c: Customer) => string | null) => {
    const m: Record<string, number> = {};
    for (const c of customers) { const k = key(c); if (k) m[k] = (m[k] ?? 0) + 1; }
    return m;
  };
  const summary = {
    totalCustomers: await db.customer.count({ where: { workspaceId: workspace.id } }),
    languages: count((c) => c.language),
    cities: count((c) => c.city),
    lifecycle: count((c) => segmentLabel[c.segment]),
    customers: customers.map((c) => ({
      lifecycle: c.segment, city: c.city, language: c.language, orders: c.orders, ltv: c.ltv, daysSinceSeen: daysSince(c.lastSeenAt),
    })),
  };

  await consumeAi(workspace.id);
  const proposals = await proposeAudiences(summary, workspace.name);
  // Keep only audiences whose rules actually match someone.
  const kept: typeof proposals = [];
  for (const p of proposals) {
    if ((await db.customer.count({ where: audienceWhere(workspace.id, p.filters) })) > 0) kept.push(p);
  }
  await db.$transaction([
    db.audience.deleteMany({ where: { workspaceId: workspace.id, source: "ai" } }),
    db.audience.createMany({
      data: kept.map((p) => ({ workspaceId: workspace.id, name: p.name.trim(), description: p.description.trim(), filters: p.filters, suggestion: p.suggestion.trim(), source: "ai" })),
    }),
  ]);
  return kept.length;
}
