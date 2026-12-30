import { expect, open, test } from "./watch";

test("logo row: who is about your size, and nobody", async ({ page }) => {
  await open(page, "/preview/logo-row?state=small");
  const main = page.locator("main");
  await expect(main.getByRole("status")).toHaveText("Four of them are about your size");
  await expect(main).toContainText("Ostrum, 14 people. They use it for quotes, and chasing them, since 2023.");
  await main.getByRole("button", { name: "Port of Aske" }).click();
  await expect(main).toContainText("Port of Aske, 2,400 people. They use it for handing over between shifts");
  const size = main.getByRole("slider", { name: "How many you are" });
  await size.focus();
  await page.keyboard.press("End");
  await expect(size).toHaveAttribute("aria-valuetext", /^10,000 people\. Lumen Rail about your size/);
  await open(page, "/preview/logo-row?state=none");
  await expect(main.getByRole("status")).toHaveText("Nobody your size yet");
});
