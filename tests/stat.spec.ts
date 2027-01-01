import { expect, open, test } from "./watch";

test("a fall is written with a minus, not a hyphen", async ({ page }) => {
  await open(page, "/preview/stat?state=change");
  const signs = () => page.locator(".moon-stat-delta").first().evaluate((e) => [...e.shadowRoot!.querySelectorAll('[part~="prefix"], [part~="minusSign"]')].filter((s) => getComputedStyle(s).opacity !== "0").map((s) => s.textContent!.trim()).join(""));
  await expect.poll(signs).toBe("+");
  await page.locator("main").getByText("90 days", { exact: true }).click();
  await expect.poll(signs).toBe("−");
});
