import { expect, open, test } from "./watch";

test("billing: the same year on another plan, month by month, and moving", async ({ page }) => {
  await open(page, "/preview/billing?state=wrong");
  const main = page.locator("main");
  await expect(main.getByRole("heading", { level: 2 })).toHaveText("Team would have cost you £1,058 less");
  const oct = main.getByRole("button", { name: /^October/ });
  await expect(oct).toHaveAccessibleName("October: £240.00, or £254.40 on Team");
  await oct.click();
  await expect(main.getByRole("heading", { level: 3 }).first()).toContainText("October on Team");
  await page.keyboard.press("ArrowRight");
  await expect(main.getByRole("button", { name: /^November/ })).toBeFocused();
  await main.getByRole("radio", { name: /As you go/ }).click();
  await expect(oct).toHaveAccessibleName("October: £240.00, or £348.00 on As you go");
  await main.getByRole("radio", { name: /^Team/ }).click();
  await main.getByRole("button", { name: "Move to Team on 1 January" }).click();
  await expect(main).toContainText("Team from 1 January");
  await expect(main.getByRole("heading", { level: 2 })).toContainText("£1,058 less");
  await main.getByRole("button", { name: "Stay on Studio" }).click();
  await expect(main.getByRole("button", { name: "You’re on Studio" })).toBeDisabled();
});

test("billing: right plan, a limit, and too soon to say", async ({ page }) => {
  await open(page, "/preview/billing?state=right");
  const main = page.locator("main");
  await expect(main.getByRole("heading", { level: 2 })).toHaveText("You’re on the right plan");
  await main.getByRole("switch").click();
  await expect(main).toContainText("it would have stopped you twice, in October and November");
  await open(page, "/preview/billing?state=new");
  await expect(main).toContainText("Once there are three months to go on");
});
