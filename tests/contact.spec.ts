import { expect, open, test } from "./watch";

test("contact: the hour you’d hear, whenever you write", async ({ page }) => {
  await open(page, "/preview/contact?state=day");
  const main = page.locator("main");
  const said = main.getByRole("status").first();
  await expect(said).toContainText("18:15");
  await expect(said).toContainText("From Tomas, if you write now.");
  const hand = main.getByRole("slider", { name: "When you write" });
  await hand.focus();
  for (let i = 0; i < 4; i++) await page.keyboard.press("ArrowRight");
  await expect(said).toContainText(/Tomorrow at 08:\d\d/);
  await main.getByRole("radio", { name: "Ring" }).click();
  await expect(said).toContainText("Somebody picks up in 4 minutes");
  await expect(main.getByRole("link", { name: "Ring us" })).toHaveAttribute("href", "tel:01174960000");
});

test("contact: sends it, and keeps it if it doesn’t go", async ({ page }) => {
  await open(page, "/preview/contact?state=night");
  const main = page.locator("main");
  await expect(main.getByRole("status").first()).toContainText("Monday at 09:35");
  await main.getByRole("button", { name: /^Send it/ }).click();
  await expect(main.getByLabel("Your email")).toBeFocused();
  await main.getByLabel("Your email").fill("name@example.com");
  await main.getByLabel("What is it about?").fill("A chair.");
  await main.getByRole("button", { name: "Send it, and hear by Monday, 09:35" }).click();
  await expect(main).toContainText("You’ll hear Monday at 09:35, at name@example.com.");
  await open(page, "/preview/contact?state=failed");
  await main.getByLabel("Your email").fill("name@example.com");
  await main.getByLabel("What is it about?").fill("A chair.");
  await main.getByRole("button", { name: /^Send it/ }).click();
  await expect(main.getByRole("alert")).toContainText("What you wrote is still here.");
  await expect(main.getByLabel("What is it about?")).toHaveValue("A chair.");
});
