import { expect, open, test } from "./watch";
import type { Page } from "@playwright/test";

test.use({ actionTimeout: 5000 });
const side = (page: Page, name: string) => page.getByRole("region", { name });

test("scroll one side, and the same clause stays opposite", async ({ page }) => {
  await open(page, "/preview/side-by-side");
  const [old, next] = [side(page, "What you signed"), side(page, "What they sent")];
  await expect(old.locator("del").first()).toBeVisible();
  await expect(next).toContainText("Not in “What you signed”");
  await old.hover();
  await page.mouse.wheel(0, 330);
  // the clause at the reading line is level on both sides, though all before it is of other lengths
  const gap = () =>
    page.evaluate(() => {
      const [a, b] = document.querySelectorAll<HTMLElement>(".moon-pair-side");
      const line = a.getBoundingClientRect().top + a.clientHeight * 0.36;
      const at = [...a.querySelectorAll<HTMLElement>("section")].find((s) => s.getBoundingClientRect().bottom > line)!;
      const name = at.querySelector("h3")!.textContent;
      const twin = [...b.querySelectorAll<HTMLElement>("section")].find((s) => s.querySelector("h3")!.textContent === name)!;
      const [p, q] = [at.getBoundingClientRect(), twin.getBoundingClientRect()];
      // the same share of each is above the line
      return Math.abs((line - p.top) / p.height - (line - q.top) / q.height);
    });
  await expect.poll(async () => next.evaluate((e) => e.scrollTop)).toBeGreaterThan(200);
  await expect.poll(gap).toBeLessThan(0.05);
});

test("from one difference to the next", async ({ page }) => {
  await open(page, "/preview/side-by-side");
  await expect(page.getByRole("status")).toHaveText("5 changes");
  for (let i = 0; i < 3; i++) await page.getByRole("button", { name: "The next difference" }).click();
  await expect(page.getByRole("status")).toHaveText("3 of 5");
  await expect(side(page, "What you signed").locator("[data-now]")).toContainText("Bicycle");
  await expect(side(page, "What you signed").getByRole("heading", { name: "Bicycle" })).toBeInViewport();
});

test("on a phone, one side at a time and the same place in it", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 720 });
  await open(page, "/preview/side-by-side");
  await expect(side(page, "What you signed")).toBeHidden();
  await side(page, "What they sent").getByRole("heading", { name: "Guests" }).scrollIntoViewIfNeeded();
  await page.getByRole("button", { name: "What you signed" }).click();
  await expect(side(page, "What they sent")).toBeHidden();
  await expect(side(page, "What you signed").getByRole("heading", { name: "Guests" })).toBeInViewport();
});
