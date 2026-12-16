import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { fmtINR, segmentLabel } from "@/lib/data";

/** Rules that define an audience. Null / empty means "any". */
export const AudienceFilters = z.object({
  lifecycle: z.array(z.enum(["NEW", "REPEAT_BUYER", "HIGH_VALUE", "AT_RISK"])).describe("Lifecycle segments to include; empty = any"),
  languages: z.array(z.string()).describe("Exact language names from the data; empty = any"),
  cities: z.array(z.string()).describe("Exact city names from the data; empty = any"),
  minLtv: z.number().nullable().describe("Minimum lifetime value in ₹"),
  maxLtv: z.number().nullable(),
  minOrders: z.number().int().nullable(),
  maxOrders: z.number().int().nullable(),
  seenWithinDays: z.number().int().nullable().describe("Active within the last N days"),
  notSeenForDays: z.number().int().nullable().describe("Inactive for at least N days"),
});
export type AudienceFilters = z.infer<typeof AudienceFilters>;

const ci = (field: "language" | "city", values: string[]): Prisma.CustomerWhereInput =>
  ({ OR: values.map((v) => ({ [field]: { equals: v, mode: "insensitive" } })) });

/** Turn audience rules into a Prisma filter for that workspace's customers. */
export function audienceWhere(workspaceId: string, raw: unknown): Prisma.CustomerWhereInput {
  const parsed = AudienceFilters.safeParse(raw);
  if (!parsed.success) return { workspaceId, id: "__invalid__" }; // matches nobody
  const f = parsed.data;
  const daysAgo = (d: number) => new Date(Date.now() - d * 86_400_000);
  const and: Prisma.CustomerWhereInput[] = [];
  if (f.lifecycle.length) and.push({ segment: { in: f.lifecycle } });
  if (f.languages.length) and.push(ci("language", f.languages));
  if (f.cities.length) and.push(ci("city", f.cities));
  if (f.minLtv != null || f.maxLtv != null) and.push({ ltv: { ...(f.minLtv != null && { gte: f.minLtv }), ...(f.maxLtv != null && { lte: f.maxLtv }) } });
  if (f.minOrders != null || f.maxOrders != null) and.push({ orders: { ...(f.minOrders != null && { gte: f.minOrders }), ...(f.maxOrders != null && { lte: f.maxOrders }) } });
  if (f.seenWithinDays != null) and.push({ lastSeenAt: { gte: daysAgo(f.seenWithinDays) } });
  if (f.notSeenForDays != null) and.push({ lastSeenAt: { lt: daysAgo(f.notSeenForDays) } });
  return { workspaceId, AND: and };
}

/** Short human-readable chips, e.g. ["Hindi", "₹30,000+ LTV", "Active in 30d"]. */
export function describeFilters(raw: unknown): string[] {
  const parsed = AudienceFilters.safeParse(raw);
  if (!parsed.success) return ["Invalid rules"];
  const f = parsed.data;
  const chips: string[] = [];
  if (f.lifecycle.length) chips.push(f.lifecycle.map((s) => segmentLabel[s]).join(" / "));
  if (f.languages.length) chips.push(f.languages.join(" / "));
  if (f.cities.length) chips.push(f.cities.length > 3 ? `${f.cities.length} cities` : f.cities.join(" / "));
  if (f.minLtv != null && f.maxLtv != null) chips.push(`${fmtINR(f.minLtv)}–${fmtINR(f.maxLtv)} LTV`);
  else if (f.minLtv != null) chips.push(`${fmtINR(f.minLtv)}+ LTV`);
  else if (f.maxLtv != null) chips.push(`≤ ${fmtINR(f.maxLtv)} LTV`);
  if (f.minOrders != null && f.maxOrders != null) chips.push(`${f.minOrders}–${f.maxOrders} orders`);
  else if (f.minOrders != null) chips.push(`${f.minOrders}+ orders`);
  else if (f.maxOrders != null) chips.push(`≤ ${f.maxOrders} orders`);
  if (f.seenWithinDays != null) chips.push(`Active in ${f.seenWithinDays}d`);
  if (f.notSeenForDays != null) chips.push(`Inactive ${f.notSeenForDays}d+`);
  return chips.length ? chips : ["All customers"];
}
