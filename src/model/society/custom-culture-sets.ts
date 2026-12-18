import { CULTURE_SETS, isCustomCultureSetId } from "@/data/culture-sets";
import { NAME_BASE_SCHEMA } from "@/model/society/names/name-base-schema";
import { NameBases } from "@/model/society/names/name-bases";
import type { NameBase } from "@/types/names";
import { log } from "@/utils/logger";
import { safeParseJSON } from "@/utils/string-utils";
import { type CsvCultureSet, formatCultureSetCsv, parseCultureSetCsv } from "./culture-set-csv";

const STORAGE_KEY = "fmg-culture-csv-sets";

interface CustomSet extends CsvCultureSet {
  id: string;
  bases: NameBase[];
}

let cachedText: string | null = null;
let cachedSets: CustomSet[] = [];

export function listCustomCultureSets(): CustomSet[] {
  const text = localStorage.getItem(STORAGE_KEY);
  if (text === cachedText) return cachedSets;

  const stored: unknown = safeParseJSON(text ?? "");
  const sets: CustomSet[] = [];
  if (Array.isArray(stored)) {
    for (const entry of stored) {
      if (!entry || typeof entry.csv !== "string" || !Array.isArray(entry.bases)) continue;
      try {
        const set = parseCultureSetCsv(entry.csv, "");
        const bases = entry.bases.flatMap((base: unknown) => {
          const parsed = NAME_BASE_SCHEMA.safeParse(base);
          return parsed.success ? [parsed.data] : [];
        });
        sets.push({ ...set, id: customId(set.name), bases });
      } catch (error) {
        log.warn("Cannot read a saved culture set", error);
      }
    }
  }
  cachedText = text;
  cachedSets = sets;
  return sets;
}

function customId(name: string): string {
  return `csv:${name.toLowerCase()}`;
}

export function getCustomCultureSet(id: string): CustomSet | undefined {
  if (isCustomCultureSetId(id)) return listCustomCultureSets().find(set => set.id === id);
}

export function cultureSetSize(id: string): number | undefined {
  if (Object.hasOwn(CULTURE_SETS, id)) return CULTURE_SETS[id].max;
  return getCustomCultureSet(id)?.cultures.filter(({ weight }) => weight > 0).length;
}

async function loadDndNameBases(): Promise<Map<string, NameBase>> {
  try {
    const response = await fetch(`${import.meta.env.BASE_URL}cultures/dnd-fantasy-ru-names.json`);
    if (!response.ok) throw new Error(`Name bases request failed (${response.status})`);
    const data: unknown = await response.json();
    if (!Array.isArray(data)) throw new Error("Expected a list of name bases");
    const bases = data.map(base => NAME_BASE_SCHEMA.parse(base));
    return new Map(bases.map(base => [base.id, base]));
  } catch (error) {
    log.warn("Cannot load bundled D&D name bases", error);
    return new Map();
  }
}

export async function importCultureSet(csv: string, filename: string): Promise<string> {
  const fallbackName = filename.replace(/\.(?:csv|txt)$/i, "").replace(/_/g, " ");
  const set = parseCultureSetCsv(csv, fallbackName);
  const needsBundledBases = set.cultures.some(({ base }) => base.startsWith("dnd-ru-") && !NameBases.has(base));
  const bundled = needsBundledBases ? await loadDndNameBases() : new Map<string, NameBase>();
  const hasBase = (id: string) => NameBases.has(id) || bundled.has(id);
  if (set.cultures.some(({ base }) => !hasBase(base))) parseCultureSetCsv(csv, fallbackName, hasBase);

  const bases = new Map<string, NameBase>();
  for (const culture of set.cultures) {
    let id: string | undefined = culture.base;
    while (id && !bases.has(id) && !NameBases.isBuiltIn(id)) {
      const base: NameBase | undefined = NameBases.find(id) ?? bundled.get(id);
      if (!base) break;
      bases.set(id, base);
      id = base.extends;
    }
  }

  const id = customId(set.name);
  const next = [...listCustomCultureSets().filter(set => set.id !== id), { ...set, id, bases: [...bases.values()] }];
  const output = JSON.stringify(next.map(set => ({ csv: formatCultureSetCsv(set), bases: set.bases })));
  localStorage.setItem(STORAGE_KEY, output);
  return set.name;
}

export function restoreCultureSetBases(set: CustomSet): void {
  for (const base of set.bases) {
    if (!NameBases.has(base.id)) NameBases.add(structuredClone(base));
  }
}
