import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, open, test } from "./watch";

/** Every state named, in light and dark: nothing for axe to find, and nothing past the edge at 320 px. */
export function sound(id: string, states: string[], ready?: (page: Page, state: string) => Promise<unknown>) {
  for (const colorScheme of ["light", "dark"] as const)
    test(`${id}: axe finds nothing, ${colorScheme}`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.emulateMedia({ colorScheme });
      // the site opens in light whatever the computer says, so dark is asked for as a reader would
      await page.addInitScript((theme) => localStorage.setItem("theme", theme), colorScheme);
      for (const state of states) {
        await open(page, `/preview/${id}?state=${state}`);
        await ready?.(page, state);
        await page.waitForTimeout(500);
        const { violations } = await new AxeBuilder({ page }).include("main").disableRules(["region", "page-has-heading-one", "landmark-one-main"]).analyze();
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`), state).toEqual([]);
      }
    });
  test(`${id}: fits 320 px`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 760 });
    for (const state of states) {
      await open(page, `/preview/${id}?state=${state}`);
      await ready?.(page, state);
      await page.waitForTimeout(300);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), state).toBeLessThanOrEqual(320);
    }
  });
}
export { expect, open, test };
