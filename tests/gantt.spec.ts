import { expect, open, test } from "./watch";

test("a bar uses up its spare time, then pushes the rest and the end", async ({ page }) => {
  await open(page, "/preview/gantt?state=plan");
  await page.waitForTimeout(1100);
  const help = page.getByRole("slider", { name: "Help pages" });
  const end = page.getByRole("slider", { name: "Open the doors" });
  await expect(help).toHaveAttribute("aria-valuetext", /1 Jan to 4 Jan, 4 days\. 8 days to spare/);
  const box = (await help.boundingBox())!;
  const day = box.width / 4;
  const [x, y] = [box.x + 12, box.y + box.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x + day * 5, y, { steps: 6 });
  await expect(page.locator(".moon-gantt-foot p")).toHaveText(/The end doesn’t move/);
  await page.mouse.move(x + day * 10.1, y, { steps: 6 });
  await expect(page.locator(".moon-gantt-foot p")).toHaveText(/Open the doors moves 2 days, to 19 Jan/);
  await page.mouse.move(x + day * 3, y, { steps: 6 }); // back again: what it pushed comes back
  await expect(page.locator(".moon-gantt-foot p")).toHaveText(/The end doesn’t move/);
  await page.mouse.move(x + day * 10.1, y, { steps: 6 });
  await page.mouse.up();
  await expect(end).toHaveAttribute("aria-valuetext", /^19 Jan/);
  await page.getByRole("button", { name: "Back to the plan" }).click();
  await expect(end).toHaveAttribute("aria-valuetext", /^17 Jan/);
});

test("by keyboard: move, stretch, and what is done stays put", async ({ page }) => {
  await open(page, "/preview/gantt?state=plan");
  const build = page.getByRole("slider", { name: "Build it" });
  await build.focus();
  await page.keyboard.press("Shift+ArrowRight");
  await expect(build).toHaveAttribute("aria-valuetext", /30 Dec to 9 Jan, 11 days\. Nothing to spare\. Open the doors moves 1 day/);
  await page.keyboard.press("ArrowLeft"); // it can't start before the screens are drawn
  await expect(build).toHaveAttribute("aria-valuetext", /^30 Dec/);
  await page.keyboard.press("ArrowUp");
  await expect(page.getByRole("slider", { name: "Write the words" })).toBeFocused();
  const done = page.getByRole("slider", { name: "Talk to ten customers" });
  await done.focus();
  await page.keyboard.press("ArrowRight");
  await expect(done).toHaveAttribute("aria-valuetext", /^14 Dec to 20 Dec/);
});
