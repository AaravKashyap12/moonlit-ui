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
  ["window?state=loose", "Close To Priya"],
  ["steps?state=job", "Back", "Next"],
  ["side-form?state=changed", /^Put (all|it) back$/],
  ["uptime?state=open", "Close the day"],
  ["org-chart?state=plain", /^\+3 more who report to Kit/],
];
/** These fade out where they stand, rather than being taken away. */
const fade: [state: string, button: string][] = [
  ["bar-chart?state=raised", "Clear"],
  ["flow?state=less", "Turn it all back on"],
  ["network?state=without", "Hang it all up again"],
  ["waterfall?state=goal", "Back to how it was"],
  ["treemap?state=fits", "Put everything back"],
  ["gantt?state=late", "Back to the plan"],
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

for (const [state, name] of fade)
  test(`${state}: after “${name}”`, async ({ page }) => {
    await open(page, `/preview/${state}`);
    const button = page.getByRole("button", { name, exact: true }).first();
    await button.focus();
    await page.keyboard.press("Enter");
    await expect(button).toBeHidden();
    await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).not.toBe("BODY");
  });

test("a mouse has its own place: no field takes the keyboard from it", async ({ page }) => {
  await open(page, "/preview/quantity?state=five");
  await page.getByRole("button", { name: /^Make it/ }).click();
  await expect(page.getByRole("button", { name: /^Make it 6/ })).toHaveCount(0);
  await expect(page.locator("[data-slot=moon-quantity] input").first()).not.toBeFocused();
});

test("what is opened by keyboard gives it back when it is shut", async ({ page }) => {
  await open(page, "/preview/find-in-page?state=page");
  const find = page.getByRole("button", { name: "Find", exact: true });
  await find.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("search").getByRole("textbox")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(find).toBeFocused();

  await open(page, "/preview/radial-menu?state=board");
  const tools = page.getByRole("button", { name: "Tools" });
  await tools.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menuitem").first()).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("menu")).toHaveCount(0);
  await expect(tools).toBeFocused();
});

test("a page that slides in takes the keyboard on with it", async ({ page }) => {
  await open(page, "/preview/bottom-bar?state=start");
  await page.getByRole("button", { name: /^Coast path/ }).focus();
  await page.keyboard.press("Enter");
  const back = page.getByRole("button", { name: /^Back to/ });
  await expect(back).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: /^Coast path/ })).toBeVisible();
  await expect.poll(() => page.evaluate(() => document.activeElement?.tagName)).toBe("BUTTON");
});

test("a button that is busy keeps the keyboard", async ({ page }) => {
  await open(page, "/preview/pull-to-refresh?state=some");
  const button = page.getByRole("button", { name: "Look for new ones" });
  await button.focus();
  await page.keyboard.press("Enter");
  await expect(button).toHaveAttribute("aria-disabled", "true");
  await expect(button).toBeFocused();
});
