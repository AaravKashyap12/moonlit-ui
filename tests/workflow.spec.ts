import { busy, drag, expect, open, test } from "./watch";

test("change the order and it goes another way, and says where it would turn", async ({ page }) => {
  await open(page, "/preview/workflow?state=order");
  const words = page.locator(".moon-workflow-words");
  await expect(words).toHaveText("This order ends at “Free, with a card”. At £60 it would be “By post”.");
  await page.getByRole("slider", { name: "Order total" }).fill("40");
  await expect(words).toHaveText("This order ends at “By post”. From £65 it would be “Free, with a card”.");
  await expect(page.getByRole("button", { name: /^Over £60\? £40, so no/ })).toBeVisible();
  await page.getByRole("radio", { name: "Europe" }).check();
  await expect(words).toHaveText("This order ends at “By air”.");
});

test("a loose end is joined up, by keyboard", async ({ page }) => {
  await open(page, "/preview/workflow?state=loose");
  const words = page.locator(".moon-workflow-words");
  await expect(words).toHaveText("This message stops at “Ring them”. Nothing leads on from there.");
  await page.getByRole("button", { name: /where Ring them leads: nowhere/ }).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("Now press the step it should lead to")).toBeVisible();
  await page.getByRole("button", { name: /^Leave it in the pile/ }).focus();
  await page.keyboard.press("Enter");
  await expect(words).toHaveText(/^This message ends at “Leave it in the pile”/);
});

test("a step is moved, and one is joined by dragging", async ({ page }) => {
  await open(page, "/preview/workflow?state=order");
  await page.waitForTimeout(700);
  const air = page.locator("[data-step=air]");
  const was = (await air.boundingBox())!;
  const home = (await page.locator("[data-step=home]").boundingBox())!;
  await page.mouse.move(was.x + 80, was.y + 20);
  await page.mouse.down();
  await page.mouse.move(was.x + 110, was.y + 50, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => Math.round((await air.boundingBox())!.x - was.x)).toBeGreaterThan(20);
  expect(Math.abs((await page.locator("[data-step=home]").boundingBox())!.x - home.x)).toBeLessThan(1); // the rest stay
  const point = (await page.locator("[data-step=gift] [data-port=yes]").boundingBox())!;
  const to = (await air.boundingBox())!;
  await page.mouse.move(point.x + 5, point.y + 5);
  await page.mouse.down();
  await page.mouse.move(to.x + 60, to.y + 20, { steps: 8 });
  await page.mouse.up();
  await expect(page.locator(".moon-workflow-words")).toHaveText(/^This order ends at “By air”/);
});

test("a second drag begun before the first is quite over is not lost", async ({ page }) => {
  await busy(page);
  await open(page, "/preview/workflow?state=order");
  await page.waitForTimeout(700);
  const at = async (sel: string) => (await page.locator(sel).first().boundingBox())!;
  const [post, port, air] = [await at("[data-step=post]"), await at("[data-step=gift] [data-port=yes]"), await at("[data-step=air]")];
  await drag(page, { x: post.x + 60, y: post.y + 20 }, { x: post.x + 70, y: post.y + 40 });
  await drag(page, { x: port.x + 5, y: port.y + 5 }, { x: air.x + 60, y: air.y + 20 }, 50);
  await expect(page.locator(".moon-workflow-words")).toHaveText(/^This order ends at “By air”/);
});
