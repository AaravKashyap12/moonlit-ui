import { expect, open, test } from "./watch";

test("a source pulled down starves what it feeds, and comes back", async ({ page }) => {
  await open(page, "/preview/flow?state=money");
  await page.waitForTimeout(1200);
  const prints = page.getByRole("slider", { name: "Prints" });
  const saved = page.getByRole("button", { name: /^Saved/ });
  await expect(saved).toHaveAccessibleName(/£900.*88% Prints, 12% Classes/);
  const box = (await prints.boundingBox())!;
  await page.mouse.move(box.x + 5, box.y + box.height - 6);
  await page.mouse.down();
  await page.mouse.move(box.x + 5, box.y - 30, { steps: 8 });
  await page.mouse.up();
  await expect(prints).toHaveAttribute("aria-valuenow", "0");
  await expect(page.locator(".moon-flow-foot p")).toHaveText("£5,200 less comes in. Saved loses the most, down 88%.");
  await expect(saved).toHaveAccessibleName(/£107 −£793.*100% Classes/);
  await page.getByRole("button", { name: "Turn it all back on" }).click();
  await expect(prints).toHaveAttribute("aria-valuenow", "100");
  await expect(saved).toHaveAccessibleName(/£900/);
});

test("by keyboard: turn a source, and read what a place is made of", async ({ page }) => {
  await open(page, "/preview/flow?state=money");
  const grant = page.getByRole("slider", { name: "Grant" });
  await grant.focus();
  await page.keyboard.press("Shift+ArrowDown");
  await expect(grant).toHaveAttribute("aria-valuetext", /£1,350, 75% on\. £450 less comes in/);
  await page.keyboard.press("Escape");
  await expect(grant).toHaveAttribute("aria-valuenow", "100");
  await page.getByRole("button", { name: /^Wages/ }).focus();
  await expect(page.locator(".moon-flow-foot p")).toHaveText(/Wages is \d+% \w+/);
});
