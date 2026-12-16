"use client";
import { useState } from "react";
import Link from "next/link";
import { SiteNav, SiteFooter } from "@/components/SiteNav";
import { I } from "@/components/Icons";

const plans = [
  { name: "Starter", monthly: 999, tag: "Everything you need to get started", items: ["Up to 5 users", "Basic reporting", "1 GB storage", "Email support"] },
  { name: "Growth", monthly: 2999, tag: "Best for growing teams", popular: true, items: ["Up to 20 users", "Advanced reporting", "AI campaigns & A/B testing", "10 GB storage", "Priority email & phone support"] },
  { name: "Enterprise", monthly: null, tag: "For large-scale organizations", items: ["Unlimited users", "Custom reporting", "Unlimited storage", "24/7 phone & email support", "Dedicated account manager"] },
];

const inr = (n: number) => "₹" + n.toLocaleString("en-IN");

export default function Plans() {
  const [annual, setAnnual] = useState(false);
  return (
    <>
      <SiteNav />
      <main className="mx-auto max-w-6xl px-6 py-24">
        <div className="text-center">
          <h1 className="text-5xl font-semibold tracking-tight">Simple pricing that grows with you.</h1>
          <p className="mt-4 muted">Start small and upgrade when you're ready. Cancel anytime.</p>
          <div className="mt-8 inline-flex rounded-full border border-white/15 p-1 text-sm">
            {["Monthly", "Annual"].map((l, i) => (
              <button key={l} onClick={() => setAnnual(i === 1)}
                className={`rounded-full px-5 py-1.5 transition ${annual === (i === 1) ? "bg-white text-black" : "muted"}`}>
                {l}{i === 1 && <span className="ml-1 text-xs opacity-60">2 months free</span>}
              </button>
            ))}
          </div>
        </div>
        <div className="mt-14 grid gap-6 md:grid-cols-3">
          {plans.map((p) => (
            <div key={p.name} className={`flex flex-col rounded-2xl border p-8 ${p.popular ? "border-white bg-white text-black" : "border-white/10"}`}>
              <div className="flex items-center justify-between">
                <h3 className="text-lg font-medium">{p.name}</h3>
                {p.popular && <span className="rounded-full bg-black px-3 py-1 text-xs text-white">Popular</span>}
              </div>
              <p className={`mt-1 text-sm ${p.popular ? "text-black/60" : "muted"}`}>{p.tag}</p>
              <p className="mt-8 text-4xl font-semibold tracking-tight">
                {p.monthly ? inr(annual ? p.monthly * 10 : p.monthly) : "Custom"}
                {p.monthly && <span className={`text-base font-normal ${p.popular ? "text-black/50" : "muted"}`}>/{annual ? "year" : "month"}</span>}
              </p>
              <ul className="mt-8 flex-1 space-y-3 text-sm">
                {p.items.map((it) => (
                  <li key={it} className="flex gap-2"><I.check className="h-5 w-5 shrink-0" />{it}</li>
                ))}
              </ul>
              <Link href={p.monthly ? "/signup" : "/signin"} className={`mt-8 ${p.popular ? "btn bg-black text-white hover:bg-black/85" : "btn-ghost"}`}>
                {p.monthly ? "Get started" : "Contact sales"}
              </Link>
            </div>
          ))}
        </div>
        <p className="mt-10 text-center text-xs muted">Orbit is free during early access. Paid billing (INR, plus GST) will start later, with notice.</p>
      </main>
      <SiteFooter />
    </>
  );
}
