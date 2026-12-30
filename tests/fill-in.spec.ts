import { middle, phone } from "./finger";
import { expect, open, sound, test } from "./look";

const word = (n: number) => `[data-word="${n}"]`;
/** "9", "December" and "2026" on the line that says when it's due. */
const DUE = [19, 21] as const;

test("a wrong answer is put right by drawing across the right words", async ({ page }) => {
  await open(page, "/preview/fill-in");
  const main = page.locator("main");
  await expect(main.getByText("2 to look at")).toBeVisible();
  await main.getByLabel("Due", { exact: true }).focus();
  await expect(main.locator("[data-word][data-lit]")).toHaveText(["25", "November", "2026"]);
  await page.mouse.move(...(await middle(page, word(DUE[0]))));
  await page.mouse.down();
  await page.mouse.move(...(await middle(page, word(DUE[1]))), { steps: 6 });
  // it's there before they let go
  await expect(main.getByLabel("Due", { exact: true })).toHaveValue("9 December 2026");
  await page.mouse.up();
  await expect(main.getByLabel("Due", { exact: true })).toHaveValue("9 December 2026");
  await expect(main.getByLabel("Due", { exact: true })).toBeFocused();
  await expect(main.getByRole("button", { name: "Use these" })).toBeDisabled();
  await main.getByLabel("Order number").fill("None");
  await main.getByRole("button", { name: "Use these" }).click();
  await expect(main.getByText("Used: INV-2039, Halden Press, 9 December 2026, £4,800.00, None")).toBeVisible();
});

test("by keyboard; and saying it's right is enough", async ({ page }) => {
  await open(page, "/preview/fill-in?state=field");
  const main = page.locator("main");
  await main.getByRole("group", { name: /The document/ }).focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Shift+ArrowRight");
  await expect(main.locator("[data-word][data-lit]")).toHaveCount(2);
  await page.keyboard.press("Enter");
  await expect(main.getByLabel("Due", { exact: true })).toHaveValue("To: Halden");
  await open(page, "/preview/fill-in");
  await main.getByRole("button", { name: "It’s right: Due" }).click();
  await expect(main.getByText("One to look at")).toBeVisible();
});

test("on a phone: along a line it points, up and down it scrolls", async ({ browser, baseURL, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium can be given real touches");
  const { page, finger, wrong, close } = await phone(browser, baseURL, "/preview/fill-in?state=field");
  const paper = page.locator(".moon-fill-paper");
  await paper.evaluate((el) => (el.scrollTop = 0));
  const from = await middle(page, word(DUE[0]));
  await finger.down(from);
  await finger.to([from[0] + 4, from[1] - 90]);
  await finger.up();
  await expect.poll(() => paper.evaluate((el) => el.scrollTop)).toBeGreaterThan(20);
  await expect(page.getByLabel("Due", { exact: true })).toHaveValue("25 November 2026");
  await page.waitForTimeout(500);
  await finger.down(await middle(page, word(DUE[0])));
  await finger.to(await middle(page, word(DUE[1])));
  await finger.up();
  await expect(page.getByLabel("Due", { exact: true })).toHaveValue("9 December 2026");
  expect(wrong).toEqual([]);
  await close();
});

sound("fill-in", ["invoice", "field", "looked", "long", "rtl"]);
