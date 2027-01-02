import { expect, open, test } from "./watch";

test("radio: one dot, wherever it is, and a choice asks for what it needs", async ({ page }) => {
  await open(page, "/preview/radio?state=list");
  const dots = () => page.evaluate(() => [...document.querySelectorAll("[data-slot=moon-radio-dot]")].filter((d) => Number(getComputedStyle(d).opacity) > 0.01).length);
  const radio = (name: string) => page.getByRole("radio", { name });
  expect(await dots()).toBe(1);
  await radio("Once a month").click();
  await page.waitForTimeout(120);
  expect(await dots()).toBe(1);
  // turned back in mid-air
  await radio("Every working day").click();
  await page.waitForTimeout(900);
  expect(await dots()).toBe(1);
  const off = await page.evaluate(() => {
    const ring = document.querySelector("[role=radio][data-checked]")!.getBoundingClientRect();
    const dot = document.querySelector("[role=radio][data-checked] [data-slot=moon-radio-dot]")!.getBoundingClientRect();
    return Math.hypot(ring.left + ring.width / 2 - dot.left - dot.width / 2, ring.top + ring.height / 2 - dot.top - dot.height / 2);
  });
  expect(off).toBeLessThan(1);
  // the arrow keys in a detail change its number, not the choice
  await radio("Once a month").click();
  const day = page.getByRole("textbox", { name: "Day of the month" });
  await day.focus();
  await page.keyboard.press("ArrowUp");
  await expect(day).toHaveValue("2");
  await expect(radio("Once a month")).toBeChecked();
  await expect(page.getByText(/^Next payout/)).toContainText(" 2 ");
});
