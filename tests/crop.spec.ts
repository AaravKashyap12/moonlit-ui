import { expect, open, test } from "./watch";

const cuts = (page: import("@playwright/test").Page) => page.locator(".moon-crop-window").evaluateAll((all) => all.map((e) => Number(e.getAttribute("aria-valuenow"))));

async function draw(page: import("@playwright/test").Page, cx: number, cy: number, rx: number, ry: number) {
  const b = (await page.locator(".moon-crop-sheet").boundingBox())!;
  const at = (i: number): [number, number] => [b.x + b.width * (cx + rx * Math.cos(i / 4)), b.y + b.height * (cy + ry * Math.sin(i / 4))];
  await page.mouse.move(...at(0));
  await page.mouse.down();
  for (let i = 1; i <= 25; i++) await page.mouse.move(...at(i));
  await page.mouse.up();
}

test("one loop moves every cut", async ({ page }) => {
  await open(page, "/preview/crop?state=one");
  const before = await cuts(page);
  await draw(page, 0.84, 0.45, 0.07, 0.12);
  const after = await cuts(page);
  expect(after.length).toBe(4);
  after.forEach((v, i) => expect(v).toBeGreaterThan(before[i] + 8));
  await expect(page.locator(".moon-crop-foot")).toContainText("Draw round what matters");
  // a slip of the hand changes nothing
  await draw(page, 0.2, 0.2, 0.008, 0.008);
  expect(await cuts(page)).toEqual(after);
});

test("says when a shape can't hold it all", async ({ page }) => {
  await open(page, "/preview/crop?state=both");
  await expect(page.locator(".moon-crop-foot")).toContainText(/can’t hold it all/);
  await expect(page.locator(".moon-crop-cut-item").nth(2)).toHaveAttribute("data-lost", "");
  await expect(page.locator(".moon-crop-cut-item").nth(0)).not.toHaveAttribute("data-lost", "");
});

test("one cut can be placed by hand, and put back", async ({ page }) => {
  await open(page, "/preview/crop?state=one");
  const before = await cuts(page);
  const square = page.getByRole("slider", { name: "Post, place by hand" });
  await square.focus();
  for (let i = 0; i < 5; i++) await page.keyboard.press("ArrowRight");
  const after = await cuts(page);
  expect(after[1]).toBeGreaterThan(before[1]);
  expect([after[0], after[2], after[3]]).toEqual([before[0], before[2], before[3]]);
  await page.getByRole("button", { name: "Put Post back" }).click();
  expect(await cuts(page)).toEqual(before);
  await page.getByRole("slider", { name: "What must stay" }).focus();
  await page.keyboard.press("ArrowLeft");
  expect((await cuts(page))[3]).toBeLessThan(before[3]);
});
