import { expect, open, test } from "./watch";

test("it finds the split that turns the total round, and shows it with the same mix", async ({ page }) => {
  await open(page, "/preview/pivot?state=total");
  const words = page.locator(".moon-pivot-words");
  await expect(words).toHaveText("Corvid is ahead, 85.8% to 84.1%. But split it by distance, and it turns round.");
  await words.getByRole("button", { name: "distance" }).click();
  await expect(words).toHaveText("Altogether Corvid is ahead, 85.8% to 84.1%. But Fleet is ahead whatever the distance. Corvid just has more “Near” parcels, and those go better for everybody.");
  const row = (name: string) => page.getByRole("row").filter({ has: page.getByRole("rowheader", { name }) });
  await expect(row("Fleet").getByRole("cell").nth(0)).toHaveText(/^94\.4%, the best/);
  await expect(row("Fleet").getByRole("cell").nth(2)).toHaveText(/^84\.1%/);
  await page.getByRole("radio", { name: "The same mix" }).check();
  await expect(words).toContainText("With the same mix, Fleet is ahead, 87.7% to 81.9%.");
  await expect(row("Fleet").getByRole("cell").nth(2)).toHaveText(/^87\.7%, the best/);
  await expect.poll(async () => (await row("Fleet").boundingBox())!.y - (await row("Corvid").boundingBox())!.y).toBeLessThan(-50);
});

test("another field, chosen from the list, by keyboard", async ({ page }) => {
  await open(page, "/preview/pivot?state=split");
  const across = page.getByRole("combobox", { name: "Across" });
  await across.focus();
  await page.keyboard.press("Enter");
  await page.getByRole("option", { name: "Season" }).click();
  await expect(page.getByRole("columnheader")).toHaveText(["Carrier", "Spring", "Summer", "Autumn", "Winter", "Altogether"]);
  await expect(page.locator(".moon-pivot-words")).toHaveText(/^Corvid is ahead, 85\.8% to 84\.1%, and still is with the same mix by season\. But split it by distance, and it turns round\.$/);
});

test("two that are written the same are not said to be apart", async ({ page }) => {
  await open(page, "/preview/pivot?state=split");
  await page.getByRole("combobox", { name: "Down" }).click();
  await page.getByRole("option", { name: "Season" }).click();
  await expect(page.locator(".moon-pivot-words")).toHaveText(/^Spring is only just ahead of Summer, both at 85\.3%/);
});
