import { describe, expect, it, vi } from "vitest";
import { z } from "zod";

vi.mock("server-only", () => ({}));
vi.mock("@/lib/quota", () => ({ AiLimitError: class extends Error {} }));
const { strictSchema } = await import("@/lib/ai");
const { AudienceFilters } = await import("@/lib/audience");

type Node = Record<string, unknown>;
/** Every object node, at any depth. */
function objects(node: unknown, out: Node[] = []): Node[] {
  if (Array.isArray(node)) node.forEach((n) => objects(n, out));
  else if (node && typeof node === "object") {
    const n = node as Node;
    if (n.type === "object") out.push(n);
    Object.values(n).forEach((v) => objects(v, out));
  }
  return out;
}

describe("strictSchema (Groq strict mode)", () => {
  const schema = strictSchema(z.object({
    audiences: z.array(z.object({ name: z.string(), filters: AudienceFilters, score: z.number().int() })),
  }));

  it("closes every object and requires every property", () => {
    const objs = objects(schema);
    expect(objs.length).toBe(3);
    for (const o of objs) {
      expect(o.additionalProperties).toBe(false);
      expect(o.required).toEqual(Object.keys(o.properties as object));
    }
  });

  it("drops $schema and zod's safe-integer bounds", () => {
    const json = JSON.stringify(schema);
    expect(json).not.toContain("$schema");
    expect(json).not.toContain(String(Number.MAX_SAFE_INTEGER));
  });

  it("keeps nullable fields as a union with null", () => {
    expect(JSON.stringify(schema)).toContain('"type":"null"');
  });
});
