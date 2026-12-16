"use server";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import type { LeadStage, Role, Segment } from "@prisma/client";
import { db } from "@/lib/db";
import { getWorkspace, requireRole } from "@/lib/workspace";
import { pipeline, segments, stageLabel } from "@/lib/data";
import { aiErrorMessage, scoreLead } from "@/lib/ai";
import { consumeAi } from "@/lib/quota";
import { audit } from "@/lib/audit";
import { parseCsv } from "@/lib/csv";

const str = (f: FormData, k: string) => String(f.get(k) ?? "").trim();
const int = (f: FormData, k: string) => Math.max(0, parseInt(str(f, k).replace(/[^\d]/g, "") || "0", 10));
const date = (f: FormData, k: string) => { const d = new Date(str(f, k)); return isNaN(d.getTime()) ? undefined : d; };
const leadStages: LeadStage[] = [...pipeline, "LOST"];

// ─── Customers ────────────────────────────────────────────────
export async function createCustomer(form: FormData) {
  const { workspace, user } = await getWorkspace();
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
  await audit(workspace.id, user.id, "customer.create", name);
  if (form.get("autoSegment") === "on") {
    const { segmentCustomers } = await import("@/lib/segmentation");
    await segmentCustomers(workspace, [customer.id]).catch((e) => console.error("[ai] segmentation failed:", e));
  }
  revalidatePath("/dashboard", "layout");
}

export async function updateCustomer(id: string, form: FormData) {
  const { workspace, user } = await getWorkspace();
  const existing = await db.customer.findFirst({ where: { id, workspaceId: workspace.id } });
  const name = str(form, "name");
  if (!existing || !name) return;
  const segment = str(form, "segment") as Segment;
  const segmentChanged = segments.includes(segment) && segment !== existing.segment;
  await db.customer.update({
    where: { id },
    data: {
      name,
      email: str(form, "email") || null,
      phone: str(form, "phone") || null,
      city: str(form, "city") || null,
      language: str(form, "language") || "English",
      orders: int(form, "orders"),
      ltv: int(form, "ltv"),
      lastSeenAt: date(form, "lastSeenAt"),
      notes: str(form, "notes").slice(0, 5000) || null,
      // A manual segment change overrides the AI's choice.
      ...(segmentChanged && { segment, segmentReason: null, segmentedAt: null }),
    },
  });
  await audit(workspace.id, user.id, "customer.update", name);
  revalidatePath("/dashboard", "layout");
}

/** Re-segment one customer with AI. Returns an error message for the UI, if any. */
export async function segmentOneCustomer(id: string): Promise<string | null> {
  const { workspace } = await getWorkspace();
  const { segmentCustomers } = await import("@/lib/segmentation");
  try {
    await segmentCustomers(workspace, [id]);
  } catch (e) {
    console.error("[ai] segmentation failed:", e);
    return aiErrorMessage(e);
  }
  revalidatePath("/dashboard", "layout");
  return null;
}

export async function deleteCustomer(id: string, goBack: boolean) {
  const { workspace, user } = await requireRole("MANAGER");
  const c = await db.customer.findFirst({ where: { id, workspaceId: workspace.id } });
  if (c) {
    await db.customer.delete({ where: { id } });
    await audit(workspace.id, user.id, "customer.delete", c.name);
  }
  revalidatePath("/dashboard", "layout");
  if (goBack) redirect("/dashboard/customers");
}

// Column aliases accepted in an imported CSV (lowercased, spaces/underscores removed).
const columns: Record<string, string[]> = {
  name: ["name", "fullname", "customername", "customer"],
  email: ["email", "emailaddress", "mail"],
  phone: ["phone", "mobile", "phonenumber", "contact", "whatsapp"],
  city: ["city", "town", "location"],
  language: ["language", "lang", "preferredlanguage"],
  segment: ["segment", "lifecycle", "type"],
  orders: ["orders", "ordercount", "totalorders", "purchases"],
  ltv: ["ltv", "lifetimevalue", "totalspent", "revenue", "totalspend", "spend", "value"],
  lastSeenAt: ["lastseen", "lastorder", "lastorderdate", "lastpurchase", "lastactive", "lastseenat"],
  notes: ["notes", "note", "comments"],
};
const MAX_ROWS = 5000;

