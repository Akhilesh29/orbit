"use client";
import { useActionState } from "react";
import { joinWaitlist } from "@/app/actions";

export function WaitlistForm() {
  const [msg, action, pending] = useActionState(joinWaitlist, null);
  return (
    <>
      <form action={action} className="mx-auto mt-8 flex max-w-md gap-2">
        <input name="email" type="email" required placeholder="you@company.com" className="flex-1 rounded-full border border-black/15 px-5 py-2.5 text-sm outline-none focus:border-black" />
        <button disabled={pending} className="rounded-full bg-black px-5 py-2.5 text-sm font-medium text-white disabled:opacity-60">{pending ? "Joining…" : "Join the waitlist"}</button>
      </form>
      {msg && <p className="mt-4 text-sm text-black/70">{msg}</p>}
    </>
  );
}
