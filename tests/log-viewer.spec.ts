import { expect, open, test } from "./watch";

test("folding writes each sentence once, with what differed and how often", async ({ page }) => {
  await open(page, "/preview/log-viewer?state=live");
  await page.getByRole("button", { name: "Fold repeats" }).click();
  const kinds = page.locator(".moon-log-kind");
  await expect(kinds).toHaveCount(8);
  const failed = kinds.filter({ hasText: "could not reach the bank" });
  await expect(failed).toContainText(/Payment\s*14 different\s*failed: could not reach the bank after\s*3 to 5\s*tries/);
  await expect(failed).toContainText("×15");
  await failed.getByRole("button").click();
  await expect(failed.locator(".moon-log-each")).toContainText("and 9 before");
  await expect(failed.locator(".moon-log-earlier")).toBeInViewport();
  await page.getByRole("button", { name: "Unfold" }).click();
  await expect(page.locator(".moon-log-list > .moon-log-line").first()).toBeAttached();
});

test("it can be searched, and a level hidden", async ({ page }) => {
  await open(page, "/preview/log-viewer?state=folded");
  await page.getByRole("searchbox", { name: "Find in the log" }).fill("queue");
  await expect(page.locator(".moon-log-kind")).toHaveCount(1);
  await expect(page.locator("mark")).toHaveText("Queue");
  await page.getByRole("searchbox").fill("");
  await page.getByRole("button", { name: /warnings/ }).click();
  await expect(page.locator(".moon-log-kind")).toHaveCount(5);
  await page.getByRole("searchbox").fill("zebra");
  await expect(page.getByText("Nothing matches")).toBeVisible();
});

test("it follows the end, waits when you scroll up, and says what you missed", async ({ page }) => {
  await open(page, "/preview/log-viewer?state=live");
  const list = page.getByRole("log");
  const left = () => list.evaluate((el) => el.scrollHeight - el.scrollTop - el.clientHeight);
  expect(await left()).toBeLessThan(3);
  await list.evaluate((el) => (el.scrollTop = 400));
  const more = page.getByRole("button", { name: /new$/ });
  await expect(more).toBeVisible({ timeout: 6000 });
  expect(Math.abs((await list.evaluate((el) => el.scrollTop)) - 400)).toBeLessThan(3); // it stays where you were reading
  await more.click();
  await expect.poll(left).toBeLessThan(3);
  await expect(more).toHaveCount(0);
});
