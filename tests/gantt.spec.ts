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

test("a bar pulled past the edge still says how far, and no date is half under the last day", async ({ page }) => {
  await open(page, "/preview/gantt?state=plan");
  await page.waitForTimeout(1300);
  const bar = (await page.getByRole("slider", { name: /Put right what they find/ }).or(page.locator(".moon-gantt-bar").nth(-2)).first().boundingBox())!;
  await page.mouse.move(bar.x + bar.width / 2, bar.y + bar.height / 2);
  await page.mouse.down();
  for (const far of [60, 120, 200, 320]) {
    await page.mouse.move(bar.x + bar.width / 2 + far, bar.y + bar.height / 2, { steps: 6 });
    await page.waitForTimeout(120);
    const faults = await page.evaluate(() => {
      const box = (e: Element) => e.getBoundingClientRect();
      const chart = box(document.querySelector(".moon-gantt")!);
      const tag = box(document.querySelector(".moon-gantt-flag")!);
      const over = [...document.querySelectorAll(".moon-gantt .moon-plot-axis:not(.moon-gantt-now)")].filter((e) => box(e).right > tag.left && box(e).left < tag.right).map((e) => `${e.textContent} is under the tag`);
      const cut = [...document.querySelectorAll(".moon-gantt-by")].filter((e) => box(e).right > chart.right || box(e).left < chart.left).map((e) => `${e.textContent} is cut`);
      return [...over, ...cut, ...(tag.right > chart.right ? ["the tag is cut"] : [])];
    });
    expect(faults, `pulled ${far}px`).toEqual([]);
  }
  await page.mouse.up();
});
