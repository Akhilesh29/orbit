import Link from "next/link";
import { redirect } from "next/navigation";
import { auth, signIn } from "@/auth";
import { Logo } from "@/components/Logo";

const errors: Record<string, string> = {
  AccessDenied: "Access was denied. Try a different Google account.",
  Configuration: "Sign-in isn't configured yet. Please try again later.",
};

export default async function SignIn({ searchParams }: { searchParams: Promise<{ callbackUrl?: string; error?: string }> }) {
  const { callbackUrl, error } = await searchParams;
  // Keep only the path of the callback (never another site) so deep links survive sign-in.
  let redirectTo = "/dashboard";
  try {
    const u = new URL(callbackUrl ?? "", "http://local");
    if (u.pathname.startsWith("/") && !u.pathname.startsWith("//")) redirectTo = u.pathname + u.search;
    if (redirectTo === "/" || redirectTo.startsWith("/signin")) redirectTo = "/dashboard";
  } catch {}
  if ((await auth())?.user) redirect(redirectTo);

  return (
    <main className="flex min-h-screen items-center justify-center px-6">
      <div className="w-full max-w-sm text-center">
        <div className="flex justify-center"><Logo /></div>
        <h1 className="mt-10 text-3xl font-semibold tracking-tight">Sign in to your account</h1>
        <p className="mt-2 text-sm muted">Welcome back. Continue to your Orbit workspace.</p>
        {error && (
          <p className="mt-6 rounded-xl border border-white/20 px-4 py-3 text-sm">
            {errors[error] ?? "Something went wrong signing in. Please try again."}
          </p>
        )}
        <form action={async () => { "use server"; await signIn("google", { redirectTo }); }}>
          <button type="submit" className="btn-primary mt-10 w-full !py-3">
            <svg viewBox="0 0 24 24" className="h-5 w-5"><path fill="currentColor" d="M21.6 12.2c0-.7-.1-1.4-.2-2H12v3.8h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3zM12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22zM6.4 14a6 6 0 0 1 0-3.9V7.5H3.1a10 10 0 0 0 0 9zM12 6c1.5 0 2.8.5 3.8 1.5l2.9-2.9A10 10 0 0 0 3.1 7.5L6.4 10C7.2 7.8 9.4 6 12 6z"/></svg>
            Sign in with Google
          </button>
        </form>
        <p className="mt-8 text-xs muted">By continuing you agree to Orbit&apos;s <Link href="/terms" className="underline">Terms</Link> and <Link href="/privacy" className="underline">Privacy Policy</Link>.</p>
      </div>
    </main>
  );
}
