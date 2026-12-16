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
