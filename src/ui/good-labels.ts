import { GOODS_DATA } from "@/data/goods";
import type { Good } from "@/types/economy";
import { Catalog, t } from "@/utils/i18n";

const defaultsByName = new Map(GOODS_DATA.map(good => [good.name, good]));

const goodLabels: Record<string, () => string> = {
  Wood: () => t("Wood", { context: "tradegood" }),
  Stone: () => t("Stone", { context: "tradegood" }),
  Marble: () => t("Marble", { context: "tradegood" }),
  Iron: () => t("Iron", { context: "tradegood" }),
  Copper: () => t("Copper", { context: "tradegood" }),
  Tin: () => t("Tin", { context: "tradegood" }),
  Silver: () => t("Silver", { context: "tradegood" }),
  Gold: () => t("Gold", { context: "tradegood" }),
  Grain: () => t("Grain", { context: "tradegood" }),
  Cattle: () => t("Cattle", { context: "tradegood" }),
  Fish: () => t("Fish", { context: "tradegood" }),
  Game: () => t("Game", { context: "tradegood" }),
  Wine: () => t("Wine", { context: "tradegood" }),
  Olives: () => t("Olives", { context: "tradegood" }),
  Honey: () => t("Honey", { context: "tradegood" }),
  Salt: () => t("Salt", { context: "tradegood" }),
  Dates: () => t("Dates", { context: "tradegood" }),
  Horses: () => t("Horses", { context: "tradegood" }),
  Ivory: () => t("Ivory", { context: "tradegood" }),
  Camels: () => t("Camels", { context: "tradegood" }),
  Hemp: () => t("Hemp", { context: "tradegood" }),
  Pearls: () => t("Pearls", { context: "tradegood" }),
  Gemstones: () => t("Gemstones", { context: "tradegood" }),
  Dyes: () => t("Dyes", { context: "tradegood" }),
  Incense: () => t("Incense", { context: "tradegood" }),
  Silk: () => t("Silk", { context: "tradegood" }),
  Spices: () => t("Spices", { context: "tradegood" }),
  Amber: () => t("Amber", { context: "tradegood" }),
  Furs: () => t("Furs", { context: "tradegood" }),
  Wool: () => t("Wool", { context: "tradegood" }),
  Slaves: () => t("Slaves", { context: "tradegood" }),
  Tar: () => t("Tar", { context: "tradegood" }),
  Saltpeter: () => t("Saltpeter", { context: "tradegood" }),
  Coal: () => t("Coal", { context: "tradegood" }),
  Oil: () => t("Oil", { context: "tradegood" }),
  Mahogany: () => t("Mahogany", { context: "tradegood" }),
  Blubber: () => t("Blubber", { context: "tradegood" }),
  Sugar: () => t("Sugar", { context: "tradegood" }),
  Tea: () => t("Tea", { context: "tradegood" }),
  Tobacco: () => t("Tobacco", { context: "tradegood" }),
  Clay: () => t("Clay", { context: "tradegood" }),
  "White sand": () => t("White sand", { context: "tradegood" }),
  Leather: () => t("Leather", { context: "tradegood" }),
  Cloth: () => t("Cloth", { context: "tradegood" }),
  Garments: () => t("Garments", { context: "tradegood" }),
  Ceramics: () => t("Ceramics", { context: "tradegood" }),
  Glass: () => t("Glass", { context: "tradegood" }),
  Ropes: () => t("Ropes", { context: "tradegood" }),
  Paper: () => t("Paper", { context: "tradegood" }),
  Ink: () => t("Ink", { context: "tradegood" }),
  Books: () => t("Books", { context: "tradegood" }),
  Sails: () => t("Sails", { context: "tradegood" }),
  Boats: () => t("Boats", { context: "tradegood" }),
  Boots: () => t("Boots", { context: "tradegood" }),
  Tack: () => t("Tack", { context: "tradegood" }),
  Barrels: () => t("Barrels", { context: "tradegood" }),
  Bronze: () => t("Bronze", { context: "tradegood" }),
  Tools: () => t("Tools", { context: "tradegood" }),
  Arms: () => t("Arms", { context: "tradegood" }),
  Gunpowder: () => t("Gunpowder", { context: "tradegood" }),
  Artillery: () => t("Artillery", { context: "tradegood" }),
  Coins: () => t("Coins", { context: "tradegood" }),
  Jewelry: () => t("Jewelry", { context: "tradegood" }),
  "Preserved food": () => t("Preserved food", { context: "tradegood" }),
  Vinegar: () => t("Vinegar", { context: "tradegood" }),
  Cheese: () => t("Cheese", { context: "tradegood" }),
  Beer: () => t("Beer", { context: "tradegood" }),
  Liquor: () => t("Liquor", { context: "tradegood" }),
  Candles: () => t("Candles", { context: "tradegood" }),
  Soap: () => t("Soap", { context: "tradegood" }),
  Perfume: () => t("Perfume", { context: "tradegood" })
};

const unitLabels: Record<string, (count: number) => string> = {
  pile: count => t("pile", { context: "tradeunit", count }),
  pallet: count => t("pallet", { context: "tradeunit", count }),
  wagon: count => t("wagon", { context: "tradeunit", count }),
  bullion: count => t("bullion", { context: "tradeunit", count }),
  wain: count => t("wain", { context: "tradeunit", count }),
  head: count => t("head", { context: "tradeunit", count }),
  barrel: count => t("barrel", { context: "tradeunit", count }),
  bag: count => t("bag", { context: "tradeunit", count }),
  tusk: count => t("tusk", { context: "tradeunit", count }),
  pearl: count => t("pearl", { context: "tradeunit", count }),
  gem: count => t("gem", { context: "tradeunit", count }),
  chest: count => t("chest", { context: "tradeunit", count }),
  bolt: count => t("bolt", { context: "tradeunit", count }),
  stone: count => t("stone", { context: "tradeunit", count }),
  pelt: count => t("pelt", { context: "tradeunit", count }),
  bale: count => t("bale", { context: "tradeunit", count }),
  slave: count => t("slave", { context: "tradeunit", count }),
  roll: count => t("roll", { context: "tradeunit", count }),
  set: count => t("set", { context: "tradeunit", count }),
  coil: count => t("coil", { context: "tradeunit", count }),
  ream: count => t("ream", { context: "tradeunit", count }),
  bottle: count => t("bottle", { context: "tradeunit", count }),
  volume: count => t("volume", { context: "tradeunit", count }),
  boat: count => t("boat", { context: "tradeunit", count }),
  pair: count => t("pair", { context: "tradeunit", count }),
  cannon: count => t("cannon", { context: "tradeunit", count }),
  piece: count => t("piece", { context: "tradeunit", count }),
  vessel: count => t("vessel", { context: "tradeunit", count }),
  block: count => t("block", { context: "tradeunit", count })
};

export function goodLabel(good?: Pick<Good, "i" | "name" | "icon">): string {
  if (!good) return "";
  const shipped = defaultsByName.get(good.name);
  const usesDefaultName = shipped && (shipped === GOODS_DATA[good.i - 1] || shipped.icon === good.icon);
  return usesDefaultName && Object.hasOwn(goodLabels, good.name) ? goodLabels[good.name]() : good.name;
}

export function goodUnitLabel(unit: string, count = 1): string {
  if (Object.hasOwn(unitLabels, unit)) return unitLabels[unit](count);
  if (!unit || count === 1 || Catalog.language !== "en") return unit;
  return `${unit}${/(s|x|z|ch|sh)$/.test(unit) ? "es" : "s"}`;
}
