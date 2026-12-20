// @vitest-environment jsdom
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { beforeEach, expect, it } from "vitest";
import { parseCultureSetCsv } from "@/model/society/culture-set-csv";
import { NameBases } from "@/model/society/names/name-bases";
import { Names } from "@/model/society/names/names-generator";
import { Toponyms } from "@/model/society/names/toponyms-generator";
import { Dialog } from "@/ui/dialog/dialog";
import { DIALOGS_MARKUP } from "@/ui/dialog/dialog-testing";
import { NamesbaseFile } from "./namesbase-file";

const names = ["Alpha", "Beta", "Gamma"];

beforeEach(() => {
  document.body.innerHTML = DIALOGS_MARKUP;
});

it("reads back what it writes, a list or a single base", () => {
  const bases = [NameBases.compose("one", "One", [4, 8], names), NameBases.compose("two", "Two", [4, 8], names, "l")];
  expect(NamesbaseFile.parse(NamesbaseFile.format(bases))).toEqual(bases);
  expect(NamesbaseFile.parse(JSON.stringify(bases[0]))).toEqual([bases[0]]);
});

it("reads every shipped base back as it is", async () => {
  await NameBases.loadAll();
  expect(NamesbaseFile.parse(NamesbaseFile.format(NameBases.loaded()))).toEqual(NameBases.loaded());
});

it("imports the Russian fantasy TXT and uses its complete names for D&D Classic", () => {
  const asset = (file: string) => readFileSync(resolve("public/cultures", file), "utf-8");
  const bases = NamesbaseFile.parse(asset("russian-fantasy-names.txt"));
  const ids = new Set(bases.map(({ id }) => id));
  const classic = parseCultureSetCsv(asset("dnd-classic-ru.csv"), "", id => ids.has(id));
  expect(ids).toEqual(new Set(classic.cultures.map(({ base }) => base)));

  const previous = options.map.nameBases;
  options.map.nameBases = NamesbaseFile.merge(bases, false);
  try {
    const allNames = new Set<string>();
    for (const { id, places, waters } of bases) {
      expect(places.names.length).toBeGreaterThanOrEqual(100);
      const waterNames = waters?.names ?? [];
      expect(waterNames).toHaveLength(15);
      for (const name of [...places.names, ...waterNames]) {
        expect(name).toMatch(/^[А-ЯЁ][а-яё]*(?:[ -][а-яё]+)*$/);
        const key = name.toLowerCase().replaceAll("ё", "е");
        expect(allNames.has(key)).toBe(false);
        allNames.add(key);
      }

      const taken = new Set(places.names);
      const burg = { i: 1, cell: 0, x: 0, y: 0, capital: 1 };
      for (const name of places.names) {
        taken.delete(name);
        expect(Toponyms.burg(burg, { baseId: id, burgs: [], taken }).name).toBe(name);
        taken.add(name);
      }
      expect(waterNames).toContain(Names.getWater(id));
    }
  } finally {
    options.map.nameBases = previous;
  }
});

it("reads an older file a line a base and tells which lines are broken", () => {
  const bases = NamesbaseFile.parse("Elvish|5|10|ln|0|Alpha,Beta,Gamma\r\nBroken|5|10\nElvish|4|9||0|Alpha,Beta,Gamma");
  expect(bases.map(({ id, length }) => [id, length])).toEqual([
    ["elvish", [5, 10]],
    ["elvish-2", [4, 9]]
  ]);
  expect(document.querySelector(".dialog-message")?.textContent).toContain("Broken|5|10");
  Dialog.closeAll();
});

it("uploads bases as custom ones, never in place of a built-in one", () => {
  const [builtIn] = NameBases.ids();
  const { name } = NameBases.entry(builtIn);
  options.map.nameBases = [
    NameBases.compose(builtIn, name, [4, 8], names),
    NameBases.compose("mine", "Mine", [4, 8], names)
  ];
  const file = [NameBases.compose(builtIn, name, [5, 9], names), NameBases.compose("mine", "Mine", [5, 9], names)];
  const ids = (replace: boolean) => NamesbaseFile.merge(file, replace).map(({ id, length }) => [id, length[0]]);
  expect(ids(true)).toEqual([
    [builtIn, 4],
    [`${builtIn}-2`, 5],
    ["mine", 5]
  ]);
  expect(ids(false)).toEqual([
    [builtIn, 4],
    ["mine", 4],
    [`${builtIn}-2`, 5],
    ["mine-2", 5]
  ]);
  options.map.nameBases = [];
});

it("leaves out built-in bases as they ship, even where they are edited", async () => {
  const [id] = NameBases.ids();
  await NameBases.load([id]);
  const shipped = structuredClone(NameBases.find(id)!);
  NameBases.edit(id).length = [1, 2];
  expect(await NamesbaseFile.withoutShipped([shipped, NameBases.find(id)!])).toEqual([NameBases.find(id)]);
  options.map.nameBases = [];
});
