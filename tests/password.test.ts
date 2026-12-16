import { describe, expect, it } from "vitest";
import { hashPassword, passwordProblem, verifyPassword } from "@/lib/password";

describe("password hashing", () => {
  it("verifies the right password and rejects others", async () => {
    const h = await hashPassword("diwali2026");
    expect(h).toMatch(/^scrypt:[A-Za-z0-9+/=]+:[A-Za-z0-9+/=]+$/);
    expect(await verifyPassword("diwali2026", h)).toBe(true);
    expect(await verifyPassword("Diwali2026", h)).toBe(false);
    expect(await verifyPassword("", h)).toBe(false);
  });
  it("salts each hash", async () => {
    expect(await hashPassword("same-pass1")).not.toBe(await hashPassword("same-pass1"));
  });
  it("rejects missing or malformed hashes", async () => {
    for (const bad of [null, undefined, "", "plain", "bcrypt:x:y", "scrypt::"]) expect(await verifyPassword("x", bad)).toBe(false);
  });
});

describe("passwordProblem", () => {
  it("enforces length and a letter + number", () => {
    expect(passwordProblem("short1")).toMatch(/8 characters/);
    expect(passwordProblem("onlyletters")).toMatch(/letter and one number/);
    expect(passwordProblem("12345678")).toMatch(/letter and one number/);
    expect(passwordProblem("namaste123")).toBeNull();
  });
});
