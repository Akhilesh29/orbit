"use server";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getWorkspace, requireRole } from "@/lib/workspace";
import { abStats } from "@/lib/abtest";
import { audit } from "@/lib/audit";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const n = (f: FormData, k: string) => Math.max(0, parseInt(str(f, k).replace(/[^\d]/g, "") || "0", 10));

function counts(f: FormData) {
  const c = { visitorsA: n(f, "visitorsA"), conversionsA: n(f, "conversionsA"), visitorsB: n(f, "visitorsB"), conversionsB: n(f, "conversionsB") };
  // Conversions can't exceed visitors.
  c.conversionsA = Math.min(c.conversionsA, c.visitorsA);
  c.conversionsB = Math.min(c.conversionsB, c.visitorsB);
  const s = abStats(c.visitorsA, c.conversionsA, c.visitorsB, c.conversionsB);
  return { ...c, valueA: s.rateA, valueB: s.rateB, confidence: s.confidence, status: s.status };
}

export async function createAbTest(form: FormData) {
  const { workspace, user } = await getWorkspace();
  const name = str(form, "name"), variantA = str(form, "variantA"), variantB = str(form, "variantB");
  if (!name || !variantA || !variantB) return;
  await db.abTest.create({ data: { workspaceId: workspace.id, name, metric: str(form, "metric") || "Conversion rate", variantA, variantB, ...counts(form) } });
  await audit(workspace.id, user.id, "abtest.create", name);
  revalidatePath("/dashboard/ab-tests");
}

export async function updateAbTest(id: string, form: FormData) {
  const { workspace, user } = await getWorkspace();
  const t = await db.abTest.findFirst({ where: { id, workspaceId: workspace.id } });
  if (!t) return;
  await db.abTest.update({ where: { id }, data: counts(form) });
  await audit(workspace.id, user.id, "abtest.update", t.name);
  revalidatePath("/dashboard/ab-tests");
}

export async function deleteAbTest(id: string) {
  const { workspace, user } = await requireRole("MANAGER");
  const t = await db.abTest.findFirst({ where: { id, workspaceId: workspace.id } });
  if (!t) return;
  await db.abTest.delete({ where: { id } });
  await audit(workspace.id, user.id, "abtest.delete", t.name);
  revalidatePath("/dashboard/ab-tests");
}
