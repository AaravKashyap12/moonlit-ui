import { expect, open, test } from "./watch";

test("someone is named, and it says when they will see it", async ({ page }) => {
  await open(page, "/preview/mention?state=empty");
  const box = page.getByRole("textbox", { name: "Message" });
  await expect(page.getByRole("status")).toHaveText("Nobody is named");
  await box.pressSequentially("Look, @ju");
  await expect(page.getByRole("option")).toHaveCount(1);
  await page.keyboard.press("Enter");
  await expect(box).toHaveValue("Look, @Jun Okada ");
  await expect(page.getByRole("status")).toHaveText("Jun in 9 h");
  // by what they do, and those who are at work see it now
  await box.pressSequentially("and @bind");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("status")).toContainText("Sara sees it now");
  // a name is taken out whole
  await page.keyboard.press("Backspace");
  await page.keyboard.press("Backspace");
  await expect(box).toHaveValue("Look, @Jun Okada and ");
});

test("one who can't see it is marked before it is sent", async ({ page }) => {
  await open(page, "/preview/mention?state=reach");
  await expect(page.getByRole("status")).toContainText("Wren can’t open this page");
  await expect(page.locator('.moon-mention mark[data-kind="never"]')).toHaveText("@Wren Achebe");
  await page.getByRole("button", { name: "Let them in: Wren" }).click();
  await expect(page.getByRole("status")).toContainText("Ines and Wren see it now");
  await expect(page.locator('.moon-mention mark[data-kind="never"]')).toHaveCount(0);
});

test("a group is opened up, and each counted once", async ({ page }) => {
  await open(page, "/preview/mention?state=group");
  const says = page.getByRole("status");
  await expect(says).toContainText("4 people see it now");
  await expect(says).toContainText("Lena away until Monday");
  const box = page.getByRole("textbox", { name: "Message" });
  await box.press("ControlOrMeta+End");
  await box.pressSequentially(" @k");
  await expect(page.getByRole("listbox")).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("listbox")).toHaveCount(0);
});

test("somebody’s name comes before what somebody else does", async ({ page }) => {
  await open(page, "/preview/mention?state=empty");
  const box = page.getByRole("combobox").or(page.locator("main textarea")).first();
  await box.click();
  await page.keyboard.type("For @pr");
  await page.keyboard.press("Enter");
  await expect(page.locator("main textarea")).toHaveValue(/^For @Priya Nair/);
});
