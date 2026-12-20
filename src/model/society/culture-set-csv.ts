import { DEFAULT_DEVELOPMENT } from "@/data/development";
import { shields } from "@/data/emblems/shields";
import { SEA_LEVEL } from "@/utils/height-utils";
import { t } from "@/utils/i18n";

const fields = [
  "name",
  "set",
  "base",
  "development",
  "weight",
  "shield",
  "ancestry",
  "biomes",
  "height",
  "temperature",
  "water",
  "source",
  "settlement"
] as const;
type Field = (typeof fields)[number];

const waterModes = ["any", "coast", "lake", "river", "inland"] as const;
const shieldIds = Object.keys(shields.types).flatMap(type => Object.keys(shields[type]));
const nameCharacters = /^[\p{L}\p{M}\p{N} .,'’"«»“”()\p{Pd};]+$/u;
const baseId = /^[\p{L}\p{N}-]+$/u;
const forbiddenControl = /[^\P{Cc}\n\t]/u;

export interface CultureSetRow {
  name: string;
  base: string;
  development: number;
  weight: number;
  shield: string;
  ancestry: string;
  biomes: number[];
  height?: number;
  temperature?: number;
  water?: (typeof waterModes)[number];
  source: string;
  settlement: string;
}

export interface CsvCultureSet {
  name: string;
  cultures: CultureSetRow[];
}

class CsvError extends Error {
  constructor(line: number, field: string, reason: string) {
    super(t("Line {{line}}, field {{- field}} — {{- reason}}", { line, field, reason }));
  }
}

function readRecords(data: string): { line: number; values: string[] }[] {
  let text = data.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  if (!text.endsWith("\n")) text += "\n";
  const firstLine = (text.split("\n").find(line => line.trim()) ?? "").replace(/"(?:[^"]|"")*"/g, "");
  const delimiter = firstLine.includes(";") && !firstLine.includes(",") ? ";" : ",";
  const quoted = /"((?:[^"]|"")*)"/y;
  const plain = delimiter === "," ? /[^",\n]*/y : /[^";\n]*/y;
  const records: { line: number; values: string[] }[] = [];
  let line = 1;
  let recordLine = 1;
  let values: string[] = [];

  for (let offset = 0; offset < text.length; ) {
    const field = records[0]?.values[values.length]?.trim() || String(values.length + 1);
    const isQuoted = text[offset] === '"';
    const pattern = isQuoted ? quoted : plain;
    pattern.lastIndex = offset;
    const match = pattern.exec(text);
    if (!match) throw new CsvError(line, field, t("Unclosed quoted field"));
    offset = pattern.lastIndex;
    const boundary = text[offset++];
    if (boundary !== delimiter && boundary !== "\n")
      throw new CsvError(line, field, t("Unexpected character in CSV field"));
    const value = isQuoted ? match[1].replace(/""/g, '"') : match[0];
    line += value.split("\n").length - 1;
    values.push(value);

    if (boundary === "\n") {
      if (values.length > 1 || values[0].trim() || isQuoted) records.push({ line: recordLine, values });
      values = [];
      recordLine = ++line;
    }
  }

  return records;
}

function readHeader(values: string[], line: number): Field[] {
  const found = new Set<string>();
  for (const [index, raw] of values.entries()) {
    const key = raw.trim();
    if (!(fields as readonly string[]).includes(key)) {
      throw new CsvError(line, key || String(index + 1), t("Unknown CSV column"));
    }
    if (found.has(key)) throw new CsvError(line, key, t("Duplicate CSV column"));
    found.add(key);
  }
  if (!found.has("name")) throw new CsvError(line, "name", t("Missing required CSV column"));
  return [...found] as Field[];
}

function readName(value: string, fail: () => never, setName = false): string {
  const name = value.normalize("NFC");
  if (
    name.length > 100 ||
    !nameCharacters.test(setName ? name.replaceAll("&", " ") : name) ||
    !/[\p{L}\p{N}]/u.test(name) ||
    name.startsWith("-")
  )
    fail();
  return name;
}

