import "server-only";
import { db } from "@/lib/db";

/** Record a workspace event for the audit log. Never throws. */
export async function audit(workspaceId: string, userId: string | null, action: string, detail?: string) {
  try {
    await db.auditLog.create({ data: { workspaceId, userId, action, detail: detail?.slice(0, 500) } });
  } catch (e) {
    console.error("[audit] failed:", e);
  }
}

export const auditLabel: Record<string, string> = {
  "customer.create": "added a customer",
  "customer.update": "edited a customer",
  "customer.delete": "deleted a customer",
  "customer.import": "imported customers",
  "lead.update": "edited a lead",
  "lead.delete": "deleted a lead",
  "audience.delete": "removed an audience",
  "segmentation.run": "ran AI segmentation",
  "member.role": "changed a role",
  "member.remove": "removed a member",
  "invite.create": "created an invite",
  "invite.revoke": "revoked an invite",
  "invite.accept": "joined the workspace",
  "sample.clear": "removed sample data",
  "workspace.update": "updated workspace settings",
  "abtest.create": "created an A/B test",
  "abtest.update": "updated A/B test results",
  "abtest.delete": "deleted an A/B test",
};
