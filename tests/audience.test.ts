import { describe, expect, it } from "vitest";
import { audienceWhere, describeFilters, type AudienceFilters } from "@/lib/audience";

const base: AudienceFilters = { lifecycle: [], languages: [], cities: [], minLtv: null, maxLtv: null, minOrders: null, maxOrders: null, seenWithinDays: null, notSeenForDays: null };

describe("describeFilters", () => {
  it("labels an empty audience as everyone", () => {
    expect(describeFilters(base)).toEqual(["All customers"]);
  });
  it("describes each rule", () => {
    expect(describeFilters({ ...base, lifecycle: ["AT_RISK"], languages: ["Hindi"], minLtv: 30000, minOrders: 3, maxOrders: 9, notSeenForDays: 30 }))
      .toEqual(["At risk", "Hindi", "₹30,000+ LTV", "3–9 orders", "Inactive 30d+"]);
  });
  it("flags invalid rules", () => {
    expect(describeFilters({ lifecycle: "oops" })).toEqual(["Invalid rules"]);
  });
});

describe("audienceWhere", () => {
  it("scopes to the workspace and matches nobody for invalid rules", () => {
    expect(audienceWhere("w1", { nope: true })).toEqual({ workspaceId: "w1", id: "__invalid__" });
  });
  it("builds case-insensitive language and range filters", () => {
    const w = audienceWhere("w1", { ...base, languages: ["hindi"], minLtv: 100, maxLtv: 500 });
    expect(w).toEqual({
      workspaceId: "w1",
      AND: [
        { OR: [{ language: { equals: "hindi", mode: "insensitive" } }] },
        { ltv: { gte: 100, lte: 500 } },
      ],
    });
  });
});
