import { expect, open, test } from "./watch";

test("on five, it says that six cost less, and makes it six", async ({ page }) => {
  await open(page, "/preview/quantity?state=five");
  const says = page.getByRole("status");
  const n = page.getByRole("spinbutton", { name: "Jars of honey" });
  await expect(says).toHaveText("6 cost less than 5, by £0.60");
  await expect(n).toHaveAttribute("aria-valuetext", "5 jars, £21.00");
  // five is dearer than six, and eleven than twelve
  await expect(page.locator(".moon-quantity-bars [data-hollow] em")).toHaveText(["5", "11"]);
  await page.getByRole("button", { name: "Make it 6" }).click();
  await expect(n).toHaveValue("6");
  await expect(says).toHaveText("Six more and each is £2.95");
});

test("resting on a bar looks, pressing takes", async ({ page }) => {
  await open(page, "/preview/quantity?state=one");
  await expect(page.getByRole("status")).toHaveText("Five more and each is £3.40");
  const bar = page.locator(".moon-quantity-bars > span").nth(11);
  await bar.hover();
  await expect(page.locator(".moon-quantity-total")).toContainText("£35.40");
  await expect(page.getByRole("spinbutton")).toHaveAttribute("aria-valuenow", "1");
  await bar.click();
  await expect(page.getByRole("spinbutton")).toHaveAttribute("aria-valuenow", "12");
});

test("typed, stepped, and never more than there are", async ({ page }) => {
  await open(page, "/preview/quantity?state=few");
  const n = page.getByRole("spinbutton");
  await page.getByRole("button", { name: "One more" }).click();
  await expect(n).toHaveValue("8");
  await expect(page.getByRole("button", { name: "One more" })).toBeDisabled();
  await expect(page.getByRole("status")).toHaveText("That is all there are");
  await n.fill("300");
  await n.press("Enter");
  await expect(n).toHaveValue("8");
  await n.press("Home");
  await expect(n).toHaveValue("1");
});

test("the bars are as tall as what they stand for", async ({ page }) => {
  await open(page, "/preview/quantity?state=one");
  const tall = await page.locator(".moon-quantity-bars i").evaluateAll((all) => all.map((i) => i.getBoundingClientRect().height));
  const comes = [4.2, 8.4, 12.6, 16.8, 21, 20.4, 23.8, 27.2, 30.6, 34, 37.4, 35.4, 38.35, 41.3];
  expect(tall).toHaveLength(comes.length);
  tall.forEach((h, i) => expect(Math.abs(h / tall[13] - comes[i] / 41.3)).toBeLessThan(0.02));
});
