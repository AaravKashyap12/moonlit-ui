import { expect, open, sound, test } from "./look";

test("a join takes minutes from one question to the other, and the total stays", async ({ page }) => {
  await open(page, "/preview/research");
  const main = page.locator("main");
  const join = main.getByRole("slider", { name: "Time between 1 and 2" });
  await expect(join).toHaveAttribute("aria-valuetext", "5 min and 3 min");
  const b = (await join.boundingBox())!;
  const strip = (await main.locator(".moon-research-strip").boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + b.height / 2);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width / 2 - (strip.width * 3) / 12, b.y + 10, { steps: 8 });
  await page.mouse.up();
  await expect(join).toHaveAttribute("aria-valuetext", "2 min and 6 min");
  await expect(main.getByText("about 24 sources")).toBeVisible();
  await join.focus();
  for (let i = 0; i < 9; i++) await page.keyboard.press("ArrowLeft");
  await expect(join).toHaveAttribute("aria-valuetext", "1 min and 7 min");
  await expect(main.getByRole("button", { name: "Look into it, 12 min" })).toBeVisible();
  await main.getByRole("button", { name: "A minute more" }).click();
  await expect(main.getByRole("button", { name: "Look into it, 13 min" })).toBeVisible();
});

test("questions can be added, reworded and taken out, then it looks and says what it couldn't find", async ({ page }) => {
  await open(page, "/preview/research");
  const main = page.locator("main");
  await main.getByRole("button", { name: "Add a question" }).click();
  await expect(main.getByLabel("Question 4")).toBeFocused();
  await page.keyboard.type("Is recycled cheaper?");
  await main.getByRole("button", { name: "Remove Is recycled cheaper?" }).click();
  await expect(main.getByRole("listitem")).toHaveCount(3);
  await main.getByRole("button", { name: /Look into it/ }).click();
  await expect(main.getByText(/\d+ read/).first()).toBeVisible();
  await expect(main.getByText("17 agree, 2 don’t")).toBeVisible({ timeout: 9000 });
  await expect(main.getByText("Nothing certain")).toBeVisible({ timeout: 9000 });
});

sound("research", ["plan", "done", "long", "rtl"]);
