"use client";
import { useActionState } from "react";
import { changePasswordAction } from "@/app/auth-actions";

export function ChangePassword() {
  const [state, action, pending] = useActionState(changePasswordAction, null);
  return (
    <form action={action} key={state && "ok" in state && state.ok ? "done" : "form"} className="card space-y-3 p-6">
      <h2 className="font-medium">Change password</h2>
      <input name="current" type="password" required autoComplete="current-password" placeholder="Current password" className="input" />
      <input name="password" type="password" required autoComplete="new-password" placeholder="New password" className="input" />
      <input name="confirm" type="password" required autoComplete="new-password" placeholder="Confirm new password" className="input" />
      {state?.error && <p className="text-xs text-white/80">⚠︎ {state.error}</p>}
      {state && "ok" in state && state.ok && <p className="text-xs muted">✓ Password updated.</p>}
      <button disabled={pending} className="btn-ghost w-full disabled:opacity-60">{pending ? "Updating…" : "Update password"}</button>
    </form>
  );
}
