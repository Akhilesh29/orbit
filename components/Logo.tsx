import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 text-lg font-semibold tracking-tight">
      <span className="relative inline-block h-6 w-6 rounded-full border-2 border-white">
        <span className="absolute -right-1 top-0 h-2 w-2 rounded-full bg-white" />
      </span>
      Orbit
    </Link>
  );
}
