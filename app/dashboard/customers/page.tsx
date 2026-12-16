import Link from "next/link";
import type { Prisma, Segment } from "@prisma/client";
import { PageHeader } from "@/components/Sidebar";
import { I } from "@/components/Icons";
import { SubmitButton } from "@/components/AiButtons";
import { SegmentButton } from "@/components/SegmentButton";
import { ImportCustomers } from "@/components/ImportCustomers";
import { db } from "@/lib/db";
import { getWorkspace } from "@/lib/workspace";
import { audienceWhere, describeFilters } from "@/lib/audience";
import { fmtINR, segmentLabel, segments, timeAgo } from "@/lib/data";
import { createCustomer, deleteAudience, deleteCustomer } from "../actions";

type Params = { q?: string; segment?: string; audience?: string };

export default async function Customers({ searchParams }: { searchParams: Promise<Params> }) {
  const { workspace, role } = await getWorkspace();
  const { q = "", segment, audience: audienceId } = await searchParams;
  const seg = segments.includes(segment as Segment) ? (segment as Segment) : undefined;

  const [audiences, total] = await Promise.all([
    db.audience.findMany({ where: { workspaceId: workspace.id }, orderBy: { createdAt: "asc" } }),
    db.customer.count({ where: { workspaceId: workspace.id } }),
  ]);
  const audience = audiences.find((a) => a.id === audienceId);
  const sizes = await Promise.all(audiences.map((a) => db.customer.count({ where: audienceWhere(workspace.id, a.filters) })));

  const where: Prisma.CustomerWhereInput = {
    AND: [
      audience ? audienceWhere(workspace.id, audience.filters) : { workspaceId: workspace.id },
      seg ? { segment: seg } : {},
      q ? { OR: ["name", "email", "city"].map((f) => ({ [f]: { contains: q, mode: "insensitive" } })) } : {},
    ],
  };
  const rows = await db.customer.findMany({ where, orderBy: { ltv: "desc" } });
  const canManage = role !== "AGENT";
  const href = (p: Params) => {
    const sp = new URLSearchParams(Object.entries({ q, segment: seg, audience: audience?.id, ...p }).filter(([, v]) => v) as [string, string][]);
    return `/dashboard/customers${sp.size ? "?" + sp : ""}`;
  };

  return (
    <>
      <PageHeader title="Customers" sub="Claude segments customers by behaviour, spend, region and language. Hover a segment to see why." action={
        <div className="flex flex-wrap items-center gap-2">
          {canManage && <SegmentButton count={total} />}
          <a href="/api/export/customers" className="btn-ghost">Export</a>
          {canManage && <ImportCustomers />}
          <details className="relative">
            <summary className="btn-primary cursor-pointer list-none">+ Add customer</summary>
            <form action={createCustomer} className="card absolute right-0 z-10 mt-2 w-80 space-y-3 bg-black p-5">
              <input name="name" required placeholder="Full name *" className="input" />
              <input name="email" type="email" placeholder="Email" className="input" />
              <input name="phone" placeholder="Phone" className="input" />
              <div className="grid grid-cols-2 gap-2">
                <input name="city" placeholder="City" className="input" />
                <input name="language" placeholder="Language" className="input" />
              </div>
              <select name="segment" className="input">{segments.map((s) => <option key={s} value={s}>{segmentLabel[s]}</option>)}</select>
              <label className="flex items-center gap-2 text-xs muted"><input type="checkbox" name="autoSegment" defaultChecked /> Let AI pick the segment</label>
              <SubmitButton pending="Saving…">Save customer</SubmitButton>
            </form>
          </details>
        </div>
      } />

      {/* AI audiences */}
      {audiences.length > 0 && (
        <div className="mb-6">
          <p className="mb-3 text-xs muted">✦ AI audiences · live groups that update as your data changes</p>
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
            {audiences.map((a, i) => {
              const active = a.id === audience?.id;
              return (
                <div key={a.id} className={`group relative rounded-xl border p-4 transition ${active ? "border-white bg-white/[0.06]" : "border-white/10 hover:border-white/30"}`}>
                  <Link href={href({ audience: active ? undefined : a.id })} className="absolute inset-0" aria-label={`Filter by ${a.name}`} />
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-sm font-medium">{a.name}</p>
                    <span className="shrink-0 text-xs tabular-nums muted">{sizes[i]} customer{sizes[i] === 1 ? "" : "s"}</span>
                  </div>
                  <p className="mt-1 text-xs leading-relaxed text-white/60">{a.description}</p>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {describeFilters(a.filters).map((c) => <span key={c} className="rounded-full border border-white/10 px-2 py-0.5 text-[10px] muted">{c}</span>)}
                  </div>
                  {a.suggestion && <p className="mt-3 text-xs text-white/70">💡 {a.suggestion}</p>}
                  <div className="relative mt-3 flex items-center justify-between text-xs">
                    <Link href={`/dashboard/campaigns?audience=${a.id}`} className="font-medium hover:underline">Create campaign →</Link>
                    {canManage && (
                      <form action={deleteAudience.bind(null, a.id)}>
                        <button className="text-white/30 opacity-0 hover:text-white group-hover:opacity-100">Remove</button>
                      </form>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="mb-4 flex flex-wrap items-center gap-3">
        <form className="relative w-72">
          {seg && <input type="hidden" name="segment" value={seg} />}
          {audience && <input type="hidden" name="audience" value={audience.id} />}
          <I.search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
          <input name="q" defaultValue={q} placeholder="Search name, email, city…" className="input !pl-9" />
        </form>
        <div className="flex gap-1">
          {[undefined, ...segments].map((s) => (
            <Link key={s ?? "all"} href={href({ segment: s })} className={`rounded-full px-3 py-1.5 text-xs ${seg === s ? "bg-white text-black" : "border border-white/15 muted hover:text-white"}`}>
              {s ? segmentLabel[s] : "All"}
            </Link>
          ))}
        </div>
        {audience && <Link href={href({ audience: undefined })} className="text-xs muted hover:text-white">Audience: {audience.name} ✕</Link>}
      </div>
      <div className="card overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs muted">
            <tr className="border-b border-white/10">{["Name", "City", "Language", "Segment", "Orders", "Lifetime value", "Last seen", ""].map((h) => <th key={h} className="px-5 py-3 font-normal">{h}</th>)}</tr>
          </thead>
          <tbody>
            {rows.map((c) => (
              <tr key={c.id} className="group border-b border-white/5 hover:bg-white/[0.03]">
                <td className="px-5 py-3"><Link href={`/dashboard/customers/${c.id}`} className="hover:underline">{c.name}</Link><p className="text-xs muted">{c.email ?? c.phone ?? "—"}</p></td>
                <td className="px-5 py-3">{c.city ?? "—"}</td>
                <td className="px-5 py-3">{c.language}</td>
                <td className="px-5 py-3">
                  <span title={c.segmentReason ? `✦ ${c.segmentReason}` : "Set manually"} className="cursor-default whitespace-nowrap rounded-full border border-white/15 px-2.5 py-1 text-xs">
                    {c.segmentedAt && "✦ "}{segmentLabel[c.segment]}
                  </span>
                </td>
                <td className="px-5 py-3 tabular-nums">{c.orders}</td>
                <td className="px-5 py-3 tabular-nums">{fmtINR(c.ltv)}</td>
                <td className="px-5 py-3 muted">{timeAgo(c.lastSeenAt)}</td>
                <td className="px-5 py-3 text-right">
                  {canManage && (
                    <form action={deleteCustomer.bind(null, c.id, false)}>
                      <button className="text-xs text-white/30 opacity-0 hover:text-white group-hover:opacity-100">Delete</button>
                    </form>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && <p className="p-8 text-center text-sm muted">No customers match.</p>}
      </div>
    </>
  );
}
