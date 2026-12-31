import { expect, open, test } from "./watch";

test("a table says how loud, how light and how long", async ({ page }) => {
  await open(page, "/preview/tables?state=evening");
  const says = page.getByRole("status");
  await expect(says).toContainText("Table 2");
  await expect(says).toContainText("By the window, light until 20:15");
  await expect(says).toContainText("Yours until 20:45");
  // by the kitchen it is loud
  await expect(page.getByRole("radio", { name: /^Table 12, / })).toHaveAccessibleName(/Loud\. You will lean in to hear/);
  await page.getByRole("button", { name: "Longest" }).click();
  await expect(says).toContainText("Yours for the evening");
});

test("the evening goes by, and tables come and go", async ({ page }) => {
  await open(page, "/preview/tables?state=evening");
  await expect(page.getByRole("radio", { name: "Table 4, taken" })).toBeVisible();
  await page.getByRole("slider", { name: "Time" }).fill(String(20 * 60 + 30));
  await expect(page.getByRole("radio", { name: /^Table 4, seats 4/ })).toBeVisible();
  // fifteen minutes before it is wanted again it is no use to anybody
  const two = page.getByRole("radio", { name: "Table 2, wanted at 20:45" });
  await expect(two).toHaveAttribute("aria-disabled", "true");
  await page.locator(".moon-segmented-row label").filter({ hasText: /^8$/ }).click();
  await expect(page.getByRole("radio", { name: "Table 11, taken" })).toBeVisible();
});

test("the room is walked round by keys", async ({ page }) => {
  await open(page, "/preview/tables?state=late");
  await expect(page.getByRole("status")).toContainText(/tables? for 4 at 21:00/);
  await page.getByRole("radio", { name: /^Table 4, / }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("radio", { name: /^Table 7, / })).toBeFocused();
  await page.keyboard.press("ArrowLeft");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("radio", { name: /^Table 4, / })).toBeChecked();
});
test("nothing for so many now, and the nearest time there is", async ({ page }) => {
  await open(page, "/preview/tables?state=full");
  await expect(page.getByRole("status")).toContainText("Nothing for 8 at 20:00");
  await expect(page.getByRole("status")).toContainText("The nearest is at 18:45");
  await page.getByRole("button", { name: "Go to 18:45" }).click();
  await expect(page.getByRole("status")).toContainText("1 table for 8 at 18:45");
  await page.getByRole("button", { name: "Quietest" }).click();
  await expect(page.getByRole("radio", { name: /^Table 11, / })).toBeChecked();
  await expect(page.getByRole("button", { name: "Quietest" })).toHaveAttribute("aria-pressed", "true");
});
