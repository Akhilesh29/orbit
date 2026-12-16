/** Keep only the path of a callback URL (never another site); default to the dashboard. */
export function safeRedirect(callbackUrl: string | null | undefined): string {
  try {
    const u = new URL(callbackUrl ?? "", "http://local");
    const path = u.pathname + u.search;
    if (!u.pathname.startsWith("/") || u.pathname.startsWith("//")) return "/dashboard";
    if (path === "/" || path.startsWith("/signin") || path.startsWith("/signup")) return "/dashboard";
    return path;
  } catch {
    return "/dashboard";
  }
}
