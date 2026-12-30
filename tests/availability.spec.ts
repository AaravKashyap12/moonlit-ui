import { expect, open, test } from "./watch";

test("availability: who is put out, how often, and whose turn it is", async ({ page }) => {
  await open(page, "/preview/availability?state=usual");
  const main = page.locator("main");
  const told = main.getByRole("status").first();
  await expect(told).toHaveAccessibleName("1 of you would be out of their day: Noor at 22:00. It would be Noor’s twelfth time in 13.");
  await main.getByRole("button", { name: "Whose turn is it?" }).click();
  await expect(told).toHaveAccessibleName("2 of you would be out of your day: Pia at 07:00 and Noor at 20:00. It would be Noor’s twelfth time in 13, but by 3 hours instead of 5 hours.");
  const hour = main.getByRole("slider", { name: "The hour, by your clock" });
  await hour.focus();
  await page.keyboard.press("ArrowRight");
  await expect(hour).toHaveAttribute("aria-valuetext", /^12:30\. 2 of you/);
  await main.getByRole("button", { name: "Ask everybody about 12:30" }).click();
  await expect(main.getByRole("button", { name: "Put to everybody, for 12:30" })).toBeDisabled();
  await open(page, "/preview/availability?state=near");
  await expect(told).toHaveAccessibleName("0 of you would be out of your day. It suits everybody.");
});
