"use client";
import { useState, useTransition } from "react";
import { refreshInsights } from "@/app/dashboard/actions";

export function RefreshInsights() {
  const [pending, start] = useTransition();
  const [err, setErr] = useState<string | null>(null);
  return (
    <>
      {err && <span className="max-w-64 truncate text-white/60" title={err}>{err}</span>}
      <button disabled={pending} onClick={() => start(async () => setErr(await refreshInsights()))}
        className="rounded-full border border-white/15 px-3 py-1 text-white/80 hover:bg-white/10 disabled:opacity-50">
        {pending ? "Analysing…" : "Refresh"}
      </button>
    </>
  );
}
