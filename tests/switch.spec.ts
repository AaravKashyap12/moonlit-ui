import { expect, open, test } from "./watch";

test("a switch turns off", async ({ page }) => {
  await open(page, "/preview/switch?state=settings");
  const remind = page.getByRole("switch", { name: /Payment reminders/ });
  await remind.click();
  await expect(remind).not.toBeChecked();
});
