import { expect, open, test } from "./watch";

test("accordion: the answer is there before it is opened, and leads it after", async ({ page }) => {
  await open(page, "/preview/accordion?state=stack");
  const item = page.locator("[data-slot=moon-accordion-item]").nth(2);
  const question = item.getByRole("button", { name: "What does voiding do?" });
  await expect(item.locator("[data-slot=moon-accordion-glance]")).toHaveText("The reminders stop.");
  await question.click();
  await expect(item.locator("[data-slot=moon-accordion-lead]")).toBeVisible();
  await expect(item.locator(".moon-accordion-carried")).toHaveCount(0);
  await expect(item).not.toHaveAttribute("data-carrying", "");
  // shut half way through opening: nothing is left behind
  await question.click();
  await page.waitForTimeout(120);
  await question.click();
  await page.waitForTimeout(900);
  await expect(item.locator(".moon-accordion-carried")).toHaveCount(0);
  // what is closed is still in the page for the browser's own search
  await expect(page.locator("[data-slot=moon-accordion-panel][hidden]").first()).toHaveAttribute("hidden", "until-found");
});
