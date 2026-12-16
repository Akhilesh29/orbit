type P = { className?: string };
const s = { fill: "none", stroke: "currentColor", strokeWidth: 1.6, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
export const I = {
  grid: (p: P) => <svg viewBox="0 0 24 24" {...s} className={p.className}><rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/></svg>,
  users: (p: P) => <svg viewBox="0 0 24 24" {...s} className={p.className}><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.5 3.4-5.5 6.5-5.5s5.7 2 6.5 5.5"/><path d="M16 4.5a3.5 3.5 0 0 1 0 7M18 14.8c1.8.7 3 2.5 3.5 5.2"/></svg>,
  target: (p: P) => <svg viewBox="0 0 24 24" {...s} className={p.className}><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></svg>,
  spark: (p: P) => <svg viewBox="0 0 24 24" {...s} className={p.className}><path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5 18 18M6 18l2.5-2.5M15.5 8.5 18 6"/></svg>,
  split: (p: P) => <svg viewBox="0 0 24 24" {...s} className={p.className}><path d="M12 21V12M12 12 5 5M12 12l7-7M5 5v4M5 5h4M19 5v4M19 5h-4"/></svg>,
  chat: (p: P) => <svg viewBox="0 0 24 24" {...s} className={p.className}><path d="M4 5h16v11H9l-5 4z"/></svg>,
  chart: (p: P) => <svg viewBox="0 0 24 24" {...s} className={p.className}><path d="M4 20V4M4 20h16M8 16v-5M12 16V8M16 16v-3"/></svg>,
  lock: (p: P) => <svg viewBox="0 0 24 24" {...s} className={p.className}><rect x="4" y="10" width="16" height="11" rx="2"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/></svg>,
  gear: (p: P) => <svg viewBox="0 0 24 24" {...s} className={p.className}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>,
  arrow: (p: P) => <svg viewBox="0 0 24 24" {...s} className={p.className}><path d="M5 12h14M13 6l6 6-6 6"/></svg>,
  check: (p: P) => <svg viewBox="0 0 24 24" {...s} className={p.className}><path d="m5 12 5 5 9-10"/></svg>,
  search: (p: P) => <svg viewBox="0 0 24 24" {...s} className={p.className}><circle cx="11" cy="11" r="7"/><path d="m20 20-4-4"/></svg>,
};
