import { expect, open, test, whatIsPressed } from "./watch";

test("pagination: the edge says what is on a page, turns to it, and keeps the place", async ({ page }) => {
  await open(page, "/preview/pagination?state=results");
  const edge = page.getByRole("slider", { name: "Turn to a page" });
  const said = page.locator(".moon-pg-said");
  const box = (await edge.boundingBox())!;
  const x = (p: number) => box.x + ((p - 1) / 36) * box.width;
  await page.mouse.move(x(28), box.y + 12);
  await expect(said).toContainText("28");
  await expect(edge, "looking is not turning").toHaveAttribute("aria-valuenow", "4");
  await page.mouse.click(x(28), box.y + 12);
  await expect(edge).toHaveAttribute("aria-valuenow", "28");
  await expect(page.locator(".moon-pg-ribbon")).toHaveCount(1);
  await page.mouse.move(x(4), box.y + 12);
  await expect(said).toContainText("where you were");
  await page.mouse.click(x(4), box.y + 12);
  await expect(edge).toHaveAttribute("aria-valuenow", "4");
  await edge.focus();
  await page.keyboard.press("End");
  await expect(edge).toHaveAttribute("aria-valuetext", /^Page 37, Yarrow Farm/);
});

test("let go outside the window, a drag gives the mouse back", async ({ page }) => {
  await open(page, "/preview/pagination?state=results");
  const edge = page.getByRole("slider", { name: "Turn to a page" });
  const box = (await edge.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + 12);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.6, -400, { steps: 4 });
  await page.mouse.up();
  const at = await edge.getAttribute("aria-valuenow");
  expect(await whatIsPressed(page, 20, 20)).not.toContain("moon-pg-lines");
  await expect(edge).toHaveAttribute("aria-valuenow", at!);
});
