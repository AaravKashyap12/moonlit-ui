import { expect, open, test } from "./watch";

test("what is ambiguous is said, and the other meaning is one press away", async ({ page }) => {
  await open(page, "/preview/repeat?state=second");
  const said = page.getByRole("status");
  const next = page.getByRole("list", { name: "The next five" });
  await expect(said).toContainText("Every two weeks, on Thursday");
  await expect(next.getByRole("listitem")).toHaveText(["14 Jan", "28 Jan", "11 Feb", "25 Feb", "11 Mar"]);
  await page.getByRole("button", { name: "Or on the second Thursday of every month?" }).click();
  await expect(next.getByRole("listitem")).toHaveText(["14 Jan", "11 Feb", "11 Mar", "8 Apr", "13 May"]);
});

test("the months with no 31st are named, and the last day will do", async ({ page }) => {
  await open(page, "/preview/repeat?state=lost");
  await expect(page.getByText(/^No 31st in/)).toContainText("February, April, June, September and November");
  await page.getByRole("button", { name: "Use the last day" }).click();
  await expect(page.getByRole("status")).toContainText("On the last day of every month");
  await expect(page.getByRole("list").getByRole("listitem")).toHaveText(["31 Jan", "28 Feb", "31 Mar", "30 Apr", "31 May"]);
});

test("one that falls on a holiday is skipped, and the words follow the weekdays", async ({ page }) => {
  await open(page, "/preview/repeat?state=holiday");
  await expect(page.getByText("26 March is Good Friday")).toBeVisible();
  await page.getByRole("button", { name: "Skip it" }).click();
  await expect(page.getByRole("button", { name: "Friday 26 March, Good Friday, skipped" })).toBeVisible();
  await page.getByRole("button", { name: "Monday", exact: true }).click();
  await page.getByRole("button", { name: "Wednesday", exact: true }).click();
  await expect(page.getByRole("textbox")).toHaveValue("Every Monday and Wednesday at 09:30");
});
