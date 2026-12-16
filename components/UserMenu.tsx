import { signOut } from "@/auth";
import { switchWorkspace } from "@/app/dashboard/team-actions";

type User = { name?: string | null; email?: string | null; image?: string | null };
type Ws = { id: string; name: string };

export function UserMenu({ user, workspace, current, workspaces }: { user: User; workspace: string; current: string; workspaces: Ws[] }) {
  const initials = (user.name ?? user.email ?? "?").split(" ").map((p) => p[0]).join("").slice(0, 2).toUpperCase();
  return (
    <div className="rounded-xl border border-white/10 p-3">
      <div className="flex items-center gap-3">
        {user.image
          ? <img src={user.image} alt="" referrerPolicy="no-referrer" className="h-8 w-8 rounded-full grayscale" />
          : <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-xs font-semibold text-black">{initials}</span>}
        <div className="min-w-0 text-xs">
          <p className="truncate font-medium">{user.name ?? user.email}</p>
          <p className="truncate muted">{workspace}</p>
        </div>
      </div>
      {workspaces.length > 1 && (
        <div className="mt-3 border-t border-white/10 pt-2">
          <p className="px-1 pb-1 text-[10px] uppercase tracking-wider muted">Switch workspace</p>
          {workspaces.map((w) => (
            <form key={w.id} action={switchWorkspace.bind(null, w.id)}>
              <button disabled={w.id === current} className="flex w-full items-center justify-between rounded-md px-1 py-1 text-left text-xs hover:bg-white/5 disabled:cursor-default disabled:hover:bg-transparent">
                <span className="truncate">{w.name}</span>{w.id === current && <span>✓</span>}
              </button>
            </form>
          ))}
        </div>
      )}
      <form action={async () => { "use server"; await signOut({ redirectTo: "/" }); }}>
        <button className="mt-3 w-full rounded-lg border border-white/10 py-1.5 text-xs muted hover:bg-white/5 hover:text-white">Sign out</button>
      </form>
    </div>
  );
}
