"use client";
import { useActionState, useState } from "react";
import Link from "next/link";
import { signInAction, signUpAction } from "@/app/auth-actions";

const label = "block text-left text-xs muted";
const input = "input mt-1 !py-3";

function PasswordInput({ name, placeholder, autoComplete }: { name: string; placeholder: string; autoComplete: string }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative mt-1">
      <input name={name} type={show ? "text" : "password"} required placeholder={placeholder} autoComplete={autoComplete} className="input !py-3 pr-16" />
      <button type="button" onClick={() => setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-xs muted hover:text-white">{show ? "Hide" : "Show"}</button>
    </div>
  );
}

function ErrorBox({ error }: { error?: string }) {
  return error ? <p role="alert" className="rounded-xl border border-white/20 px-4 py-3 text-left text-sm">{error}</p> : null;
}

export function SignInForm({ callbackUrl }: { callbackUrl: string }) {
  const [state, action, pending] = useActionState(signInAction, null);
  const q = callbackUrl !== "/dashboard" ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : "";
  return (
    <form action={action} className="mt-10 space-y-4">
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <ErrorBox error={state?.error} />
      <label className={label}>Email<input name="email" type="email" required autoComplete="email" defaultValue={state?.fields?.email} placeholder="you@company.com" className={input} /></label>
      <label className={label}>Password<PasswordInput name="password" placeholder="Your password" autoComplete="current-password" /></label>
      <button disabled={pending} className="btn-primary w-full !py-3 disabled:opacity-60">{pending ? "Signing in…" : "Sign in"}</button>
      <p className="pt-2 text-sm muted">New to Orbit? <Link href={`/signup${q}`} className="text-white underline underline-offset-2">Create an account</Link></p>
    </form>
  );
}

export function SignUpForm({ callbackUrl, invited }: { callbackUrl: string; invited: boolean }) {
  const [state, action, pending] = useActionState(signUpAction, null);
  const f = state?.fields ?? {};
  const q = callbackUrl !== "/dashboard" ? `?callbackUrl=${encodeURIComponent(callbackUrl)}` : "";
  return (
    <form action={action} className="mt-10 space-y-4">
      <input type="hidden" name="callbackUrl" value={callbackUrl} />
      <ErrorBox error={state?.error} />
      <label className={label}>Full name *<input name="name" required autoComplete="name" defaultValue={f.name} placeholder="Aarav Sharma" className={input} /></label>
      {!invited && <label className={label}>Business name *<input name="business" required autoComplete="organization" defaultValue={f.business} placeholder="Sharma Textiles" className={input} /></label>}
      <label className={label}>Work email *<input name="email" type="email" required autoComplete="email" defaultValue={f.email} placeholder="you@company.com" className={input} /></label>
      <label className={label}>Phone <span className="opacity-60">(optional)</span><input name="phone" type="tel" autoComplete="tel" defaultValue={f.phone} placeholder="+91 98100 00000" className={input} /></label>
      <label className={label}>Password *<PasswordInput name="password" placeholder="8+ characters, a letter & a number" autoComplete="new-password" /></label>
      <label className={label}>Confirm password *<PasswordInput name="confirm" placeholder="Repeat your password" autoComplete="new-password" /></label>
      <label className="flex items-start gap-2 text-left text-xs muted">
        <input type="checkbox" name="terms" required className="mt-0.5" />
        <span>I agree to Orbit&apos;s <Link href="/terms" target="_blank" className="underline">Terms</Link> and <Link href="/privacy" target="_blank" className="underline">Privacy Policy</Link>.</span>
      </label>
      <button disabled={pending} className="btn-primary w-full !py-3 disabled:opacity-60">{pending ? "Creating account…" : invited ? "Create account & join" : "Create account"}</button>
      <p className="pt-2 text-sm muted">Already have an account? <Link href={`/signin${q}`} className="text-white underline underline-offset-2">Sign in</Link></p>
    </form>
  );
}
