import { signOut } from "@/auth";

type User = { name?: string | null; email?: string | null; image?: string | null };

export function UserMenu({ user, workspace }: { user: User; workspace: string }) {
  const initials = (user.name ?? user.email ?? "?").split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div className="mt-auto rounded-xl border border-white/10 p-3">
      <div className="flex items-center gap-3">
        {user.image
          ? <img src={user.image} alt="" referrerPolicy="no-referrer" className="h-8 w-8 rounded-full grayscale" />
          : <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-xs font-semibold text-black">{initials}</span>}
        <div className="min-w-0 text-xs">
          <p className="truncate font-medium">{user.name ?? user.email}</p>
          <p className="truncate muted">{workspace}</p>
        </div>
      </div>
      <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}>
        <button className="mt-3 w-full rounded-lg border border-white/10 py-1.5 text-xs muted hover:bg-white/5 hover:text-white">Sign out</button>
      </form>
    </div>
  );
}
