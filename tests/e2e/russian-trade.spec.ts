import { expect, test } from "@playwright/test";
import { waitForMap } from "./wait-for-map";

test.use({ locale: "ru-RU" });

test("shows Russian goods and route groups without changing the map's data", async ({ page }) => {
  test.setTimeout(120_000);
  await page.goto("/?seed=trade-ru&width=1280&height=720");
  await waitForMap(page);
  if (!(await page.locator("#options").isVisible())) await page.locator("#optionsTrigger").click();
  await page.locator("#toolsTab").click();
  await page.locator("#editGoods").click();

  await page.locator("#goodsSearch").fill("железо");
  const good = page.locator("#goodsBody .states.goods");
  await expect(good).toHaveCount(1);
  await expect(good.locator(".goodName")).toHaveText("Железо");
  await expect(good.locator(".goodUnit")).toHaveText("повозка");
  await good.locator(".goodEdit").click();
  await expect(page.locator("#newGoodName")).toHaveValue("Железо");
  await expect(page.locator("#newGoodUnit")).toHaveValue("повозка");
  await page.locator(".dialog-window:has(#goodEditor) .dialog-titlebar-close").click();
  await page.locator(".dialog-window:has(#goodsEditor) .dialog-titlebar-close").click();
  const iron = await page.evaluate(() => options.map.goods.find(({ i }) => i === 4));
  expect(iron).toMatchObject({ name: "Iron", unit: "wagon" });

  await page.locator("#overviewMarketsButton").click();
  await page.locator("#marketsOverviewCompare").click();
  await expect(page.locator('#marketsGoodCompareSelect option[value="4"]')).toHaveText("Железо");
  await page.locator(".dialog-window:has(#marketsGoodCompare) .dialog-titlebar-close").click();
  await page.locator(".dialog-window:has(#marketsOverview) .dialog-titlebar-close").click();

  await page.locator("#overviewRoutesButton").click();
  await page.locator("#routesSearch").fill("дороги");
  const road = page.locator('#routesBody .states[data-group="roads"]');
  await expect(road.first().locator('[data-col="group"]')).toHaveText("Дороги");
  await page.locator("#routesCreateNew").click();
  const groups = page.locator("#routeCreatorGroupSelect");
  await expect(groups.locator('option[value="roads"]')).toHaveText("Дороги");
  await expect(groups.locator('option[value="trails"]')).toHaveText("Тропы");
  await expect(groups.locator('option[value="searoutes"]')).toHaveText("Морские пути");
});
