import { expect, open, test } from "./watch";

test("file library: piles, the real one, and putting a guess right", async ({ page }) => {
  await open(page, "/preview/file-library?state=piles");
  const main = page.locator("main");
  await expect(main.getByRole("heading", { level: 2 })).toHaveText("21 files, but only nine things");
  // two photographs with numbers for names are two things
  await expect(main.getByRole("button", { name: /^IMG_2041/ })).toBeVisible();
  const poster = main.getByRole("button", { name: /^Harbour poster/ });
  await poster.click();
  await expect(poster).toHaveAttribute("aria-expanded", "true");
  const spread = main.getByRole("group", { name: /Versions of Harbour poster/ });
  await expect(spread.getByRole("button")).toHaveCount(6);
  await expect(main).toContainText("The one called “harbour_poster_final_final2” isn’t the last. One came after it.");
  await spread.getByRole("button", { name: /final_final2/ }).click();
  await main.getByRole("button", { name: "This is the real one" }).click();
  await expect(spread.getByRole("button", { name: /final_final2/ })).toContainText("The real one");
  await expect(main).not.toContainText("harbour_poster_final_final2” isn’t the last");
  await main.getByRole("button", { name: "Put the other five away" }).click();
  await expect(main.getByRole("button", { name: "Get them out again" })).toBeVisible();
  await main.getByRole("button", { name: "It’s something else" }).click();
  await expect(main.getByRole("heading", { level: 2 })).toHaveText("21 files, but only ten things");
});

test("file library: every file, and a folder with nothing to pile", async ({ page }) => {
  await open(page, "/preview/file-library?state=piles");
  const main = page.locator("main");
  await main.getByRole("tab", { name: "Every file" }).click();
  await expect(main.getByRole("listitem")).toHaveCount(21);
  await open(page, "/preview/file-library?state=tidy");
  await expect(main.getByRole("heading", { level: 2 })).toHaveText("5 files");
  // without a picture, a paper says what kind of file it is
  await expect(main.locator(".moon-files-paper", { hasText: "CSV" })).toHaveCount(1);
});
