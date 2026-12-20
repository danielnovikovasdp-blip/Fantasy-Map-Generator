import { afterEach, expect, it } from "vitest";
import { GOODS_DATA } from "@/data/goods";
import { routeGroupLabel } from "@/data/id-labels";
import { Catalog } from "@/utils/i18n";
import { goodLabel, goodUnitLabel } from "./good-labels";

afterEach(() => Catalog.load("en"));

it("localizes every shipped good and unit in Russian", async () => {
  await Catalog.load("ru");
  for (const [index, good] of GOODS_DATA.entries()) {
    expect(goodLabel({ i: index + 1, name: good.name, icon: good.icon })).toMatch(/[А-Яа-яЁё]/);
    for (const count of [1, 2, 5, 1.5]) expect(goodUnitLabel(good.unit, count)).toMatch(/[А-Яа-яЁё]/);
  }
  expect([1, 2, 5, 1.5].map(count => goodUnitLabel("barrel", count))).toEqual(["бочка", "бочки", "бочек", "бочки"]);
});

it("uses the stored name of an edited or unrelated custom good", async () => {
  await Catalog.load("ru");
  const renumbered = { i: 999, icon: "goods-wood", name: "Wood" };
  expect(goodLabel(renumbered)).toBe("Древесина");
  expect(goodLabel({ ...renumbered, name: "Смоляные брёвна" })).toBe("Смоляные брёвна");
  expect(goodLabel({ ...renumbered, icon: "my-sawmill" })).toBe("Wood");
  expect(renumbered.name).toBe("Wood");
  expect(goodUnitLabel("поленьев", 5)).toBe("поленьев");
});

it("keeps English fallbacks and maps only the standard route groups", async () => {
  await Catalog.load("en");
  expect(goodLabel({ i: 1, icon: "goods-wood", name: "Wood" })).toBe("Wood");
  expect(goodUnitLabel("chest", 2)).toBe("chests");
  await Catalog.load("ru");
  expect(routeGroupLabel("roads")).toBe("Дороги");
  expect(routeGroupLabel("trails")).toBe("Тропы");
  expect(routeGroupLabel("searoutes")).toBe("Морские пути");
  expect(routeGroupLabel("Ледовые дороги")).toBe("Ледовые дороги");
});
