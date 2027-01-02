import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { alive, expect, open, test } from "./watch";

/** Opens a state, whether or not there's anything in it to press. */
async function see(page: Page, url: string) {
  await page.goto(url);
  await expect(page.locator("main > div > *").first()).toBeVisible();
  await alive(page, "main > div > *");
}

/**
 * Every state named, in light and dark: nothing for axe to find. That each of them fits 320 px is seen to in
 * parts.spec.ts; what only comes after a press (`ready`) is seen to here.
 */
export function sound(id: string, states: string[], ready?: (page: Page, state: string) => Promise<unknown>) {
  for (const colorScheme of ["light", "dark"] as const)
    test(`${id}: axe finds nothing, ${colorScheme}`, async ({ page }) => {
      test.setTimeout(60_000);
      await page.emulateMedia({ colorScheme });
      // the site opens in light whatever the computer says, so dark is asked for as a reader would
      await page.addInitScript((theme) => localStorage.setItem("theme", theme), colorScheme);
      for (const state of states) {
        await see(page, `/preview/${id}?state=${state}`);
        await ready?.(page, state);
        await page.waitForTimeout(500);
        // on a slow machine something may still be fading in, and a word half there is a faint one
        await page.waitForFunction(() => document.getAnimations().every((a) => a.playState !== "running" || a.effect?.getComputedTiming().endTime === Infinity), null, { timeout: 5000 }).catch(() => {});
        // round an open panel, in Safari only, Base UI puts guards with no name that keep VoiceOver inside it
        const look = async () => (await new AxeBuilder({ page }).include("main").exclude("[data-base-ui-focus-guard]").disableRules(["region", "page-has-heading-one", "landmark-one-main"]).analyze()).violations;
        let violations = await look();
        // a word caught while it fades in or out is a faint one: a real fault is there the next time too
        for (let again = 0; again < 3 && violations.length && violations.every((v) => v.id === "color-contrast"); again++) {
          await page.waitForTimeout(450);
          violations = await look();
        }
        expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`), state).toEqual([]);
      }
    });
  if (ready)
    test(`${id}: fits 320 px`, async ({ page }) => {
      await page.setViewportSize({ width: 320, height: 760 });
      for (const state of states) {
        await see(page, `/preview/${id}?state=${state}`);
        await ready(page, state);
        await page.waitForTimeout(300);
        expect(await page.evaluate(() => document.documentElement.scrollWidth), state).toBeLessThanOrEqual(320);
      }
    });
}
export { expect, open, test };
