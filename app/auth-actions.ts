"use server";
import { AuthError, CredentialsSignin } from "next-auth";
import { z } from "zod";
import { signIn } from "@/auth";
import { db } from "@/lib/db";
import { hashPassword, passwordProblem } from "@/lib/password";
import { safeRedirect } from "@/lib/redirect";
import { seedWorkspace } from "@/lib/seed";

export type FormState = { error?: string; fields?: Record<string, string> } | null;

const text = (f: FormData, k: string) => String(f.get(k) ?? "").trim();

async function signInOrError(email: string, password: string, redirectTo: string): Promise<string | null> {
  try {
    await signIn("credentials", { email, password, redirectTo });
    return null; // not reached: signIn redirects on success
  } catch (e) {
    if (e instanceof CredentialsSignin && e.code === "locked") return "Too many failed attempts. Try again in 15 minutes.";
    if (e instanceof AuthError) return "Incorrect email or password.";
    throw e; // the redirect after a successful sign-in
  }
}

export async function signInAction(_prev: FormState, form: FormData): Promise<FormState> {
  const email = text(form, "email").toLowerCase();
  const password = String(form.get("password") ?? "");
  if (!email || !password) return { error: "Enter your email and password.", fields: { email } };
  const error = await signInOrError(email, password, safeRedirect(text(form, "callbackUrl")));
  return { error: error ?? undefined, fields: { email } };
}

const SignUp = z.object({
  name: z.string().min(2, "Enter your full name.").max(80),
  business: z.string().max(80),
  email: z.string().toLowerCase().email("Enter a valid email address.").max(200),
  phone: z.string().max(20).refine((v) => v === "" || /^\+?[\d\s()-]{7,20}$/.test(v), "Enter a valid phone number, or leave it blank."),
});

export async function signUpAction(_prev: FormState, form: FormData): Promise<FormState> {
  const fields = { name: text(form, "name"), business: text(form, "business"), email: text(form, "email"), phone: text(form, "phone") };
  const redirectTo = safeRedirect(text(form, "callbackUrl"));
  const viaInvite = redirectTo.startsWith("/invite/");

  const parsed = SignUp.safeParse(fields);
  if (!parsed.success) return { error: parsed.error.issues[0].message, fields };
  if (!viaInvite && parsed.data.business.length < 2) return { error: "Enter your business name.", fields };
  const password = String(form.get("password") ?? "");
  const problem = passwordProblem(password);
  if (problem) return { error: problem, fields };
  if (password !== String(form.get("confirm") ?? "")) return { error: "Passwords don't match.", fields };
  if (form.get("terms") !== "on") return { error: "Please accept the Terms and Privacy Policy.", fields };

  const { name, business, email, phone } = parsed.data;
  if (await db.user.findUnique({ where: { email } })) return { error: "An account with this email already exists. Sign in instead.", fields };

  const passwordHash = await hashPassword(password);
  const user = await db.user.create({ data: { name, email, phone: phone || null, passwordHash } });
  // Invited people join the inviter's workspace instead of getting their own.
  if (!viaInvite) {
    const member = await db.member.create({ data: { role: "OWNER", user: { connect: { id: user.id } }, workspace: { create: { name: business } } } });
    await seedWorkspace(member.workspaceId);
  }

  const error = await signInOrError(email, password, redirectTo);
  return { error: error ?? undefined, fields };
}

export async function changePasswordAction(_prev: FormState, form: FormData): Promise<FormState & { ok?: boolean }> {
  const { auth } = await import("@/auth");
  const { verifyPassword } = await import("@/lib/password");
  const session = await auth();
  if (!session?.user?.id) return { error: "Your session expired. Sign in again." };
  const user = await db.user.findUnique({ where: { id: session.user.id } });
  if (!user || !(await verifyPassword(String(form.get("current") ?? ""), user.passwordHash))) return { error: "Your current password is incorrect." };
  const next = String(form.get("password") ?? "");
  const problem = passwordProblem(next);
  if (problem) return { error: problem };
  if (next !== String(form.get("confirm") ?? "")) return { error: "New passwords don't match." };
  await db.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(next), failedLogins: 0, lockedUntil: null } });
  return { ok: true };
}
