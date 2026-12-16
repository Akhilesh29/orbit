"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "./Logo";
import { I } from "./Icons";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: I.grid },
  { href: "/dashboard/customers", label: "Customers", icon: I.users },
  { href: "/dashboard/leads", label: "Leads", icon: I.target },
  { href: "/dashboard/campaigns", label: "Campaigns", icon: I.spark },
  { href: "/dashboard/ab-tests", label: "A/B Tests", icon: I.split },
  { href: "/dashboard/chat", label: "AI Chat", icon: I.chat },
  { href: "/dashboard/analytics", label: "Analytics", icon: I.chart },
  { href: "/dashboard/settings", label: "Settings", icon: I.gear },
];

function NavLinks({ path }: { path: string }) {
  return (
    <nav className="flex flex-col gap-1">
      {nav.map(({ href, label, icon: Icon }) => {
        // Detail pages (e.g. /dashboard/customers/123) highlight their section.
        const active = href === "/dashboard" ? path === href : path === href || path.startsWith(href + "/");
        return (
          <Link key={href} href={href}
            className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${active ? "bg-white text-black" : "text-white/60 hover:bg-white/5 hover:text-white"}`}>
            <Icon className="h-[18px] w-[18px]" />{label}
          </Link>
        );
      })}
    </nav>
  );
}

export function Sidebar({ footer }: { footer?: React.ReactNode }) {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  useEffect(() => { setOpen(false); }, [path]); // close the drawer after navigating
  useEffect(() => {
    document.body.style.overflow = open ? "hidden" : "";
    return () => { document.body.style.overflow = ""; };
  }, [open]);

  return (
    <>
      {/* Mobile: top bar + slide-out drawer */}
      <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-white/10 bg-black/80 px-4 backdrop-blur-xl md:hidden">
        <Logo href="/dashboard" />
        <button onClick={() => setOpen(true)} aria-label="Open menu" aria-expanded={open} className="rounded-lg p-2 hover:bg-white/10">
          <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round"><path d="M4 7h16M4 12h16M4 17h16" /></svg>
        </button>
      </header>
      {open && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-modal="true">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 max-w-[85vw] flex-col overflow-y-auto border-r border-white/10 bg-black px-4 py-5">
            <div className="flex items-center justify-between px-2">
              <Logo href="/dashboard" />
              <button onClick={() => setOpen(false)} aria-label="Close menu" className="rounded-lg p-2 text-xl leading-none hover:bg-white/10">×</button>
            </div>
            <div className="mt-8"><NavLinks path={path} /></div>
            <div className="mt-auto pt-6">{footer}</div>
          </aside>
        </div>
      )}

      {/* Desktop */}
      <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-white/10 px-4 py-6 md:flex">
        <div className="px-2"><Logo href="/dashboard" /></div>
        <div className="mt-10"><NavLinks path={path} /></div>
        <div className="mt-auto">{footer}</div>
      </aside>
    </>
  );
}

export function PageHeader({ title, sub, action }: { title: string; sub?: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight">{title}</h1>
        {sub && <p className="mt-1 text-sm muted">{sub}</p>}
      </div>
      {action}
    </div>
  );
}
