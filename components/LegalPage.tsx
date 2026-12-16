import { SiteFooter, SiteNav } from "./SiteNav";
import { site } from "@/lib/site";

export function LegalPage({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <>
      <SiteNav />
      <main className="mx-auto max-w-3xl px-6 py-20">
        <h1 className="text-4xl font-semibold tracking-tight">{title}</h1>
        <p className="mt-2 text-sm muted">Last updated {site.legalUpdated}</p>
        <div className="mt-10 space-y-6 text-[15px] leading-relaxed text-white/75 [&_h2]:mt-10 [&_h2]:text-lg [&_h2]:font-medium [&_h2]:text-white [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-2">
          {children}
          <h2>Contact</h2>
          <p>{site.contactEmail ? <>Questions? Email <a className="underline" href={`mailto:${site.contactEmail}`}>{site.contactEmail}</a>.</> : "Questions? Reach out to the Orbit team through the contact details on this website."}</p>
        </div>
      </main>
      <SiteFooter />
    </>
  );
}
