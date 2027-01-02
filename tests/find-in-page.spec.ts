import { expect, open, test } from "./watch";

test.use({ actionTimeout: 5000 });

test("the page folds round the word, and opens where you press", async ({ page }) => {
  await open(page, "/preview/find-in-page?state=page");
  await page.keyboard.press("ControlOrMeta+f");
  const field = page.getByRole("textbox", { name: "Find in this page" });
  await expect(field).toBeFocused();
  await field.fill("Water");
  await expect(page.getByRole("search")).toContainText("1 of 7");
  await expect(page.getByText("Logs are in the lean-to.", { exact: false })).toBeHidden();
  // its heading is there with it, and the others are not
  await expect(page.getByRole("heading", { name: "When you leave" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Quiet hours" })).toBeHidden();
  const line = page.getByText("Never put it out with water.", { exact: false });
  await expect.poll(async () => Math.round((await line.boundingBox())!.height)).toBeLessThan(26);
  // the rest of the page is still folding when this line has: wait until it lies still
  let before = 0;
  await expect.poll(async () => Math.abs(before - (before = (await line.boundingBox())!.y)), { intervals: [120] }).toBe(0);
  await line.click({ position: { x: 30, y: 10 } });
  await expect(page.getByText("Logs are in the lean-to.", { exact: false })).toBeVisible();
  await page.waitForTimeout(700);
  expect(Math.abs((await line.boundingBox())!.y - before)).toBeLessThan(3);
});

test("nothing found leaves the page alone, and closing puts it all back", async ({ page }) => {
  await open(page, "/preview/find-in-page?state=none");
  await expect(page.getByRole("search")).toContainText("Nowhere here");
  await expect(page.getByRole("heading", { name: "Getting in" })).toBeVisible();
  const field = page.getByRole("textbox", { name: "Find in this page" });
  await field.fill("key");
  await expect(page.getByRole("heading", { name: "Fire" })).toBeHidden();
  await field.press("Escape");
  await expect(page.getByRole("heading", { name: "Fire" })).toBeVisible();
  // on a slow machine it is still unfolding after a second
  await expect.poll(() => page.locator(".moon-find-page [style]").evaluateAll((l) => l.map((e) => e.getAttribute("style")).filter(Boolean))).toEqual([]);
});
