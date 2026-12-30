import { expect, open, test } from "./watch";

test("reads a size as it is written, and says how big that is", async ({ page }) => {
  await open(page, "/preview/size?state=shelf");
  const field = page.getByLabel("Shelf, in any unit");
  const says = page.locator(".moon-size-foot p");
  await expect(says).toHaveText("As tall as a chair");
  await field.fill("5ft 7");
  await expect(says).toHaveText("As tall as a person"); // before it is kept
  await field.press("Escape");
  await expect(field).toHaveValue("84 cm");
  await field.fill("2,04 m");
  await field.press("Enter");
  await expect(field).toHaveValue("2.04 m");
  await expect(page.locator(".moon-size-same")).toContainText("6 ft 8.5 in");
  // the same length, however it is written
  await page.getByText("mm", { exact: true }).click();
  await expect(field).toHaveValue("2,040 mm");
  await field.fill("tall");
  await field.press("Enter");
  await expect(field).toHaveAttribute("aria-invalid", "true");
});

test("offers the unit that was meant", async ({ page }) => {
  await open(page, "/preview/size?state=odd");
  await page.getByRole("button", { name: "Did you mean 84 cm?" }).click();
  await expect(page.getByLabel("Shelf, in any unit")).toHaveValue("84 cm");
  await expect(page.getByRole("button", { name: /Did you mean/ })).toHaveCount(0);
});

test("the top is pulled by hand and by keys", async ({ page }) => {
  await open(page, "/preview/size?state=shelf");
  const field = page.getByLabel("Shelf, in any unit");
  const top = page.getByRole("slider");
  const b = (await top.boundingBox())!;
  const [x, y] = [b.x + b.width / 2, b.y + b.height / 2];
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 60, { steps: 6 });
  await page.mouse.up();
  await expect(field).toHaveValue("170 cm"); // 60 px doubles it, to a round figure
  await top.focus();
  await page.keyboard.press("ArrowUp");
  await expect(field).toHaveValue("180 cm");
  await expect(top).toHaveAttribute("aria-valuetext", /^180 cm\. /);
});

test("a number is not judged until its unit is typed", async ({ page }) => {
  // with the clock stopped, no pause can be long enough
  await page.clock.install();
  await open(page, "/preview/size?state=shelf");
  const says = page.locator(".moon-size-foot p");
  await expect(says).toHaveText("As tall as a chair");
  await page.clock.pauseAt(new Date(Date.now() + 60_000));
  const field = page.getByLabel("Shelf, in any unit");
  await field.fill("6");
  await expect(says).toHaveText("As tall as a chair");
  await page.clock.runFor(700);
  await expect(says).not.toHaveText("As tall as a chair");
  await field.fill("6 ft");
  await page.clock.runFor(20);
  await expect(says).toHaveText("A little taller than a person");
});
