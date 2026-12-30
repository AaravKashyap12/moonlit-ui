import { expect, open, test } from "./watch";

const turned = (page: import("@playwright/test").Page) => page.getByRole("slider", { name: "Volume" });

test("a dial turns from where it was taken hold of, and by keyboard", async ({ page }) => {
  await open(page, "/preview/dial?state=volume");
  const dial = turned(page);
  await dial.focus();
  await page.keyboard.press("ArrowRight");
  await expect(dial).toHaveAttribute("aria-valuenow", "41");
  await page.keyboard.press("Shift+ArrowUp");
  await expect(dial).toHaveAttribute("aria-valuenow", "51");
  await page.keyboard.press("Home");
  await expect(dial).toHaveAttribute("aria-valuenow", "0");
  await page.keyboard.press("ArrowLeft");
  await expect(dial, "it stops at the end").toHaveAttribute("aria-valuenow", "0");
  await page.waitForTimeout(700);
  // taken hold of at the top, nowhere near its mark, it doesn't jump there
  const b = (await dial.boundingBox())!;
  const at = (deg: number) => [b.x + b.width / 2 + Math.sin((deg * Math.PI) / 180) * b.width * 0.34, b.y + b.height / 2 - Math.cos((deg * Math.PI) / 180) * b.width * 0.34] as const;
  await page.mouse.move(...at(0));
  await page.mouse.down();
  await expect(dial).toHaveAttribute("aria-valuenow", "0");
  for (let d = 3; d <= 90; d += 3) await page.mouse.move(...at(d));
  await page.waitForTimeout(120);
  await page.mouse.up();
  // a quarter turn of a 270 degree sweep
  expect(Number(await dial.getAttribute("aria-valuenow"))).toBeGreaterThanOrEqual(31);
  expect(Number(await dial.getAttribute("aria-valuenow"))).toBeLessThanOrEqual(35);
});

test("a disabled dial can't be turned", async ({ page }) => {
  await open(page, "/preview/dial?state=disabled");
  const dial = turned(page);
  const b = (await dial.boundingBox())!;
  await page.mouse.move(b.x + b.width / 2, b.y + 20);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width - 20, b.y + b.height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(dial).toHaveAttribute("aria-valuenow", "40");
});
