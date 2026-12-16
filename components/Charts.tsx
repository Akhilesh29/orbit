export function BarChart({ data, labels, fmt = String }: { data: number[]; labels: string[]; fmt?: (n: number) => string }) {
  const max = Math.max(...data, 1);
  return (
    <div className="flex h-48 items-end gap-2">
      {data.map((v, i) => (
        <div key={i} className="group flex h-full flex-1 flex-col items-center justify-end gap-2">
          <span className="text-[10px] opacity-0 transition group-hover:opacity-100">{fmt(v)}</span>
          <div className="w-full rounded-md bg-white/80 transition group-hover:bg-white" style={{ height: `${(v / max) * 100}%`, minHeight: 2 }} />
          <span className="text-[10px] muted">{labels[i]}</span>
        </div>
      ))}
    </div>
  );
}

export function Stat({ label, value, delta }: { label: string; value: string; delta?: string }) {
  return (
    <div className="card p-5">
      <p className="text-xs muted">{label}</p>
      <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
      {delta && <p className="mt-1 text-xs muted">{delta}</p>}
    </div>
  );
}

export function ScoreBar({ score }: { score: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-20 overflow-hidden rounded-full bg-white/10">
        <div className="h-full rounded-full bg-white" style={{ width: `${score}%`, opacity: 0.35 + score / 150 }} />
      </div>
      <span className="text-xs tabular-nums">{score}</span>
    </div>
  );
}
