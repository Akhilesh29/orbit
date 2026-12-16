"use client";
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

export function Sidebar({ footer }: { footer?: React.ReactNode }) {
  const path = usePathname();
  return (
    <aside className="sticky top-0 hidden h-screen w-60 shrink-0 flex-col border-r border-white/10 px-4 py-6 md:flex">
      <div className="px-2"><Logo href="/dashboard" /></div>
      <nav className="mt-10 flex flex-col gap-1">
        {nav.map(({ href, label, icon: Icon }) => {
          const active = path === href;
          return (
            <Link key={href} href={href}
              className={`flex items-center gap-3 rounded-xl px-3 py-2 text-sm transition ${active ? "bg-white text-black" : "text-white/60 hover:bg-white/5 hover:text-white"}`}>
              <Icon className="h-[18px] w-[18px]" />{label}
            </Link>
          );
        })}
      </nav>
      {footer}
    </aside>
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
