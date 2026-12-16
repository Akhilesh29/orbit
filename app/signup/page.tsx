import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Logo } from "@/components/Logo";
import { SignUpForm } from "@/components/AuthForms";
import { safeRedirect } from "@/lib/redirect";

export const metadata: Metadata = { title: "Create your account · Orbit" };

export default async function SignUp({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const redirectTo = safeRedirect((await searchParams).callbackUrl);
  if ((await auth())?.user) redirect(redirectTo);
  const invited = redirectTo.startsWith("/invite/");
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm text-center">
        <div className="flex justify-center"><Logo /></div>
        <h1 className="mt-10 text-3xl font-semibold tracking-tight">{invited ? "Create an account to join" : "Create your Orbit account"}</h1>
        <p className="mt-2 text-sm muted">{invited ? "You'll join your team's workspace right after." : "Free during early access. Takes a minute."}</p>
        <SignUpForm callbackUrl={redirectTo} invited={invited} />
      </div>
    </main>
  );
}
