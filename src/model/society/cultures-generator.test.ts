import { afterEach, expect, it, vi } from "vitest";
import { Options } from "@/model/options/options-model";
import { Cultures } from "./cultures-generator";
import { importCultureSet } from "./custom-culture-sets";

afterEach(() => {
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it("uses the requested culture set when regenerating an existing map", () => {
  options = Options.getDefaultOptions();
  options.map.cultures.set = "english";
  options.generation.cultures = { ...options.generation.cultures, set: "highFantasy", limit: 16 };
  const cells = { i: Array.from({ length: 500 }, (_, i) => i), s: Array(500).fill(1), h: [], t: [] };
  vi.stubGlobal("pack", { cells });
  vi.stubGlobal("grid", { cells: { temp: [] } });
  const getDefault = Cultures.getDefault.bind(Cultures);
  let names: string[] = [];
  vi.spyOn(Cultures, "getDefault").mockImplementation(count => {
    names = getDefault(count).map(culture => culture.name);
    throw new Error("stop before placement");
  });

  expect(() => Cultures.regenerate()).toThrow("stop before placement");
  expect(options.map.cultures.set).toBe("highFantasy");
  expect(Cultures.getDefault).toHaveBeenCalledWith(16);
  expect(names.includes("Quenian")).toBe(true);
});

it("recomputes a renamed culture's code without clashing with other cultures", () => {
  vi.stubGlobal("pack", {
    cultures: [
      { i: 0, name: "Wildlands", code: "Wi" },
      { i: 1, name: "Old", code: "Ol" },
      { i: 2, name: "Salt", code: "Sa" }
    ]
  });
  Cultures.rename(1, "Saltmere");
  expect(pack.cultures[1]).toMatchObject({ name: "Saltmere", code: "SA" });
  expect(() => Cultures.rename(5, "X")).toThrow("Culture 5 does not exist");
});

it("ranks centers by the imported biome, elevation, temperature and water preferences", async () => {
  const storage = new Map<string, string>();
  vi.stubGlobal("localStorage", {
    getItem: (key: string) => storage.get(key) ?? null,
    setItem: (key: string, value: string) => storage.set(key, value)
  });
  const cells = {
    h: [32, 32, 58, 32, 32],
    s: [80, 80, 80, 80, 80],
    t: [1, 1, 1, 1, 3],
    biome: [6, 4, 6, 6, 6],
    g: [0, 1, 2, 3, 4],
    haven: [0, 0, 0, 0, 0],
    f: [0, 0, 0, 0, 0],
    r: [0, 0, 0, 0, 0]
  };
  vi.stubGlobal("pack", { cells, features: [{ type: "ocean" }] });
  vi.stubGlobal("grid", { cells: { temp: [15, 15, 15, -5, 15] } });
  await importCultureSet("name,biomes,height,temperature,water\nБереговые,6,32,15,coast", "Test.csv");

  const [culture] = Cultures.getDefault(1, "csv:test");
  const sort = culture.sort!;
  expect([1, 2, 3, 4].every(cell => sort(0) > sort(cell))).toBe(true);
});
