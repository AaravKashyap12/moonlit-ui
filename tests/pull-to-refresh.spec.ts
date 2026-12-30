import { expect, open, test } from "./watch";
import type { Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });
const list = (page: Page) => page.getByRole("region", { name: "The coast road" });
const pull = async (page: Page, by: number) => {
  const b = (await list(page).boundingBox())!;
  await page.mouse.move(b.x + 100, b.y + 30);
  await page.mouse.down();
  await page.mouse.move(b.x + 100, b.y + 30 + by, { steps: 8 });
};

test("it counts while you pull, fetches, and marks where you had read to", async ({ page }) => {
  await open(page, "/preview/pull-to-refresh?state=some");
  await pull(page, 200);
  await expect(page.locator(".moon-pull-says")).toHaveText("Let go for 3 new words");
  await expect(page.locator(".moon-pull-rows > span")).toHaveCount(3);
  await page.mouse.up();
  await expect(page.getByText("The moon is still up, over the pier.")).toBeVisible();
  const line = page.getByText("You had read to here");
  await expect(line).toBeVisible();
  await expect(page.getByText("3 new words").first()).toBeAttached();
  const [a, l, b] = await Promise.all([page.getByText("Dark blue is on. It wants an hour.").boundingBox(), line.boundingBox(), page.getByText("The slip is wet. Go round by the steps.").boundingBox()]);
  expect(l!.y).toBeGreaterThan(a!.y);
  expect(l!.y).toBeLessThan(b!.y);
});

test("with nothing new it says so, and fetches nothing", async ({ page }) => {
  await open(page, "/preview/pull-to-refresh?state=none");
  await pull(page, 260);
  await expect(page.locator(".moon-pull-says")).toHaveText(/^Nothing new since \d\d:\d\d$/);
  await page.mouse.up();
  await expect(list(page)).toHaveAttribute("data-phase", "rest");
  await expect(page.getByRole("listitem")).toHaveCount(6);
});

test("without pulling, there is a button", async ({ page }) => {
  await open(page, "/preview/pull-to-refresh?state=some");
  await page.getByRole("button", { name: "Look for new ones" }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("listitem")).toHaveCount(9);
});

test("what came while they were away has its line from the start", async ({ page }) => {
  await open(page, "/preview/pull-to-refresh");
  const line = (await page.locator(".moon-pull-line").boundingBox())!;
  const old = (await page.getByRole("listitem").nth(3).boundingBox())!;
  expect(Math.abs(line.y - old.y)).toBeLessThan(3);
});
