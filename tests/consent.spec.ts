import { expect, open, test } from "./watch";

test.use({ actionTimeout: 5000 });

test("both answers are the same size, and no tells nobody", async ({ page }) => {
  await open(page, "/preview/consent");
  const ask = page.getByRole("dialog", { name: "Who hears about this visit?" });
  await expect(ask).toContainText("Nothing is sent or kept until you choose");
  await expect(ask.getByRole("list", { name: "Would be told" }).getByRole("listitem")).toHaveCount(5);
  const no = ask.getByRole("button", { name: "Tell nobody" });
  const yes = ask.getByRole("button", { name: "Tell them all" });
  const [a, b] = [(await no.boundingBox())!, (await yes.boundingBox())!];
  expect(Math.abs(a.width - b.width)).toBeLessThan(1);
  expect(a.height).toBe(b.height);
  await no.click();
  await expect(ask).toContainText("Nobody will be told");
  await expect(page.getByRole("button", { name: "Nobody was told" })).toBeVisible();
});

test("one kind by keyboard, and it is remembered when opened again", async ({ page }) => {
  await open(page, "/preview/consent");
  const ask = page.getByRole("dialog", { name: "Who hears about this visit?" });
  await ask.getByRole("switch", { name: /Counting visits/ }).focus();
  await page.keyboard.press("Space");
  await expect(ask).toContainText("1 of 5 will be told");
  await expect(page.locator(".moon-consent-end[data-on=yes]")).toHaveText("Tallyfield");
  await ask.getByRole("button", { name: "Only what I chose" }).focus();
  await page.keyboard.press("Enter");
  const again = page.getByRole("button", { name: "1 told about this visit" });
  await again.click();
  await expect(ask.getByRole("switch", { name: /Counting visits/ })).toBeChecked();
  await expect(ask.getByRole("switch", { name: /Adverts/ })).not.toBeChecked();
});
