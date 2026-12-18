import { readFile } from "node:fs/promises";
import path from "node:path";
import { expect, type Page, test } from "@playwright/test";
import { countMaps, waitForMap, waitForNextMap } from "./wait-for-map";

const asset = (file: string) => path.join(__dirname, "../../public/cultures", file);

async function openTab(page: Page, id: "options" | "tools") {
  if (!(await page.locator("#options").isVisible())) await page.locator("#optionsTrigger").click();
  await page.locator(`#${id}Tab`).click();
}

async function pickCsv(page: Page, file: string | { name: string; mimeType: string; buffer: Buffer }) {
  const chooser = page.waitForEvent("filechooser");
  await page.locator("#importCultureCsv").click();
  await (await chooser).setFiles(file);
}

async function regenerateCultures(page: Page) {
  await openTab(page, "tools");
  await page.locator("#regenerateCultures").click();
  await page.getByRole("button", { name: "Proceed", exact: true }).click();
}

test("imports CSV presets without touching the map, then applies and exports them", async ({ page }) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  await page.goto("/?seed=culture-csv&width=1280&height=720");
  await waitForMap(page);

  await openTab(page, "options");
  const sets = page.locator("#culturesSet");
  const mapCultureNames = () => page.evaluate(() => pack.cultures.map(({ name }) => name));
  const initialNames = await mapCultureNames();
  const initialMaps = await countMaps(page);
  const example = page.waitForEvent("download");
  await page.getByRole("link", { name: "Example CSV" }).click();
  expect(await readFile((await (await example).path())!, "utf-8")).toContain("Северные, береговые");

  await pickCsv(page, {
    name: "Одна культура.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("name\nСеребролесье")
  });
  await expect(sets.locator("option", { hasText: "Одна культура" })).toHaveCount(1);
  expect(await mapCultureNames()).toEqual(initialNames);
  expect(await countMaps(page)).toBe(initialMaps);

  await openTab(page, "tools");
  await page.locator("#editNamesBaseButton").click();
  const namesChooser = page.waitForEvent("filechooser");
  await page.locator("#namesbasesUpload").click();
  await (await namesChooser).setFiles(asset("dnd-fantasy-ru-names.json"));
  await page.getByRole("button", { name: "Add", exact: true }).click();
  await expect(page.locator("#namesbasesBody")).toContainText("Межевые земли");
  await page.locator(".dialog-window:has(#namesbasesOverview) .dialog-titlebar-close").click();

  await openTab(page, "options");
  await pickCsv(page, asset("dnd-fantasy-ru.csv"));
  await expect(sets.locator("option", { hasText: "D&D Fantasy" })).toHaveCount(1);
  expect(await mapCultureNames()).toEqual(initialNames);

  await pickCsv(page, {
    name: "Ошибка.csv",
    mimeType: "text/csv",
    buffer: Buffer.from("name;development\nПервый;33\nВторой;999")
  });
  await expect(page.locator("#toasts")).toContainText("Line 3, field development");
  await expect(sets.locator("option", { hasText: "Ошибка" })).toHaveCount(0);
  expect(await mapCultureNames()).toEqual(initialNames);

  await page.reload();
  await waitForMap(page);
  await openTab(page, "options");
  await expect(sets.locator("option", { hasText: "Одна культура" })).toHaveCount(1);
  await expect(sets.locator("option", { hasText: "D&D Fantasy" })).toHaveCount(1);

  await sets.selectOption({ label: "Одна культура" });
  await regenerateCultures(page);
  await expect.poll(mapCultureNames).toEqual(["Wildlands", "Серебролесье"]);

  await openTab(page, "options");
  await sets.selectOption({ label: "D&D Fantasy" });
  await expect(page.locator("#culturesOutput")).toHaveAttribute("max", "84");
  await page.locator("#culturesOutput").fill("32");
  await page.locator("#culturesOutput").press("Tab");
  const before = await countMaps(page);
  await page.locator("#newMapButton").click();
  await waitForNextMap(page, before);
  const generated = await page.evaluate(() => ({
    set: options.map.cultures.set,
    bases: pack.cultures.slice(1).map(({ base }) => base),
    burgs: pack.burgs.map(({ name }) => name),
    states: pack.states.filter(({ i, name }) => i && /[А-Яа-яЁё]/.test(name)).map(({ name, fullName }) => ({ name, fullName }))
  }));
  expect(generated.set).toBe("csv:d&d fantasy");
  expect(generated.bases.length).toBeGreaterThan(1);
  expect(generated.bases.every(base => base.startsWith("dnd-ru-"))).toBe(true);
  expect(generated.burgs.some(name => name && /[А-Яа-яЁё]/.test(name))).toBe(true);
  expect(generated.states.length).toBeGreaterThan(0);
  expect(generated.states.every(({ name, fullName }) => fullName && !/[a-z]/i.test(name + fullName))).toBe(true);

  await openTab(page, "options");
  const download = page.waitForEvent("download");
  await page.locator("#exportCultureCsv").click();
  const exported = await readFile((await (await download).path())!);
  expect(exported.toString("utf-8")).toContain("dnd-ru-astral");
  await page.evaluate(() => options.map.nameBases.reverse());
  await pickCsv(page, { name: "renamed.csv", mimeType: "text/csv", buffer: exported });
  await expect(page.locator("#toasts")).toContainText("Culture set imported — D&D Fantasy");
  await expect(sets.locator("option", { hasText: "D&D Fantasy" })).toHaveCount(1);

  await sets.selectOption("highFantasy");
  await regenerateCultures(page);
  await expect.poll(() => page.evaluate(() => options.map.cultures.set)).toBe("highFantasy");
  expect((await mapCultureNames()).slice(1)).toContain("Quenian");
  expect(errors).toEqual([]);
});

test("imports the classic TXT with Cyrillic name bases on a clean profile", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/?seed=culture-classic&width=1280&height=720");
  await waitForMap(page);
  await openTab(page, "options");

  const currentMap = await page.evaluate(() => options.map.cultures.set);
  await pickCsv(page, {
    name: "dnd-classic-ru.txt",
    mimeType: "text/plain",
    buffer: await readFile(asset("dnd-classic-ru.csv"))
  });
  const sets = page.locator("#culturesSet");
  await expect(sets.locator("option", { hasText: "D&D Classic" })).toHaveCount(1);
  expect(await page.evaluate(() => options.map.cultures.set)).toBe(currentMap);
  expect(await page.evaluate(() => options.map.nameBases)).toEqual([]);

  await sets.selectOption({ label: "D&D Classic" });
  await expect(page.locator("#culturesOutput")).toHaveAttribute("max", "12");
  await regenerateCultures(page);
  await expect.poll(() => page.evaluate(() => options.map.cultures.set)).toBe("csv:d&d classic");
  const cultures = await page.evaluate(() =>
    pack.cultures.slice(1).map(({ name, base, development }) => ({ name, base, development }))
  );
  expect(cultures).toContainEqual({ name: "Люди", base: "dnd-ru-common", development: 36 });
  expect(cultures.every(({ base }) => base.startsWith("dnd-ru-"))).toBe(true);
  expect(await page.evaluate(() => options.map.nameBases.find(({ id }) => id === "dnd-ru-common")?.places.names))
    .toContain("Зореводье");
});
