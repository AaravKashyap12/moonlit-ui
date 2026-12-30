import { test as base, expect, type Page } from "@playwright/test";

/** A page that fails the test if anything on it goes wrong out of sight. */
export const test = base.extend({
  page: async ({ page }, use) => {
    const wrong: string[] = [];
    // a note some browsers write when a resize takes two passes; nothing has gone wrong
    // and Safari's engine blames "access control" for a sound still loading when the test goes on to the next page
    const left = /[0-9a-f-]{36} due to access control checks/;
    page.on("pageerror", (e) => /ResizeObserver loop/.test(e.message) || left.test(e.message) || wrong.push(e.message));
    page.on("console", (m) => m.type() === "error" && !left.test(m.text()) && wrong.push(m.text()));
    page.on("response", (r) => r.status() >= 400 && wrong.push(`${r.status()} ${r.url()}`));
    await use(page);
    expect(wrong, "errors on the page").toEqual([]);
  },
});
/** Opens a page and waits until React has taken it over, so the first key pressed is not lost. */
export async function open(page: Page, url: string) {
  await page.goto(url);
  await page.waitForFunction(() => {
    const el = document.querySelector("main button, main input, main a, main [tabindex]");
    return !!el && Object.keys(el).some((k) => k.startsWith("__react"));
  });
}

export { expect };
