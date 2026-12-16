"use server";
import { revalidatePath } from "next/cache";
import type { LeadStage, Role, Segment } from "@prisma/client";
import { db } from "@/lib/db";
import { getWorkspace, requireRole } from "@/lib/workspace";
import { pipeline, segments, stageLabel } from "@/lib/data";
import { aiErrorMessage, scoreLead } from "@/lib/ai";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const int = (f: FormData, k: string) => Math.max(0, parseInt(str(f, k).replace(/[^\d]/g, "") || "0", 10));

// ─── Customers ────────────────────────────────────────────────
export async function createCustomer(form: FormData) {
  const { workspace } = await getWorkspace();
  const name = str(form, "name");
  if (!name) return;
  const segment = str(form, "segment") as Segment;
  const customer = await db.customer.create({
    data: {
      workspaceId: workspace.id,
      name,
      email: str(form, "email") || null,
      phone: str(form, "phone") || null,
      city: str(form, "city") || null,
      language: str(form, "language") || "English",
      segment: segments.includes(segment) ? segment : "NEW",
    },
  });
  if (form.get("autoSegment") === "on") {
    const { segmentCustomers } = await import("@/lib/segmentation");
    await segmentCustomers(workspace, [customer.id]).catch((e) => console.error("[ai] segmentation failed:", e));
  }
  revalidatePath("/dashboard", "layout");
}

/** Re-segment every customer and refresh AI audiences. Returns a status line for the UI. */
export async function runSegmentation(): Promise<{ ok: boolean; message: string }> {
  const { workspace } = await requireRole("MANAGER");
  const { segmentCustomers, discoverAudiences } = await import("@/lib/segmentation");
  try {
    const [{ updated, changed }, audiences] = await Promise.all([segmentCustomers(workspace), discoverAudiences(workspace)]);
    revalidatePath("/dashboard", "layout");
    return { ok: true, message: `Segmented ${updated} customers (${changed} changed) and found ${audiences} audiences.` };
  } catch (e) {
    console.error("[ai] segmentation failed:", e);
    revalidatePath("/dashboard", "layout"); // some batches may have succeeded
    return { ok: false, message: aiErrorMessage(e) };
  }
}

export async function deleteAudience(id: string) {
  const { workspace } = await requireRole("MANAGER");
  await db.audience.deleteMany({ where: { id, workspaceId: workspace.id } });
  revalidatePath("/dashboard", "layout");
}

export async function deleteCustomer(id: string) {
  const { workspace } = await requireRole("MANAGER");
  await db.customer.deleteMany({ where: { id, workspaceId: workspace.id } });
  revalidatePath("/dashboard", "layout");
}

// ─── Leads ────────────────────────────────────────────────────
export async function createLead(form: FormData) {
  const { workspace } = await getWorkspace();
  const name = str(form, "name");
  if (!name) return;
  const lead = await db.lead.create({
    data: {
      workspaceId: workspace.id,
      name,
      company: str(form, "company") || null,
      email: str(form, "email") || null,
      source: str(form, "source") || "Website",
      value: int(form, "value"),
      score: 50,
      scoreReason: "Not scored yet. Click ✦ to score.",
    },
  });
  await rescore(lead.id, workspace.id, workspace.name).catch((e) => console.error("[ai] scoring failed:", e));
  revalidatePath("/dashboard", "layout");
}

async function rescore(id: string, workspaceId: string, business: string) {
  const lead = await db.lead.findFirst({ where: { id, workspaceId } });
  if (!lead) return;
  const { score, reason } = await scoreLead({ ...lead, stage: stageLabel[lead.stage] }, business);
  await db.lead.update({ where: { id }, data: { score, scoreReason: reason } });
}

/** Re-score one lead with Claude. Returns an error message for the UI, if any. */
export async function scoreLeadAction(id: string): Promise<string | null> {
  const { workspace } = await getWorkspace();
  try {
    await rescore(id, workspace.id, workspace.name);
  } catch (e) {
    console.error("[ai] scoring failed:", e);
    return aiErrorMessage(e);
  }
  revalidatePath("/dashboard", "layout");
  return null;
}

export async function moveLead(id: string, stage: LeadStage) {
  const { workspace } = await getWorkspace();
  if (!pipeline.includes(stage) && stage !== "LOST") return;
  await db.lead.updateMany({ where: { id, workspaceId: workspace.id }, data: { stage } });
  revalidatePath("/dashboard", "layout");
}

export async function deleteLead(id: string) {
  const { workspace } = await requireRole("MANAGER");
  await db.lead.deleteMany({ where: { id, workspaceId: workspace.id } });
  revalidatePath("/dashboard", "layout");
}

// ─── Campaigns ────────────────────────────────────────────────
export async function saveCampaign(input: { name: string; channel: string; segment: Segment | null; audienceId: string | null; language: string; content: string }) {
  const { workspace } = await getWorkspace();
  if (!input.content.trim()) return;
  const audience = input.audienceId ? await db.audience.findFirst({ where: { id: input.audienceId, workspaceId: workspace.id } }) : null;
  await db.campaign.create({
    data: {
      workspaceId: workspace.id,
      name: input.name.trim() || "Untitled campaign",
      channel: input.channel,
      segment: input.segment && segments.includes(input.segment) ? input.segment : null,
      audienceId: audience?.id ?? null,
      language: input.language,
      content: input.content,
    },
  });
  revalidatePath("/dashboard/campaigns");
}

// ─── Team ─────────────────────────────────────────────────────
export async function updateMemberRole(memberId: string, role: Role) {
  const { workspace, user } = await requireRole("OWNER");
  const target = await db.member.findFirst({ where: { id: memberId, workspaceId: workspace.id } });
  if (!target || target.userId === user.id) return; // owners can't demote themselves
  await db.member.update({ where: { id: target.id }, data: { role } });
  revalidatePath("/dashboard/settings");
}

// ─── AI insights ──────────────────────────────────────────────
export async function refreshInsights(): Promise<string | null> {
  const { getInsights } = await import("@/lib/insights");
  const { workspace } = await getWorkspace();
  const res = await getInsights(workspace, { force: true });
  revalidatePath("/dashboard");
  return res.notice ?? null;
}
