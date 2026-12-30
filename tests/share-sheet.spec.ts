import { expect, open, test } from "./watch";

test.use({ actionTimeout: 5000 });

test("tags come off, the line says so, and only the rest is sent", async ({ page }) => {
  await open(page, "/preview/share-sheet?state=page");
  const share = page.getByRole("button", { name: "Share Moonrise.png" });
  // by keyboard: Safari gives a button that is clicked no focus, so there would be none to give back
  await share.focus();
  await page.keyboard.press("Enter");
  const sheet = page.getByRole("dialog", { name: "Moonrise.png" });
  await expect(sheet.getByRole("button", { name: "Choose who it goes to" })).toBeDisabled();
  await sheet.getByRole("switch", { name: "Place: The old pier" }).click();
  await expect(sheet.getByRole("switch", { name: "Place: The old pier" })).not.toBeChecked();
  await sheet.getByText("Priya", { exact: true }).click();
  await expect(sheet.getByRole("status")).toHaveText("Priya will see the picture, the time, the camera and your name.");
  await sheet.getByRole("button", { name: "Send to Priya" }).click();
  await expect(sheet.getByRole("status")).toHaveText("Sent to Priya. The place stayed here.");
  await expect(sheet).toBeHidden({ timeout: 5000 });
  await expect(share).toBeFocused();
});

test("for a link that anyone can open, the private ones come off by themselves", async ({ page }) => {
  await open(page, "/preview/share-sheet");
  const sheet = page.getByRole("dialog");
  await sheet.getByRole("radio", { name: "Priya" }).focus();
  await page.keyboard.press("Space");
  await expect(sheet.getByRole("switch", { checked: true })).toHaveCount(4);
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight");
  await expect(sheet.getByRole("radio", { name: "Anyone with the link" })).toBeChecked();
  await expect(sheet.getByRole("switch", { checked: true })).toHaveCount(1);
  await expect(sheet.getByRole("status")).toHaveText("Anyone with the link will see the picture and the time.");
  // what the reader says holds, whoever it goes to
  await sheet.getByRole("switch", { name: /^Name/ }).click();
  await sheet.getByRole("switch", { name: /^Time/ }).click();
  await sheet.getByText("Tom", { exact: true }).click();
  await expect(sheet.getByRole("switch", { name: /^Time/ })).not.toBeChecked();
  await expect(sheet.getByRole("switch", { checked: true })).toHaveCount(3);
});

test("if it fails it says nothing was sent, and can be tried again", async ({ page }) => {
  await open(page, "/preview/share-sheet?state=failed");
  const sheet = page.getByRole("dialog");
  await sheet.getByText("Kofi", { exact: true }).click();
  await sheet.getByRole("button", { name: "Send to Kofi" }).click();
  await expect(sheet.getByRole("status")).toHaveText("It did not go. Nothing was sent.");
  await sheet.getByRole("button", { name: "Try again: send to Kofi" }).click();
  await expect(sheet.getByRole("status")).toHaveText("Sent to Kofi.");
});
