import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { formatCultureSetCsv, parseCultureSetCsv } from "./culture-set-csv";
import { NAME_BASE_SCHEMA } from "./names/name-base-schema";

describe("culture set CSV", () => {
  it("works with a name alone and takes the set name from the file", () => {
    expect(parseCultureSetCsv("name\nЗоряне", "Зоряне")).toMatchObject({
      name: "Зоряне",
      cultures: [{ name: "Зоряне", base: "english", development: 33, weight: 1, shield: "round" }]
    });
  });

  it("round-trips an exported set with stable IDs, quotes and multiline text", () => {
    const csv =
      '\uFEFFname;set;base;source;weight\r\n"Северные; ""лины""";D&D Test;other-base;"Книга, глава 2\r\nприложение";0.000000001';
    const set = parseCultureSetCsv(csv, "", id => ["english", "other-base"].includes(id));
    expect(set.cultures[0]).toMatchObject({
      name: 'Северные; "лины"',
      base: "other-base",
      source: "Книга, глава 2\nприложение",
      weight: 0.000000001
    });
    expect(parseCultureSetCsv(formatCultureSetCsv(set), "", id => ["other-base", "english"].includes(id))).toEqual(set);
  });

  it.each([
    ["base\nenglish", "Line 1, field name"],
    ["name,Name\nX,Y", "Line 1, field Name"],
    ["name,name\nX,Y", "Line 1, field name"],
    ["name,sort\nX,() => 5", "Line 1, field sort"],
    ['name\n""', "Line 2, field name"],
    ["name\nСеверяне\nсеверяне", "Line 3, field name"],
    ["name,base\nX,0", "Line 2, field base"],
    ["name,base\nX,missing", "Line 2, field base"],
    ["name,weight\nX,0", "Line 2, field weight"],
    ["name,development\nX,101", "Line 2, field development"],
    ["name,shield\nX,random", "Line 2, field shield"],
    ["name,biomes\nX,0", "Line 2, field biomes"],
    ["name,height\nX,19", "Line 2, field height"],
    ["name,temperature\nX,NaN", "Line 2, field temperature"],
    ["name,water\nX,portal", "Line 2, field water"],
    ['name,source\nX,"a\nb"\nY,"unfinished', "Line 4, field source"],
    ["name,source\nX", "Line 2, field source"],
    ["name,set\nX,First\nY,Second", "Line 3, field set"],
    ["name\n<script>", "Line 2, field name"]
  ])("rejects malformed or invalid input %s", (csv, message) => {
    expect(() => parseCultureSetCsv(csv, "Test", id => id === "english")).toThrow(message);
  });

  it("round-trips reference cultures with zero selection weight", () => {
    const set = parseCultureSetCsv("name,weight\nЛюди,1\nПолуэльфы,0", "Test");
    expect(set.cultures.map(({ weight }) => weight)).toEqual([1, 0]);
    expect(parseCultureSetCsv(formatCultureSetCsv(set), "")).toEqual(set);
  });

  it("validates the bundled CSV against the supplied Cyrillic name bases", () => {
    const dir = new URL("../../../public/cultures/", import.meta.url);
    const bases = JSON.parse(readFileSync(new URL("dnd-fantasy-ru-names.json", dir), "utf-8")).map((base: unknown) =>
      NAME_BASE_SCHEMA.parse(base)
    );
    const hasBase = (id: string) => bases.some((base: { id: string }) => base.id === id);
    const dnd = parseCultureSetCsv(readFileSync(new URL("dnd-fantasy-ru.csv", dir), "utf-8"), "", hasBase);
    expect(dnd.name).toBe("D&D Fantasy");
    expect(dnd.cultures).toHaveLength(100);
    expect(dnd.cultures.filter(({ weight }) => weight > 0)).toHaveLength(84);
    expect(dnd.cultures.find(({ name }) => name === "Полуэльфы")?.weight).toBe(0);
    expect(dnd.cultures.find(({ name }) => name === "Полуорки")?.weight).toBe(0);
    expect(dnd.cultures.every(culture => culture.source && /[А-Яа-яЁё]/.test(culture.name))).toBe(true);
    expect(new Set(dnd.cultures.map(culture => culture.base)).size).toBe(bases.length);
    const classic = parseCultureSetCsv(readFileSync(new URL("dnd-classic-ru.csv", dir), "utf-8"), "", hasBase);
    expect(classic.name).toBe("D&D Classic");
    expect(classic.cultures).toHaveLength(12);
    expect(classic.cultures.map(({ name }) => name)).not.toContain("Полуэльфы");
    expect(classic.cultures.map(({ name }) => name)).not.toContain("Полуорки");
    expect(classic.cultures.every(({ source }) => !/Spelljammer|Eberron|Warcraft/.test(source))).toBe(true);
    expect(Math.min(...classic.cultures.map(({ development }) => development))).toBe(32);
    expect(Math.max(...classic.cultures.map(({ development }) => development))).toBe(38);

    expect(parseCultureSetCsv(readFileSync(new URL("example.csv", dir), "utf-8"), "").cultures).toHaveLength(2);
  });
});
