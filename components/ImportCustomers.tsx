"use client";
import { useActionState } from "react";
import { importCustomers } from "@/app/dashboard/actions";

export function ImportCustomers() {
  const [result, action, pending] = useActionState(importCustomers, null);
  return (
    <details className="relative">
      <summary className="btn-ghost cursor-pointer list-none">Import CSV</summary>
      <form action={action} className="card absolute right-0 z-10 mt-2 w-80 space-y-3 bg-black p-5">
        <p className="text-sm font-medium">Import customers</p>
        <p className="text-xs leading-relaxed muted">
          Needs a <b>name</b> column. Also reads email, phone, city, language, segment, orders, ltv / total spent, last seen and notes.
          Rows with an email that already exists are skipped. Up to 5,000 rows.
        </p>
        <a href="/api/export/customers?template=1" className="block text-xs underline underline-offset-2">Download template</a>
        <input name="file" type="file" accept=".csv,text/csv" required className="block w-full text-xs file:mr-3 file:rounded-full file:border-0 file:bg-white file:px-3 file:py-1.5 file:text-black" />
        <button disabled={pending} className="btn-primary w-full disabled:opacity-60">{pending ? "Importing…" : "Import"}</button>
        {result && <p className={`text-xs ${result.ok ? "muted" : "text-white/80"}`}>{result.ok ? "✓ " : "⚠︎ "}{result.message}</p>}
        {result?.ok && <p className="text-xs muted">Tip: run ✦ Segment with AI to segment the new customers.</p>}
      </form>
    </details>
  );
}
