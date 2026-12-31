import { restingOn } from "../registry/moonlit/rests-on";
import { middle, phone } from "./finger";
import { expect, open, sound, test } from "./look";

const word = (n: number) => `[data-word="${n}"]`;
/** "19" and "December." */
const DATE = [12, 13] as const;

test("it follows what rests on what", () => {
  expect(restingOn([{}, { rests: [0] }, { rests: [1] }, {}, { rests: [3] }], [0])).toEqual([1, 2]);
  expect(restingOn([{ rests: [1] }, { rests: [0] }], [0])).toEqual([1]);
});

test("a wrong date is struck out, and only the sums that rested on it are worked out again", async ({ page }) => {
  await open(page, "/preview/correction");
  const main = page.locator("main");
  await page.mouse.move(...(await middle(page, word(DATE[0]))));
  await page.mouse.down();
  await page.mouse.move(...(await middle(page, word(DATE[1]))), { steps: 5 });
  await expect(main.getByText("“19 December”", { exact: true })).toBeVisible();
  await page.mouse.up();
  await expect(main.getByLabel("Instead of “19 December”")).toBeFocused();
  await page.keyboard.type("9 December");
  await page.keyboard.press("Enter");
  await expect(main.getByText("2 sentences rested on that")).toBeVisible();
  await expect(main.locator(".moon-correct-sentence[data-rests]")).toHaveCount(2);
  await main.getByRole("button", { name: "Work it out again" }).click();
  await expect(main.getByText("That makes it 21 days late today.")).toBeVisible({ timeout: 4000 });
  await expect(main.getByText("£22.09")).toBeVisible();
  await expect(main.getByText("Put right, and it’ll remember")).toBeVisible();
  await expect(main.getByText("Their last payment was on 14 August.")).toBeVisible();
});

test("taken back after the sums were done again, they are flagged once more", async ({ page }) => {
  await open(page, "/preview/correction");
  const main = page.locator("main");
  await page.locator(word(DATE[0])).click();
  await expect(main.getByLabel("Instead of “19”")).toBeFocused();
  await page.keyboard.type("9");
  await page.keyboard.press("Enter");
  await main.getByRole("button", { name: "Work it out again" }).click();
  await expect(main.getByText("That makes it 21 days late today.")).toBeVisible({ timeout: 4000 });
  await main.getByRole("button", { name: /^9\. Put/ }).click();
  await expect(main.getByText("2 sentences rested on that")).toBeVisible();
  await main.getByRole("button", { name: "Work it out again" }).click();
  await expect(main.getByText("That makes it 11 days late today.")).toBeVisible({ timeout: 4000 });
});

test("put back by pressing it; by keyboard; and left alone with Escape", async ({ page }) => {
  await open(page, "/preview/correction?state=alone");
  const main = page.locator("main");
  await main.getByRole("group", { name: /The answer/ }).focus();
  // the keyboard being there strikes nothing
  await expect(main.locator("[data-struck]")).toHaveCount(0);
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await expect(main.getByLabel("Instead of “Marlow”")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(main.getByText("Draw through anything that’s wrong")).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(main.getByLabel(/Instead of/)).toBeFocused();
  await page.keyboard.type("Moreau");
  await page.keyboard.press("Enter");
  await main.getByRole("button", { name: /^Moreau. Put/ }).click();
  await expect(main.locator("ins")).toHaveCount(0);
  await expect(main.locator(word(1))).toHaveText("Marlow");
});

test("with a finger", async ({ browser, baseURL, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium can be given real touches");
  const { page, finger, wrong, close } = await phone(browser, baseURL, "/preview/correction");
  await finger.down(await middle(page, word(DATE[0])));
  await finger.to(await middle(page, word(DATE[1])));
  await finger.up();
  await expect(page.getByLabel("Instead of “19 December”")).toBeVisible();
  expect(wrong).toEqual([]);
  await close();
});

sound("correction", ["answer", "alone", "long", "rtl"], async (page, state) => {
  if (state !== "answer") return;
  await page.getByRole("group", { name: /The answer/ }).focus();
  await page.keyboard.press("Enter");
});
