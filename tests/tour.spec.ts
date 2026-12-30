import { expect, open, test } from "./watch";

test.use({ actionTimeout: 5000 });

test("it goes on when each thing is really done", async ({ page }) => {
  await open(page, "/preview/tour");
  const words = page.getByRole("dialog");
  await expect(words).toContainText("Start a note");
  // what the blue pointer does changes nothing
  await page.waitForTimeout(2200);
  await expect(page.getByRole("textbox", { name: "Name of the note" })).toHaveCount(0);
  await page.getByRole("button", { name: "New note", exact: true }).click();
  await expect(words).toContainText("Give it a name");
  await page.getByRole("textbox", { name: "Name of the note" }).fill("Dark covers");
  await expect(words).toContainText("Move it along");
  await expect(async () => {
    // the card may still be coming to its place, so it is looked for again each time
    const grip = (await page.getByRole("button", { name: /^Move Dark covers/ }).boundingBox({ timeout: 1000 }))!;
    const ready = (await page.locator("[data-column=ready]").boundingBox({ timeout: 1000 }))!;
    await page.mouse.move(grip.x + 14, grip.y + 20);
    await page.mouse.down();
    await page.mouse.move(ready.x + ready.width / 2, ready.y + ready.height / 2, { steps: 8 });
    await page.waitForTimeout(80);
    await page.mouse.up();
    await expect(words).toContainText("That’s all there is to it", { timeout: 2500 });
  }).toPass();
  // on a slow machine the words take their time to reach where they stand
  await words.getByRole("button", { name: "Done" }).click({ timeout: 25_000 });
  await expect(words).toBeHidden();
  await expect(page.getByRole("region", { name: "Ready" })).toContainText("Dark covers");
});

test("all of it by keyboard, and Escape leaves", async ({ page }) => {
  await open(page, "/preview/tour?state=page");
  await page.getByRole("button", { name: /Show me round/ }).focus();
  await page.keyboard.press("Enter");
  const words = page.getByRole("dialog");
  await expect(words).toContainText("Start a note");
  // the focus goes where the window goes
  await expect(page.getByRole("button", { name: "New note", exact: true })).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("textbox", { name: "Name of the note" })).toBeFocused();
  await page.keyboard.type("Dark covers");
  await page.keyboard.press("Enter");
  await expect(words).toContainText("Move it along");
  await page.getByRole("button", { name: /^Move Dark covers/ }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(words.getByRole("button", { name: "Done" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(words).toBeHidden();
});
