import { test as base, expect } from "@playwright/test";

/** A page that fails the test if anything on it goes wrong out of sight. */
export const test = base.extend({
  page: async ({ page }, use) => {
    const wrong: string[] = [];
    // a note some browsers write when a resize takes two passes; nothing has gone wrong
    page.on("pageerror", (e) => /ResizeObserver loop/.test(e.message) || wrong.push(e.message));
    page.on("console", (m) => m.type() === "error" && wrong.push(m.text()));
    page.on("response", (r) => r.status() >= 400 && wrong.push(`${r.status()} ${r.url()}`));
    await use(page);
    expect(wrong, "errors on the page").toEqual([]);
  },
});
export { expect };
