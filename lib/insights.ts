import "server-only";
import { createHash } from "node:crypto";
import type { Workspace } from "@prisma/client";
import { db } from "@/lib/db";
import { audienceWhere } from "@/lib/audience";
import { consumeAi } from "@/lib/quota";
import { aiErrorMessage, generateInsights, type Insight } from "@/lib/ai";
import { fmtINR, segmentLabel, stageLabel } from "@/lib/data";

const daysSince = (d: Date) => Math.floor((Date.now() - d.getTime()) / 86_400_000);
const HOUR = 3_600_000;

/** A compact, AI-friendly summary of the workspace's CRM data. */
async function buildSnapshot(workspaceId: string) {
  const w = { workspaceId };
  const [customers, leads, campaigns, tests] = await Promise.all([
    db.customer.findMany({ where: w, orderBy: { ltv: "desc" } }),
    db.lead.findMany({ where: w, orderBy: { score: "desc" } }),
    db.campaign.findMany({ where: w, orderBy: { createdAt: "desc" }, take: 10 }),
    db.abTest.findMany({ where: w, orderBy: { createdAt: "desc" }, take: 5 }),
  ]);
  const audiences = await db.audience.findMany({ where: w });
  const audienceSizes = await Promise.all(audiences.map((a) => db.customer.count({ where: audienceWhere(workspaceId, a.filters) })));

  const bySegment = Object.fromEntries(
    Object.entries(segmentLabel).map(([k, label]) => {
      const cs = customers.filter((c) => c.segment === k);
      return [label, { customers: cs.length, totalLtv: cs.reduce((a, c) => a + c.ltv, 0) }];
    }),
  );
  const languages: Record<string, number> = {};
  for (const c of customers) languages[c.language] = (languages[c.language] ?? 0) + 1;
  const open = leads.filter((l) => l.stage !== "WON" && l.stage !== "LOST");

  return {
    customers: {
      total: customers.length,
      bySegment,
      languages,
      atRisk: customers.filter((c) => c.segment === "AT_RISK").slice(0, 8)
        .map((c) => ({ name: c.name, city: c.city, ltv: c.ltv, orders: c.orders, daysSinceSeen: daysSince(c.lastSeenAt) })),
      topByValue: customers.slice(0, 5).map((c) => ({ name: c.name, segment: segmentLabel[c.segment], ltv: c.ltv, daysSinceSeen: daysSince(c.lastSeenAt) })),
      inactive30d: customers.filter((c) => daysSince(c.lastSeenAt) >= 30).length,
    },
    leads: {
      byStage: Object.fromEntries(Object.entries(stageLabel).map(([k, label]) => {
        const ls = leads.filter((l) => l.stage === k);
        return [label, { count: ls.length, value: ls.reduce((a, l) => a + l.value, 0) }];
      })),
      topOpen: open.slice(0, 8).map((l) => ({
        name: l.name, company: l.company, stage: stageLabel[l.stage], score: l.score, value: l.value,
        source: l.source, daysSinceUpdate: daysSince(l.updatedAt), scoreReason: l.scoreReason,
      })),
    },
    campaigns: campaigns.map((c) => ({
      name: c.name, channel: c.channel, language: c.language, segment: c.segment && segmentLabel[c.segment],
      status: c.status, sent: c.sent, openRatePct: c.openRate, conversionPct: c.convRate,
    })),
    audiences: audiences.map((a, i) => ({ name: a.name, customers: audienceSizes[i], suggestion: a.suggestion })),
    abTests: tests.map((t) => ({ name: t.name, metric: t.metric, a: [t.variantA, t.valueA], b: [t.variantB, t.valueB], confidencePct: t.confidence, status: t.status })),
  };
}

/** Rule-based insights, used when AI is unavailable. */
function ruleInsights(s: Awaited<ReturnType<typeof buildSnapshot>>): Insight[] {
  const out: Insight[] = [];
  const hot = s.leads.topOpen.filter((l) => l.score >= 80);
  if (hot.length) out.push({ priority: "high", title: `${hot.length} hot lead${hot.length > 1 ? "s" : ""} to follow up`, detail: `${hot[0].name} (${hot[0].company ?? "no company"}) scores ${hot[0].score}, worth ${fmtINR(hot[0].value)}.`, action: `Contact ${hot[0].name.split(" ")[0]} today`, link: "/dashboard/leads" });
  if (s.customers.atRisk.length) out.push({ priority: "medium", title: `${s.customers.atRisk.length} customers at risk`, detail: `${s.customers.atRisk.map((c) => c.name.split(" ")[0]).join(", ")} haven't been active recently.`, action: "Send a win-back offer", link: "/dashboard/customers?segment=AT_RISK" });
  const pipeline = s.leads.topOpen.reduce((a, l) => a + l.value, 0);
  out.push({ priority: "low", title: "Open pipeline", detail: `${s.leads.topOpen.length} open leads worth ${fmtINR(pipeline)}.`, action: "Review your pipeline", link: "/dashboard/leads" });
  return out;
}

export type InsightResult = {
  items: Insight[];
  source: "ai" | "rules";
  generatedAt: Date | null;
  notice?: string; // shown when AI failed
};

/**
 * Cached AI insights. The model is called only when forced, or when the data changed
 * and the cached copy is over an hour old (or there's no cache yet).
 */
export async function getInsights(workspace: Pick<Workspace, "id" | "name">, { force = false } = {}): Promise<InsightResult> {
  const snapshot = await buildSnapshot(workspace.id);
  const hash = createHash("sha256").update(JSON.stringify(snapshot)).digest("hex");
  const cached = await db.insightReport.findUnique({ where: { workspaceId: workspace.id } });

  const fresh = cached && (cached.dataHash === hash || Date.now() - cached.createdAt.getTime() < HOUR);
  if (cached && fresh && !force) return { items: cached.items as Insight[], source: "ai", generatedAt: cached.createdAt };

  try {
    await consumeAi(workspace.id);
    const items = await generateInsights(snapshot, workspace.name);
    const report = await db.insightReport.upsert({
      where: { workspaceId: workspace.id },
      create: { workspaceId: workspace.id, items, dataHash: hash },
      update: { items, dataHash: hash, createdAt: new Date() },
    });
    return { items, source: "ai", generatedAt: report.createdAt };
  } catch (e) {
    console.error("[ai] insights failed:", e);
    const notice = aiErrorMessage(e);
    if (cached) return { items: cached.items as Insight[], source: "ai", generatedAt: cached.createdAt, notice: `Showing earlier insights. ${notice}` };
    return { items: ruleInsights(snapshot), source: "rules", generatedAt: null, notice };
  }
}
