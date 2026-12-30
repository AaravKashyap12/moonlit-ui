import { expect, open, test } from "./watch";

test("a mess is sorted, put right by hand, and made", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await open(page, "/preview/onboarding");
  // it opens half done
  const people = page.getByRole("region", { name: "People" });
  await expect(people).toContainText("Mei Tanaka");
  await expect(page.getByRole("region", { name: "Dates" })).toContainText("Photographs back");
  await expect(page.getByText("Anything in the wrong place?")).toHaveCount(0);
  await page.getByRole("button", { name: "Sort the rest" }).click();
  await expect(page.getByText("Anything in the wrong place?")).toBeVisible({ timeout: 8000 });
  const jobs = page.getByRole("region", { name: "To do" });
  await expect(people.getByRole("listitem")).toHaveCount(4);
  await expect(page.getByRole("region", { name: "Dates" }).getByRole("listitem")).toHaveText([/26 Jan.*Photographs back/, /9 Feb.*Proofs/, /2 Mar.*Doors open/]);
  await expect(jobs).toContainText("Prices to check with Priya");
  await page.getByRole("button", { name: /Move Same paper/ }).click();
  await page.getByRole("menuitem", { name: "Something to do" }).click();
  await expect(jobs.getByRole("listitem")).toHaveCount(5);
  await page.getByRole("button", { name: "Make the workspace" }).click();
  await expect(page.getByText("Spring catalogue is ready.")).toBeVisible();
});

test("an empty box takes what is typed, on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await open(page, "/preview/onboarding?state=blank");
  await expect(page.getByRole("button", { name: "Sort it out" })).toBeDisabled();
  const box = page.getByRole("textbox", { name: "Paste anything" });
  await box.fill("Garden\nsol@x.example\n* sol to dig on 3 april\nwhat about the hedge");
  await box.press("ControlOrMeta+Enter");
  await expect(page.getByText("Anything in the wrong place?")).toBeVisible({ timeout: 8000 });
  await expect(page.getByRole("region", { name: "To do" })).toContainText("Dig");
  await expect(page.getByRole("region", { name: "To do" })).toContainText("by 3 Apr");
  await page.getByRole("button", { name: "Start again" }).click();
  await expect(box).toHaveValue(/Garden/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test.describe("days", () => {
  test.use({ locale: "en-US" });
  test("are read however they are put, the reader’s own way round", async ({ page }) => {
    await open(page, "/preview/onboarding?state=blank");
    await page.clock.setFixedTime(new Date(2026, 11, 30, 10));
    await page.getByRole("textbox", { name: "Paste anything" }).fill(["Days", "proofs 3/4", "party 25/12/2027", "lamps tomorrow", "paper friday", "press next friday", "ink in two weeks", "doors 2027-02-03", "sale march 5th"].join("\n"));
    await page.getByRole("button", { name: "Sort it out" }).click();
    await expect(page.getByText("Anything in the wrong place?")).toBeVisible({ timeout: 8000 });
    await expect(page.getByRole("region", { name: "Dates" }).getByRole("listitem")).toHaveText([/31 Dec.*Lamps/, /1 Jan.*Paper/, /8 Jan.*Press/, /13 Jan.*Ink/, /3 Feb.*Doors/, /4 Mar.*Proofs/, /5 Mar.*Sale/, /25 Dec.*Party/]);
  });
});
