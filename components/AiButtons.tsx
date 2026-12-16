"use client";
import { useState, useTransition } from "react";
import { useFormStatus } from "react-dom";
import { scoreLeadAction } from "@/app/dashboard/actions";

/** Submit button that shows a pending label while the server action runs. */
export function SubmitButton({ children, pending: label }: { children: React.ReactNode; pending: string }) {
  const { pending } = useFormStatus();
  return <button disabled={pending} className="btn-primary w-full disabled:opacity-60">{pending ? label : children}</button>;
}

export function ScoreButton({ id }: { id: string }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  return (
    <>
      <button
        title="Re-score with AI"
        disabled={pending}
        onClick={() => start(async () => setErr(await scoreLeadAction(id)))}
        className={`rounded-md border border-white/15 px-2 py-0.5 hover:bg-white/10 ${pending ? "animate-pulse" : ""}`}>
        ✦
      </button>
      {err && <span className="absolute inset-x-4 bottom-1 truncate text-[10px] text-white/60" title={err}>{err}</span>}
    </>
  );
}

/** Runs a (bound) server action that returns an error message or null. */
export function AiActionButton({ action, label, pending: pendingLabel }: { action: () => Promise<string | null>; label: string; pending: string }) {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  return (
    <span className="inline-flex flex-col items-end gap-1">
      <button disabled={pending} onClick={() => start(async () => setErr(await action()))} className="btn-ghost disabled:opacity-60">
        {pending ? pendingLabel : label}
      </button>
      {err && <span className="max-w-72 text-right text-xs text-white/70">⚠︎ {err}</span>}
    </span>
  );
}
