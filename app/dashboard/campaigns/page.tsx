import { PageHeader } from "@/components/Sidebar";
import { CampaignBuilder } from "@/components/CampaignBuilder";
import { db } from "@/lib/db";
import { getWorkspace } from "@/lib/workspace";
import { audienceWhere } from "@/lib/audience";
import { segmentLabel, statusLabel } from "@/lib/data";

export default async function Campaigns({ searchParams }: { searchParams: Promise<{ audience?: string }> }) {
  const { workspace } = await getWorkspace();
  const { audience } = await searchParams;
  const [campaigns, audiences] = await Promise.all([
    db.campaign.findMany({ where: { workspaceId: workspace.id }, orderBy: { createdAt: "desc" }, include: { audience: { select: { name: true } } } }),
    db.audience.findMany({ where: { workspaceId: workspace.id }, orderBy: { createdAt: "asc" } }),
  ]);
  const options = await Promise.all(audiences.map(async (a) => ({
    id: a.id, name: a.name, description: a.description, suggestion: a.suggestion,
    size: await db.customer.count({ where: audienceWhere(workspace.id, a.filters) }),
  })));

  return (
    <>
      <PageHeader title="Campaigns" sub="Pick an audience, describe the goal, and Claude writes the campaign." />
      <div className="grid gap-4 lg:grid-cols-2">
        {/* key: remount when arriving from a different audience link */}
        <CampaignBuilder key={audience ?? "none"} audiences={options} initialAudience={audience} />
        <div className="card p-6">
          <h2 className="font-medium">All campaigns <span className="muted">{campaigns.length}</span></h2>
          <div className="mt-4 divide-y divide-white/10">
            {campaigns.map((c) => (
              <div key={c.id} className="flex items-center justify-between gap-4 py-4 text-sm">
                <div className="min-w-0">
                  <p className="truncate">{c.name}</p>
                  <p className="truncate text-xs muted">{[c.channel, c.language, c.audience ? `✦ ${c.audience.name}` : c.segment && segmentLabel[c.segment]].filter(Boolean).join(" · ")}</p>
                </div>
                <div className="shrink-0 text-right">
                  <span className="rounded-full border border-white/15 px-2.5 py-1 text-xs">{statusLabel[c.status]}</span>
                  <p className="mt-1 text-xs muted">{c.sent ? `${c.sent.toLocaleString("en-IN")} sent · ${c.openRate}% open · ${c.convRate}% conv` : "Not sent"}</p>
                </div>
              </div>
            ))}
            {campaigns.length === 0 && <p className="py-6 text-center text-sm muted">No campaigns yet.</p>}
          </div>
        </div>
      </div>
    </>
  );
}
