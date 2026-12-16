import type { NextAuthConfig } from "next-auth";

// Edge-safe config (no database): used by middleware to check the session cookie.
// The email/password provider lives in auth.ts because it needs the database.
export default {
  providers: [],
  pages: { signIn: "/signin", error: "/signin" },
  session: { strategy: "jwt" },
  callbacks: {
    authorized({ auth, request }) {
      if (request.nextUrl.pathname.startsWith("/dashboard")) return !!auth?.user;
      return true;
    },
  },
} satisfies NextAuthConfig;
