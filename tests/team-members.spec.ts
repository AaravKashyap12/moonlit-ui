import { expect, open, test } from "./watch";

test("the doors follow a person, a role being looked at, and a room", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, "/preview/team-members");
  const said = page.getByRole("status").first();
  await page.getByRole("button", { name: /Theo Lark/ }).first().click();
  await expect(said).toHaveText("Theo Lark can open 1 of 6 rooms");
  await expect(page.getByRole("button", { name: /^Stock/ })).toContainText("Can look in");
  await page.getByRole("combobox", { name: "Role of Theo Lark" }).click();
  // the list takes the keyboard a moment after it opens
  await expect(page.getByRole("option", { name: /^Packer/ })).toBeFocused();
  // from Packer, up to Manager: looked at, not chosen
  await page.keyboard.press("ArrowUp");
  await expect(said).toHaveText("Theo Lark would open 4 of 6 rooms");
  await page.keyboard.press("Escape");
  await expect(said).toHaveText("Theo Lark can open 1 of 6 rooms");
  await page.getByRole("button", { name: /^Takings/ }).click();
  await expect(said).toHaveText("Takings: 3 of 6 have a key");
});

test("somebody is asked in, and the invitation taken back", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/preview/team-members");
  const box = page.getByRole("textbox", { name: "Ask somebody in" });
  await box.fill("ines");
  await page.getByRole("button", { name: "Ask", exact: true }).click();
  await expect(page.getByText("Write it in full")).toBeVisible();
  await box.fill("ines.moreau@smallhours.example");
  await expect(page.getByRole("status").first()).toHaveText("Ines Moreau would open 1 of 6 rooms");
  await box.press("Enter");
  await expect(page.getByText("7 people")).toBeVisible();
  await page.getByRole("button", { name: "More about Ines Moreau" }).click();
  await page.getByRole("menuitem", { name: /Take the invitation back/ }).click();
  await page.waitForTimeout(450);
  await page.getByRole("menuitem").first().click();
  await expect(page.getByText("6 people")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});
