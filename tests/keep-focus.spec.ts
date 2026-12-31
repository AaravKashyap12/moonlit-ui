import { expect, open, test } from "./watch";

/* A control that goes away, or is switched off, hands its place on: whoever goes by keyboard is never left nowhere. */

const goes: [state: string, button: string | RegExp, then?: string][] = [
  ["undo-bar?state=done", "Undo"],
  ["undo-bar?state=done", "Close"],
  ["live-pill?state=waiting", "Skip them"],
  ["live-pill?state=waiting", "Stop", "Carry on"],
  ["announcement-bar?state=before", "Put the words away"],
  ["announcement-bar?state=away", /^Show the notice/],
  ["announcement-bar?state=after", "Close"],
  ["upload?state=queue", "Cancel spine.svg"],
  ["size?state=odd", /^Did you mean/],
  ["transfer?state=start", "Add all"],
  ["mention?state=group", "Send"],
  ["quantity?state=five", /^Make it/],
  ["duration?state=hope", /^Make it/],
];

for (const [state, name, then] of goes)
  test(`${state}: after “${name instanceof RegExp ? name.source : name}”`, async ({ page }) => {
    await open(page, `/preview/${state}`);
    const button = page.getByRole("button", { name, exact: true }).first();
    await expect(button).toBeVisible();
    const it = (await button.elementHandle())!;
    await button.focus();
    await page.keyboard.press("Enter");
    await page.waitForFunction((e) => !e.isConnected || e.matches(":disabled") || !!e.closest("[inert]"), it);
    await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).not.toBe("BODY");
    if (then) await expect(page.getByRole("button", { name: then })).toBeFocused();
  });

test("a mouse has its own place: no field takes the keyboard from it", async ({ page }) => {
  await open(page, "/preview/quantity?state=five");
  await page.getByRole("button", { name: /^Make it/ }).click();
  await expect(page.getByRole("button", { name: /^Make it 6/ })).toHaveCount(0);
  await expect(page.locator("[data-slot=moon-quantity] input").first()).not.toBeFocused();
});