export function parseCultureSetCsv(
  data: string,
  fallbackName: string,
  hasBase?: (id: string) => boolean
): CsvCultureSet {
  const [header, ...records] = readRecords(data);
  const keys = readHeader(header?.values ?? [], header?.line ?? 1);
  if (!records.length) throw new CsvError((header?.line ?? 1) + 1, "name", t("At least one culture is required"));
  const names = new Set<string>();
  let setName = "";

  const cultures = records.map(({ line, values }) => {
    const fail = (field: Field, reason: string): never => {
      throw new CsvError(line, field, reason);
    };
    if (values.length !== keys.length) {
      const field = keys[values.length] ?? String(keys.length + 1);
      throw new CsvError(line, field, t("CSV row has the wrong number of fields"));
    }
    const row = new Map(keys.map((key, index) => [key, values[index].trim()]));
    const get = (key: Field) => row.get(key) ?? "";
    const number = (key: Field, min: number, max: number, integer = false): number | undefined => {
      const value = get(key);
      if (!value) return undefined;
      const parsed = Number(value);
      if (
        !/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)(?:e[+-]?\d+)?$/.test(value) ||
        parsed < min ||
        parsed > max ||
        (integer && !Number.isInteger(parsed))
      ) {
        fail(
          key,
          t("Expected {{kind}} from {{min}} to {{max}}", { kind: integer ? t("an integer") : t("a number"), min, max })
        );
      }
      return parsed;
    };
    const metadata = (key: "source" | "settlement") => {
      const value = get(key);
      if (forbiddenControl.test(value) || /^[=+@-]/.test(value)) fail(key, t("Expected plain text"));
      return value;
    };

    const name = readName(get("name"), () => fail("name", t("Enter a culture name with letters or digits")));
    const nameKey = name.toLowerCase();
    if (names.has(nameKey)) fail("name", t("Duplicate culture name"));
    names.add(nameKey);
    const set = get("set");
    if (set) {
      const label = readName(set, () => fail("set", t("Enter a set name with letters or digits")), true);
      if (setName && label !== setName) fail("set", t("All rows must belong to the same set"));
      setName = label;
    }

    const base = get("base") || "english";
    if (!baseId.test(base) || (hasBase && !hasBase(base))) fail("base", t("Unknown name base ID"));
    const shield = get("shield") || "round";
    if (!shieldIds.includes(shield)) fail("shield", t("Unknown shield ID"));
    const ancestry =
      get("ancestry") &&
      readName(get("ancestry"), () => fail("ancestry", t("Enter an ancestry with letters or digits")));
    const waterValue = get("water");
    const water = waterModes.find(mode => mode === waterValue);
    if (waterValue && !water) fail("water", t("Unknown water preference"));
    const biomes = get("biomes")
      ? get("biomes")
          .split("|")
          .map(value => {
            if (!/^(?:[1-9]|1[0-2])$/.test(value.trim()))
              fail("biomes", t("Expected land biome IDs from 1 to 12, separated by {{separator}}", { separator: "|" }));
            return Number(value);
          })
      : [];
    if (new Set(biomes).size !== biomes.length) fail("biomes", t("Duplicate biome ID"));

    const weight = number("weight", 0, 1) ?? 1;
    return {
      name,
      base,
      development: number("development", 0, 100, true) ?? DEFAULT_DEVELOPMENT,
      weight,
      shield,
      ancestry,
      biomes,
      height: number("height", SEA_LEVEL, 100),
      temperature: number("temperature", -128, 127),
      water,
      source: metadata("source"),
      settlement: metadata("settlement")
    };
  });

  if (!cultures.some(({ weight }) => weight > 0)) {
    throw new CsvError(records[0].line, "weight", t("At least one culture must have a positive weight"));
  }

  if (!setName) {
    setName = readName(
      fallbackName,
      () => {
        throw new CsvError(1, "set", t("Enter a set name or use a plain file name"));
      },
      true
    );
  }
  return { name: setName, cultures };
}

export function formatCultureSetCsv(set: CsvCultureSet): string {
  const rows = set.cultures.map(culture => {
    const values = { ...culture, set: set.name, biomes: culture.biomes.join("|") };
    return fields
      .map(field => {
        const value = String(values[field] ?? "");
        return /[",\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value;
      })
      .join(",");
  });
  return `\uFEFF${[fields.join(","), ...rows, ""].join("\r\n")}`;
}
