import { expect, open, test } from "./watch";

test("where you stand turns on who you are held against", async ({ page }) => {
  await open(page, "/preview/beeswarm?state=pay");
  const words = page.locator(".moon-swarm-words");
  await expect(words).toHaveText("Of the 230 bakers, you are paid more than 41 in every 100. The middle is £25,275, which is £1,075 more.");
  await page.getByRole("button", { name: /^In the north/ }).click();
  await expect(words).toHaveText("Of the 69 bakers in the north, you are paid more than 65 in every 100. The middle is £22,950, which is £1,250 less.");
  await expect(page.locator(".moon-swarm-dot[data-out]")).toHaveCount(161);
  await page.getByRole("button", { name: /^Ten years or more/ }).click();
  await expect(words).toContainText("in the north with ten years or more behind them");
  await page.getByRole("button", { name: /^Everybody/ }).click();
  await expect(words).toContainText("Of the 230 bakers,");
});

test("the crowd parts as you go through it", async ({ page }) => {
  await open(page, "/preview/beeswarm?state=pay");
  await page.waitForTimeout(1200);
  const you = page.getByRole("slider", { name: "You" });
  const box = (await you.boundingBox())!;
  const stage = (await page.locator(".moon-swarm-stage").boundingBox())!;
  await page.mouse.move(box.x, box.y);
  await page.mouse.down();
  await page.mouse.move(stage.x + stage.width * 0.7, box.y, { steps: 8 });
  // nobody is under you
  const near = await page.locator(".moon-swarm-stage svg").evaluate((svg) => {
    const me = svg.querySelector(".moon-swarm-you")!;
    const at = (c: Element) => [Number(c.getAttribute("cx")), Number(c.getAttribute("cy")), Number(c.getAttribute("r"))] as const;
    const [x, y, r] = at(me);
    return [...svg.querySelectorAll(".moon-swarm-dot")].filter((c) => Math.hypot(at(c)[0] - x, at(c)[1] - y) < r + at(c)[2] - 2.5).length;
  });
  expect(near).toBe(0);
  await page.mouse.up();
  await expect(page.locator(".moon-swarm-words")).toContainText(/more than [789]\d in every 100/);
  await you.press("Home");
  await expect(page.locator(".moon-swarm-words")).toContainText("more than none.");
});
