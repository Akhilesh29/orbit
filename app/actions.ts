"use server";
import { db } from "@/lib/db";

export async function joinWaitlist(_prev: string | null, form: FormData): Promise<string> {
  const email = String(form.get("email") ?? "").trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return "Please enter a valid email.";
  await db.waitlistEntry.upsert({ where: { email }, create: { email }, update: {} });
  return "You're on the list. We'll be in touch soon.";
}
