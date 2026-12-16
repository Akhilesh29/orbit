"use client";
import { useState, useTransition } from "react";
import type { Role } from "@prisma/client";
import { clearSampleData, createInvite } from "@/app/dashboard/team-actions";

export function InviteCreator({ canInviteAdmin }: { canInviteAdmin: boolean }) {
  const [role, setRole] = useState<Role>("AGENT");
  const [link, setLink] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  const create = () => start(async () => {
    setCopied(false);
    const res = await createInvite(role);
    setError(res.error ?? null);
    setLink(res.token ? `${window.location.origin}/invite/${res.token}` : null);
  });

  return (
    <div className="mt-5 rounded-xl border border-white/10 p-4">
      <p className="text-sm font-medium">Invite a teammate</p>
      <p className="mt-1 text-xs muted">Creates a single-use link valid for 7 days. Send it however you like.</p>
      <div className="mt-3 flex gap-2">
        <select value={role} onChange={(e) => setRole(e.target.value as Role)} className="input !w-36">
          {(canInviteAdmin ? ["ADMIN", "MANAGER", "AGENT"] : ["MANAGER", "AGENT"]).map((r) => <option key={r} value={r}>{r[0] + r.slice(1).toLowerCase()}</option>)}
        </select>
        <button onClick={create} disabled={pending} className="btn-primary disabled:opacity-60">{pending ? "Creating…" : "Create link"}</button>
      </div>
      {error && <p className="mt-2 text-xs text-white/70">⚠︎ {error}</p>}
      {link && (
        <div className="mt-3 flex gap-2">
          <input readOnly value={link} onFocus={(e) => e.target.select()} className="input font-mono !text-xs" />
          <button onClick={() => navigator.clipboard.writeText(link).then(() => setCopied(true))} className="btn-ghost shrink-0">{copied ? "Copied ✓" : "Copy"}</button>
        </div>
      )}
    </div>
  );
}

export function ClearSampleButton({ compact = false }: { compact?: boolean }) {
  const [pending, start] = useTransition();
  const [confirming, setConfirming] = useState(false);
  if (!confirming) return <button onClick={() => setConfirming(true)} className={compact ? "underline underline-offset-2 hover:text-white" : "btn-ghost"}>Remove sample data</button>;
  return (
    <span className="inline-flex items-center gap-2">
      <span className="text-xs muted">Delete all sample customers, leads, campaigns and tests?</span>
      <button disabled={pending} onClick={() => start(() => clearSampleData())} className="rounded-full bg-white px-3 py-1 text-xs font-medium text-black disabled:opacity-60">{pending ? "Removing…" : "Yes, remove"}</button>
      <button onClick={() => setConfirming(false)} className="text-xs muted hover:text-white">Cancel</button>
    </span>
  );
}
