import type { LeadStage, Segment, Role, CampaignStatus } from "@prisma/client";

export const segmentLabel: Record<Segment, string> = {
  NEW: "New", REPEAT_BUYER: "Repeat buyer", HIGH_VALUE: "High value", AT_RISK: "At risk",
};
export const stageLabel: Record<LeadStage, string> = {
  NEW: "New", CONTACTED: "Contacted", QUALIFIED: "Qualified", PROPOSAL: "Proposal", WON: "Won", LOST: "Lost",
};
export const roleLabel: Record<Role, string> = { OWNER: "Owner", ADMIN: "Admin", MANAGER: "Manager", AGENT: "Agent" };
export const statusLabel: Record<CampaignStatus, string> = { DRAFT: "Draft", SCHEDULED: "Scheduled", LIVE: "Live", COMPLETED: "Completed" };

export const segments = Object.keys(segmentLabel) as Segment[];
export const pipeline: LeadStage[] = ["NEW", "CONTACTED", "QUALIFIED", "PROPOSAL", "WON"];

export const fmtINR = (n: number) => "₹" + n.toLocaleString("en-IN");

export function timeAgo(d: Date) {
  const m = Math.round((Date.now() - d.getTime()) / 60_000);
  if (m < 60) return `${Math.max(m, 1)}m ago`;
  const h = Math.round(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.round(h / 24)}d ago`;
}
