import NextAuth, { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import { z } from "zod";
import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import authConfig from "./auth.config";

const MAX_FAILURES = 5;
const LOCK_MINUTES = 15;

/** Thrown when an account is temporarily locked after too many failed attempts. */
class AccountLocked extends CredentialsSignin {
  code = "locked";
}

const Login = z.object({ email: z.string().trim().toLowerCase().email(), password: z.string().min(1).max(200) });

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(raw) {
        const parsed = Login.safeParse(raw);
        if (!parsed.success) return null;
        const { email, password } = parsed.data;
        const user = await db.user.findUnique({ where: { email } });
        if (!user?.passwordHash) {
          await verifyPassword(password, "scrypt:AAAA:AAAA"); // similar timing whether or not the user exists
          return null;
        }
        if (user.lockedUntil && user.lockedUntil > new Date()) throw new AccountLocked();

        if (!(await verifyPassword(password, user.passwordHash))) {
          const failures = user.failedLogins + 1;
          await db.user.update({
            where: { id: user.id },
            data: failures >= MAX_FAILURES
              ? { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) }
              : { failedLogins: failures },
          });
          return null;
        }
        if (user.failedLogins || user.lockedUntil) await db.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } });
        return { id: user.id, name: user.name, email: user.email };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    jwt({ token, user }) {
      if (user?.id) token.uid = user.id;
      return token;
    },
    session({ session, token }) {
      if (token.uid) session.user.id = token.uid as string;
      return session;
    },
  },
});
