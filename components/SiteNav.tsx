import Link from "next/link";
import { Logo } from "./Logo";
import { site } from "@/lib/site";

export function SiteNav() {
  return (
    <header className="sticky top-0 z-50 border-b border-white/10 bg-black/70 backdrop-blur-xl">
      <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between px-6">
        <Logo />
        <div className="hidden gap-8 text-sm muted md:flex">
          <a href="/#features" className="hover:text-white">Features</a>
          <Link href="/plans" className="hover:text-white">Pricing</Link>
          <a href="/#faq" className="hover:text-white">FAQ</a>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/signin" className="text-sm muted hover:text-white">Sign in</Link>
          <Link href="/signup" className="btn-primary !py-2">Get started</Link>
        </div>
      </nav>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 py-10 text-sm muted md:flex-row">
        <span>© {new Date().getFullYear()} Orbit. All rights reserved.</span>
        <div className="flex gap-6">
          <Link href="/plans" className="hover:text-white">Pricing</Link>
          <Link href="/signin" className="hover:text-white">Sign in</Link>
          <Link href="/terms" className="hover:text-white">Terms</Link>
          <Link href="/privacy" className="hover:text-white">Privacy</Link>
          {site.contactEmail && <a href={`mailto:${site.contactEmail}`} className="hover:text-white">Contact</a>}
        </div>
      </div>
    </footer>
  );
}
