import { describe, expect, it } from "vitest";
import { parseCsv, toCsv } from "@/lib/csv";

describe("parseCsv", () => {
  it("parses plain rows and skips blank lines", () => {
    expect(parseCsv("name,city\nAarav,Delhi\n\nPriya,Kochi\n")).toEqual([["name", "city"], ["Aarav", "Delhi"], ["Priya", "Kochi"]]);
  });
  it("handles quotes, escaped quotes, commas and newlines inside fields", () => {
    expect(parseCsv('a,b\n"Sharma, Aarav","said ""hi""\nthere"')).toEqual([["a", "b"], ["Sharma, Aarav", 'said "hi"\nthere']]);
  });
  it("handles CRLF, a BOM and a missing trailing newline", () => {
    expect(parseCsv("﻿name,ltv\r\nMeera,76800")).toEqual([["name", "ltv"], ["Meera", "76800"]]);
  });
  it("keeps empty fields", () => {
    expect(parseCsv("a,,c\n")).toEqual([["a", "", "c"]]);
  });
  it("round-trips with toCsv", () => {
    const rows = [["name", "notes"], ["Aarav", 'likes "gold", lamps\nand gifts'], ["Priya", ""]];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
});

describe("toCsv", () => {
  it("neutralises spreadsheet formulas", () => {
    expect(toCsv([["=HYPERLINK(\"x\")", "+1", "-2", "@a", "ok"]])).toBe(`"'=HYPERLINK(""x"")",'+1,'-2,'@a,ok\r\n`);
  });
});
