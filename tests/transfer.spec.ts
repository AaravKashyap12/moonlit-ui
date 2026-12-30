import { expect, open, test } from "./watch";

test("a row leaves its outline behind, and the tray says what will change", async ({ page }) => {
  await open(page, "/preview/transfer?state=start");
  const [all, keys] = [page.getByRole("region", { name: "No key" }), page.getByRole("region", { name: "Has a key" })];
  await expect(page.getByRole("status")).toHaveText("Nothing changed yet");
  await expect(page.getByRole("button", { name: "Save" })).toBeDisabled();
  await all.getByRole("button", { name: /^Ines Moreau/ }).click();
  await keys.getByRole("button", { name: /^Sara Lindqvist/ }).click();
  await expect(page.getByRole("status")).toHaveText("Adds Ines Moreau. Removes Sara Lindqvist. It costs the same.");
  // what came is at the top; what went has left its place
  await expect(keys.getByRole("button", { name: /Moreau/ })).toHaveAccessibleName("Ines Moreau Design Remove");
  await expect(all.getByRole("button", { name: "Ines Moreau Put back" })).toBeVisible();
  await all.getByRole("button", { name: "Ines Moreau Put back" }).click();
  await expect(page.getByRole("status")).toHaveText("Removes Sara Lindqvist. £12 a month less.");
  await page.getByRole("button", { name: "Save" }).click();
  // "Saved" stands for two seconds, and may be gone before a slow machine looks
  await expect(page.getByRole("status")).toHaveText(/^(Saved|Nothing changed yet)$/);
  await expect(page.getByRole("button", { name: /Put back/ })).toHaveCount(0);
  // nothing is left in the air
  await expect(page.locator(".moon-transfer-air > *")).toHaveCount(0);
});

test("one that is locked stays, and says why", async ({ page }) => {
  await open(page, "/preview/transfer?state=start");
  await page.getByRole("button", { name: /^Kofi Mensah/ }).click();
  await expect(page.getByRole("status")).toHaveText("Kofi owns the studio, and always has a key.");
  await page.getByRole("region", { name: "Has a key" }).getByRole("button", { name: "Remove all" }).click();
  await expect(page.getByRole("region", { name: "Has a key" }).getByRole("button", { name: /Remove$/ })).toHaveCount(0);
  await expect(page.getByRole("status")).toHaveText(/^Removes Ada Brandt, Omar Siddiqui and Sara Lindqvist\./);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(page.getByRole("status")).toHaveText("Nothing changed yet");
});

test("found, and all of those added, by keyboard", async ({ page }) => {
  await open(page, "/preview/transfer?state=long");
  await page.getByRole("searchbox").fill("late");
  await page.getByRole("button", { name: "Add these" }).click();
  await expect(page.getByRole("status")).toHaveText(/^Adds .+ and 22 more\.$/);
  await page.getByRole("button", { name: "Undo" }).click();
  await page.getByRole("searchbox").fill("");
  const shop = page.getByRole("region", { name: "In the shop" });
  await shop.getByRole("button", { name: /^Apricot Drawer/ }).focus();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText("Adds Apricot, late.");
  // it is still where it was, ready to be put back
  await expect(shop.getByRole("button", { name: "Apricot, late Put back" })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("status")).toHaveText("Nothing changed yet");
});
