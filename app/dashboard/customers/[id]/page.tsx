import Link from "next/link";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/Sidebar";
import { Stat } from "@/components/Charts";
import { AiActionButton, SubmitButton } from "@/components/AiButtons";
import { db } from "@/lib/db";
import { getWorkspace } from "@/lib/workspace";
import { audienceWhere } from "@/lib/audience";
import { fmtINR, segmentLabel, segments, timeAgo } from "@/lib/data";
import { deleteCustomer, segmentOneCustomer, updateCustomer } from "../../actions";

const field = "input mt-1";

export default async function CustomerPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const { workspace, role } = await getWorkspace();
  const c = await db.customer.findFirst({ where: { id, workspaceId: workspace.id } });
  if (!c) notFound();

  const audiences = await db.audience.findMany({ where: { workspaceId: workspace.id } });
  const memberOf = (await Promise.all(audiences.map(async (a) =>
    (await db.customer.count({ where: { AND: [audienceWhere(workspace.id, a.filters), { id: c.id }] } })) ? a : null))).filter((a) => a !== null);

  return (
    <>
      <Link href="/dashboard/customers" className="text-xs muted hover:text-white">← Customers</Link>
      <PageHeader title={c.name} sub={[c.email, c.phone, c.city].filter(Boolean).join(" · ") || "No contact details yet"} action={
        <div className="flex items-start gap-2">
          <AiActionButton action={segmentOneCustomer.bind(null, c.id)} label="✦ Re-segment with AI" pending="Segmenting…" />
          {role !== "AGENT" && <form action={deleteCustomer.bind(null, c.id, true)}><button className="btn-ghost">Delete</button></form>}
        </div>
      } />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Lifetime value" value={fmtINR(c.ltv)} />
        <Stat label="Orders" value={String(c.orders)} delta={c.orders ? `Avg ${fmtINR(Math.round(c.ltv / c.orders))}` : undefined} />
        <Stat label="Last seen" value={timeAgo(c.lastSeenAt)} delta={c.lastSeenAt.toLocaleDateString("en-IN")} />
        <Stat label="Customer since" value={c.createdAt.toLocaleDateString("en-IN", { month: "short", year: "numeric" })} />
      </div>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <form action={updateCustomer.bind(null, c.id)} className="card grid gap-4 p-6 sm:grid-cols-2 lg:col-span-2">
          <h2 className="font-medium sm:col-span-2">Details</h2>
          <label className="text-xs muted">Name *<input name="name" required defaultValue={c.name} className={field} /></label>
          <label className="text-xs muted">Email<input name="email" type="email" defaultValue={c.email ?? ""} className={field} /></label>
          <label className="text-xs muted">Phone<input name="phone" defaultValue={c.phone ?? ""} className={field} /></label>
          <label className="text-xs muted">City<input name="city" defaultValue={c.city ?? ""} className={field} /></label>
          <label className="text-xs muted">Language<input name="language" defaultValue={c.language} className={field} /></label>
          <label className="text-xs muted">Segment
            <select name="segment" defaultValue={c.segment} className={field}>{segments.map((s) => <option key={s} value={s}>{segmentLabel[s]}</option>)}</select>
          </label>
          <label className="text-xs muted">Orders<input name="orders" inputMode="numeric" defaultValue={c.orders} className={field} /></label>
          <label className="text-xs muted">Lifetime value (₹)<input name="ltv" inputMode="numeric" defaultValue={c.ltv} className={field} /></label>
          <label className="text-xs muted">Last seen<input name="lastSeenAt" type="date" defaultValue={c.lastSeenAt.toISOString().slice(0, 10)} className={field} /></label>
          <label className="text-xs muted sm:col-span-2">Notes<textarea name="notes" rows={4} defaultValue={c.notes ?? ""} placeholder="Preferences, past issues, anything the team should know…" className={`${field} resize-y`} /></label>
          <div className="flex justify-end sm:col-span-2"><div className="w-40"><SubmitButton pending="Saving…">Save changes</SubmitButton></div></div>
        </form>

        <div className="space-y-4">
          <div className="card p-6">
            <h2 className="font-medium">Segment</h2>
            <p className="mt-3"><span className="rounded-full border border-white/15 px-2.5 py-1 text-xs">{c.segmentedAt && "✦ "}{segmentLabel[c.segment]}</span></p>
            <p className="mt-3 text-sm text-white/70">{c.segmentReason ? `✦ ${c.segmentReason}` : "Set manually. Re-segment to let AI decide."}</p>
            {c.segmentedAt && <p className="mt-2 text-xs muted">AI segmented {timeAgo(c.segmentedAt)}</p>}
          </div>
          <div className="card p-6">
            <h2 className="font-medium">Audiences</h2>
            {memberOf.length ? (
              <ul className="mt-3 space-y-2">
                {memberOf.map((a) => (
                  <li key={a.id} className="flex items-center justify-between gap-2 text-sm">
                    <Link href={`/dashboard/customers?audience=${a.id}`} className="truncate hover:underline">✦ {a.name}</Link>
                    <Link href={`/dashboard/campaigns?audience=${a.id}`} className="shrink-0 text-xs muted hover:text-white">Campaign →</Link>
                  </li>
                ))}
              </ul>
            ) : <p className="mt-3 text-sm muted">Not in any audience yet.</p>}
          </div>
        </div>
      </div>
    </>
  );
}
