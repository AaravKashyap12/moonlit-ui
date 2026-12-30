import { expect, open, test } from "./watch";

const pays = (page: import("@playwright/test").Page) => page.getByRole("listitem").getByRole("textbox").evaluateAll((all) => all.map((i) => Math.round(Number((i as HTMLInputElement).value.replace(/[^\d.]/g, "")) * 100)));
const sum = (l: number[]) => l.reduce((a, b) => a + b, 0);

test("evenly, it says who is paying for whom, and adds up to the penny", async ({ page }) => {
  await open(page, "/preview/split?state=even");
  await expect(page.getByRole("status")).toContainText(/^Theo pays £\d+\.\d\d of what Ines had/);
  await expect(page.getByRole("status")).toContainText("The odd penny is Ines’s");
  expect(await pays(page)).toEqual([2962, 2961, 2961, 2961]);
  await page.getByText("By what they had", { exact: true }).first().click();
  await expect(page.getByRole("status")).toHaveText("Everybody pays for what they had");
  expect(sum(await pays(page))).toBe(11845);
});

test("one is set by hand, and the others share the rest", async ({ page }) => {
  await open(page, "/preview/split?state=even");
  const theo = page.getByRole("textbox", { name: "Theo pays" });
  await theo.fill("10");
  await theo.press("Enter");
  await expect(theo).toHaveValue("£10.00");
  expect(sum(await pays(page))).toBe(11845);
  await theo.press("ArrowUp");
  await expect(theo).toHaveValue("£11.00");
  // a join is pulled: only the two beside it change
  const [i, , s, k] = await pays(page);
  // the joins are on their way to their new places: wait until this one has stopped
  const join = page.locator(".moon-split-join").first();
  let was = "";
  await expect.poll(async () => was === (was = JSON.stringify(await join.boundingBox())), { intervals: [120] }).toBe(true);
  const j = (await join.boundingBox())!;
  await page.mouse.move(j.x + j.width / 2, j.y + j.height / 2);
  await page.mouse.down();
  await page.mouse.move(j.x + j.width / 2 - 40, j.y + j.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => (await pays(page))[0]).toBeLessThan(i);
  const now = await pays(page);
  expect(now.slice(2)).toEqual([s, k]);
  expect(sum(now)).toBe(11845);
});

test("resting on the other way looks at it, and goes back", async ({ page }) => {
  await open(page, "/preview/split?state=even");
  await page.getByText("By what they had", { exact: true }).first().hover();
  await expect(page.getByRole("status")).toHaveText("Everybody pays for what they had");
  await page.mouse.move(2, 2);
  await expect(page.getByRole("status")).toContainText("Theo pays");
});
