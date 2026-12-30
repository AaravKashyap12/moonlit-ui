import { expect, open, test } from "./watch";

test("the longer box is said by its label, its hint and its error, as the short one is", async ({ page }) => {
  await open(page, "/preview/field?state=message");
  const box = page.getByRole("textbox", { name: "What should the printer know?" });
  await expect(box).toHaveJSProperty("tagName", "TEXTAREA");
  await expect(box).toHaveAccessibleDescription(/It grows as you write/);
  // a press on the label goes to the box
  await page.getByText("What should the printer know?").click();
  await expect(box).toBeFocused();
  // Enter is a new line in it, and sends nothing
  await box.press("Enter");
  await box.pressSequentially("Thank you.");
  await expect(box).toHaveValue(/\nThank you\./);
  await box.fill("");
  await page.getByRole("button", { name: "Send it" }).click();
  await expect(box).toHaveAttribute("aria-invalid", "true");
  await expect(box).toHaveAccessibleDescription(/Write a line or two first\./);
  await expect(box).toBeFocused();
});
