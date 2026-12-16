import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { Logo } from "@/components/Logo";
import { SignInForm } from "@/components/AuthForms";
import { safeRedirect } from "@/lib/redirect";

export const metadata: Metadata = { title: "Sign in · Orbit" };

export default async function SignIn({ searchParams }: { searchParams: Promise<{ callbackUrl?: string }> }) {
  const redirectTo = safeRedirect((await searchParams).callbackUrl);
  if ((await auth())?.user) redirect(redirectTo);
  return (
    <main className="flex min-h-screen items-center justify-center px-6 py-16">
      <div className="w-full max-w-sm text-center">
        <div className="flex justify-center"><Logo /></div>
        <h1 className="mt-10 text-3xl font-semibold tracking-tight">Sign in to your account</h1>
        <p className="mt-2 text-sm muted">Welcome back. Continue to your Orbit workspace.</p>
        <SignInForm callbackUrl={redirectTo} />
      </div>
    </main>
  );
}
