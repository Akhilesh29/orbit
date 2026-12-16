"use client";
import { useTransition } from "react";
import type { Role } from "@prisma/client";
import { updateMemberRole } from "@/app/dashboard/actions";
import { roleLabel } from "@/lib/data";

export function RoleSelect({ memberId, role, disabled }: { memberId: string; role: Role; disabled: boolean }) {
  const [pending, start] = useTransition();
  return (
    <select defaultValue={role} disabled={disabled || pending}
      onChange={(e) => start(() => updateMemberRole(memberId, e.target.value as Role))}
      className="rounded-lg border border-white/15 bg-black px-2 py-1 text-xs disabled:opacity-50">
      {(Object.keys(roleLabel) as Role[]).map((r) => <option key={r} value={r}>{roleLabel[r]}</option>)}
    </select>
  );
}