/** Import customers from a CSV file. Rows whose email already exists are skipped. */
export async function importCustomers(_prev: { ok: boolean; message: string } | null, form: FormData): Promise<{ ok: boolean; message: string }> {
  const { workspace, user } = await requireRole("MANAGER");
  const file = form.get("file");
  if (!(file instanceof File) || file.size === 0) return { ok: false, message: "Choose a CSV file first." };
  if (file.size > 2 * 1024 * 1024) return { ok: false, message: "File is larger than 2 MB. Split it and import in parts." };

  const rows = parseCsv(await file.text());
  if (rows.length < 2) return { ok: false, message: "The file needs a header row and at least one customer." };
  const header = rows[0].map((h) => h.toLowerCase().replace(/[\s_\-()₹]/g, ""));
  const idx = Object.fromEntries(Object.entries(columns).map(([k, aliases]) => [k, header.findIndex((h) => aliases.includes(h))]));
  if (idx.name < 0) return { ok: false, message: 'No "name" column found. Download the template to see the expected columns.' };
  if (rows.length - 1 > MAX_ROWS) return { ok: false, message: `Up to ${MAX_ROWS.toLocaleString("en-IN")} customers per import.` };

  const get = (r: string[], k: string) => (idx[k] >= 0 ? (r[idx[k]] ?? "").trim() : "");
  const num = (v: string) => Math.max(0, Math.round(Number(v.replace(/[^\d.]/g, "")) || 0));
  const existing = new Set((await db.customer.findMany({ where: { workspaceId: workspace.id, email: { not: null } }, select: { email: true } })).map((c) => c.email!.toLowerCase()));

  let skipped = 0;
  const data = [];
  for (const r of rows.slice(1)) {
    const name = get(r, "name");
    const email = get(r, "email").toLowerCase() || null;
    if (!name || (email && existing.has(email))) { skipped++; continue; }
    if (email) existing.add(email);
    const seg = get(r, "segment").toUpperCase().replace(/[\s-]/g, "_") as Segment;
    const seen = new Date(get(r, "lastSeenAt"));
    data.push({
      workspaceId: workspace.id,
      name: name.slice(0, 200),
      email,
      phone: get(r, "phone") || null,
      city: get(r, "city") || null,
      language: get(r, "language") || "English",
      segment: segments.includes(seg) ? seg : "NEW",
      orders: num(get(r, "orders")),
      ltv: num(get(r, "ltv")),
      ...(get(r, "lastSeenAt") && !isNaN(seen.getTime()) && { lastSeenAt: seen }),
      notes: get(r, "notes").slice(0, 5000) || null,
    });
  }
  if (data.length) await db.customer.createMany({ data });
  await audit(workspace.id, user.id, "customer.import", `${data.length} imported, ${skipped} skipped`);
  revalidatePath("/dashboard", "layout");
  return { ok: data.length > 0, message: `Imported ${data.length} customer${data.length === 1 ? "" : "s"}${skipped ? `, skipped ${skipped} (missing name or duplicate email)` : ""}.` };
}

/** Re-segment every customer and refresh AI audiences. Returns a status line for the UI. */
export async function runSegmentation(): Promise<{ ok: boolean; message: string }> {
  const { workspace, user } = await requireRole("MANAGER");
  const { segmentCustomers, discoverAudiences } = await import("@/lib/segmentation");
  try {
    const [{ updated, changed }, audiences] = await Promise.all([segmentCustomers(workspace), discoverAudiences(workspace)]);
    await audit(workspace.id, user.id, "segmentation.run", `${updated} customers, ${audiences} audiences`);
    revalidatePath("/dashboard", "layout");
    return { ok: true, message: `Segmented ${updated} customers (${changed} changed) and found ${audiences} audiences.` };
  } catch (e) {
    console.error("[ai] segmentation failed:", e);
    revalidatePath("/dashboard", "layout"); // some batches may have succeeded
    return { ok: false, message: aiErrorMessage(e) };
  }
}

export async function deleteAudience(id: string) {
  const { workspace, user } = await requireRole("MANAGER");
  const a = await db.audience.findFirst({ where: { id, workspaceId: workspace.id } });
  if (a) {
    await db.audience.delete({ where: { id } });
    await audit(workspace.id, user.id, "audience.delete", a.name);
  }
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

export async function updateLead(id: string, form: FormData) {
  const { workspace, user } = await getWorkspace();
  const existing = await db.lead.findFirst({ where: { id, workspaceId: workspace.id } });
  const name = str(form, "name");
  if (!existing || !name) return;
  const stage = str(form, "stage") as LeadStage;
  await db.lead.update({
    where: { id },
    data: {
      name,
      company: str(form, "company") || null,
      email: str(form, "email") || null,
      source: str(form, "source") || existing.source,
      value: int(form, "value"),
      ...(leadStages.includes(stage) && { stage }),
    },
  });
  await audit(workspace.id, user.id, "lead.update", name);
  revalidatePath("/dashboard", "layout");
}

async function rescore(id: string, workspaceId: string, business: string) {
  const lead = await db.lead.findFirst({ where: { id, workspaceId } });
  if (!lead) return;
  await consumeAi(workspaceId);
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
  if (!leadStages.includes(stage)) return;
  await db.lead.updateMany({ where: { id, workspaceId: workspace.id }, data: { stage } });
  revalidatePath("/dashboard", "layout");
}

export async function deleteLead(id: string, goBack: boolean) {
  const { workspace, user } = await requireRole("MANAGER");
  const l = await db.lead.findFirst({ where: { id, workspaceId: workspace.id } });
  if (l) {
    await db.lead.delete({ where: { id } });
    await audit(workspace.id, user.id, "lead.delete", l.name);
  }
  revalidatePath("/dashboard", "layout");
  if (goBack) redirect("/dashboard/leads");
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

// ─── Team roles ───────────────────────────────────────────────
export async function updateMemberRole(memberId: string, role: Role) {
  const { workspace, user } = await requireRole("OWNER");
  const target = await db.member.findFirst({ where: { id: memberId, workspaceId: workspace.id }, include: { user: true } });
  if (!target || target.userId === user.id) return; // owners can't demote themselves
  await db.member.update({ where: { id: target.id }, data: { role } });
  await audit(workspace.id, user.id, "member.role", `${target.user.name ?? target.user.email} → ${role}`);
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
