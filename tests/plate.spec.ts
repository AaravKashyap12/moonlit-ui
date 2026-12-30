import { expect, open, test } from "./watch";

test("the names stand clear of one another, no two lines cross, and one note is open at a time", async ({ page }) => {
  await open(page, "/preview/plate");
  await expect(page.getByText(/For fingers in the dark/)).toBeVisible();
  await page.getByRole("button", { name: "Foot" }).click();
  await expect(page.getByText(/For fingers in the dark/)).toBeHidden();
  await expect(page.getByText(/Wide and heavy/)).toBeVisible();
  await page.waitForTimeout(900);
  const { over, crossed } = await page.evaluate(() => {
    const b = [...document.querySelectorAll(".moon-plate-names > li")].map((el) => el.getBoundingClientRect());
    let over = 0;
    b.forEach((p, i) => b.slice(i + 1).forEach((q) => { if (p.left < q.right && q.left < p.right && p.top < q.bottom - 1 && q.top < p.bottom - 1) over++; }));
    const lines = [...document.querySelectorAll(".moon-plate-lines g > path:last-of-type")].map((p) => p.getAttribute("d")!.match(/[-\d.]+/g)!.map(Number));
    const turn = (ax: number, ay: number, bx: number, by: number, cx: number, cy: number) => (bx - ax) * (cy - ay) - (by - ay) * (cx - ax);
    let crossed = 0;
    lines.forEach((p, i) => lines.slice(i + 1).forEach((q) => {
      const [a, c] = [p, q];
      if (turn(a[0], a[1], a[2], a[3], c[0], c[1]) * turn(a[0], a[1], a[2], a[3], c[2], c[3]) < 0 && turn(c[0], c[1], c[2], c[3], a[0], a[1]) * turn(c[0], c[1], c[2], c[3], a[2], a[3]) < 0) crossed++;
    }));
    return { over, crossed };
  });
  expect({ over, crossed }).toEqual({ over: 0, crossed: 0 });
});

test("on a phone it is a numbered list", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 900 });
  await open(page, "/preview/plate?state=lemon");
  await expect(page.getByRole("listitem")).toHaveCount(4);
  await page.locator(".moon-plate-spot").nth(1).click();
  await expect(page.getByRole("button", { name: "Pith" })).toHaveAttribute("aria-expanded", "true");
});
