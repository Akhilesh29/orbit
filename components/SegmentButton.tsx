"use client";
import { useState, useTransition } from "react";
import { runSegmentation } from "@/app/dashboard/actions";

export function SegmentButton({ count }: { count: number }) {
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<{ ok: boolean; message: string } | null>(null);
  return (
    <div className="flex items-center gap-3">
      {msg && <span className={`max-w-80 truncate text-xs ${msg.ok ? "muted" : "text-white/80"}`} title={msg.message}>{msg.ok ? "✓ " : "⚠︎ "}{msg.message}</span>}
      <button disabled={pending || count === 0} onClick={() => start(async () => setMsg(await runSegmentation()))}
        title="Claude re-segments every customer and proposes audiences"
        className="btn-ghost disabled:opacity-50">
        {pending ? `Segmenting ${count} customers…` : "✦ Segment with AI"}
      </button>
    </div>
  );
}
