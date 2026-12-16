import Link from "next/link";
import { SiteNav, SiteFooter } from "@/components/SiteNav";
import { I } from "@/components/Icons";
import { WaitlistForm } from "@/components/WaitlistForm";

const features = [
  { icon: I.grid, title: "Smart Dashboard", body: "A complete view of your business, with customizable widgets, real-time numbers and AI-suggested next actions." },
  { icon: I.split, title: "A/B Testing", body: "Test subject lines, banners and offers on real audiences. Orbit picks the winner and explains why it won." },
  { icon: I.users, title: "Customer Management", body: "One profile for every customer. AI segments them by behaviour, region, language and spend." },
  { icon: I.spark, title: "AI Campaign Builder", body: "Describe the goal and get on-brand copy for email, SMS and WhatsApp in English, Hindi and regional languages." },
  { icon: I.target, title: "Lead Scoring", body: "Every lead gets a score from 0 to 100 with the reasons behind it, so your team calls the right people first." },
  { icon: I.lock, title: "Secure by Default", body: "Role-based access, encryption in transit and at rest, and a full audit log." },
  { icon: I.chat, title: "AI Chat Support", body: "A multilingual assistant that answers customers around the clock and hands off to your team when needed." },
  { icon: I.chart, title: "Analytics", body: "Funnels, cohorts, churn risk and lifetime value, with predictive forecasts and custom reports." },
];

const faqs = [
  { q: "What is Orbit?", a: "Orbit is an AI-native CRM. It brings customers, leads, campaigns, support and analytics into one workspace." },
  { q: "How does Orbit help my business?", a: "It tells you which leads to call first, writes and tests your campaigns, answers routine customer questions and shows you which numbers need attention." },
  { q: "Is it AI integrated?", a: "Yes. AI runs through the whole product: lead scoring, segmentation, campaign writing, the chat assistant and predictive analytics." },
  { q: "Is my data secure?", a: "Yes. Data is encrypted in transit and at rest, access is controlled by roles, and every action is recorded in an audit log." },
];

export default function Home() {
  return (
    <>
      <SiteNav />
      <main>
        {/* Hero */}
        <section className="relative overflow-hidden">
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
            <div className="h-[720px] w-[720px] rounded-full border border-white/[0.06]" />
            <div className="absolute h-[480px] w-[480px] rounded-full border border-white/[0.08]" />
            <div className="absolute h-[240px] w-[240px] rounded-full border border-white/10" />
          </div>
          <div className="relative mx-auto max-w-4xl px-6 pb-28 pt-28 text-center">
            <span className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-1.5 text-xs muted">
              ✦ Introducing Orbit
            </span>
            <h1 className="mt-8 text-5xl font-semibold leading-[1.05] tracking-tight md:text-7xl">
              Manage customers with ease.
              <br />
              <span className="text-white/45">Deliver extraordinary value.</span>
            </h1>
            <p className="mx-auto mt-6 max-w-xl text-lg muted">
              The AI-integrated CRM that scores your leads, writes your campaigns and answers your customers, all in one place.
            </p>
            <div className="mt-10 flex justify-center gap-3">
              <Link href="/plans" className="btn-primary">Get started <I.arrow className="h-4 w-4" /></Link>
              <Link href="/dashboard" className="btn-ghost">View demo</Link>
            </div>
            <div className="mt-14 flex items-center justify-center gap-3 text-sm muted">
              <div className="flex -space-x-2">
                {["A", "R", "S", "M"].map((c) => (
                  <span key={c} className="flex h-8 w-8 items-center justify-center rounded-full border-2 border-black bg-white text-xs font-semibold text-black">{c}</span>
                ))}
                <span className="flex h-8 items-center rounded-full border-2 border-black bg-neutral-800 px-2 text-xs">+99</span>
              </div>
              Trusted by growing teams to manage their customers.
            </div>
          </div>
        </section>

        {/* Features */}
        <section id="features" className="mx-auto max-w-6xl px-6 py-24">
          <div className="mb-14 max-w-2xl">
            <p className="text-sm muted">Features</p>
            <h2 className="mt-2 text-4xl font-semibold tracking-tight">One workspace for every customer relationship.</h2>
          </div>
          <div className="grid gap-px overflow-hidden rounded-2xl border border-white/10 bg-white/10 sm:grid-cols-2 lg:grid-cols-4">
            {features.map(({ icon: Icon, title, body }) => (
              <div key={title} className="bg-black p-7 transition hover:bg-neutral-950">
                <Icon className="h-6 w-6" />
                <h3 className="mt-6 font-medium">{title}</h3>
                <p className="mt-2 text-sm leading-relaxed muted">{body}</p>
              </div>
            ))}
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="mx-auto max-w-3xl px-6 py-24">
          <h2 className="text-center text-4xl font-semibold tracking-tight">Frequently asked questions</h2>
          <div className="mt-12 divide-y divide-white/10 border-y border-white/10">
            {faqs.map((f) => (
              <details key={f.q} className="group py-5">
                <summary className="flex cursor-pointer list-none items-center justify-between font-medium">
                  {f.q}
                  <span className="text-xl muted transition group-open:rotate-45">+</span>
                </summary>
                <p className="mt-3 muted">{f.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* CTA */}
        <section className="mx-auto max-w-6xl px-6 pb-28">
          <div className="rounded-3xl bg-white px-8 py-20 text-center text-black">
            <h2 className="text-4xl font-semibold tracking-tight md:text-5xl">Put your customers at the centre.</h2>
            <p className="mx-auto mt-4 max-w-lg text-black/60">Join the waitlist and be among the first to try Orbit.</p>
            <WaitlistForm />
          </div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
