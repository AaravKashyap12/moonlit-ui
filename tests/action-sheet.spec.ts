import { expect, open, still, test } from "./watch";

test.use({ actionTimeout: 5000 });

test("each action says what it would do before it is done", async ({ page }) => {
  await open(page, "/preview/action-sheet?state=page");
  const more = page.getByRole("button", { name: "More, for Moonrise.png" });
  await more.click();
  const sheet = page.getByRole("dialog", { name: "Moonrise.png" });
  await sheet.getByRole("button", { name: "Send to the group" }).hover();
  await expect(sheet).toContainText("Priya, Tom and Kofi will see it");
  await expect(sheet).toContainText("Can be undone for a minute");
  await sheet.getByRole("button", { name: "Delete for good" }).hover();
  await expect(sheet).toContainText("Can’t be undone");
  await expect(page.getByText("Tuesday, from the coast road")).toBeAttached();
  await sheet.getByRole("button", { name: "Hide from the album" }).click();
  await expect(sheet).toBeHidden();
  await expect(page.getByRole("status").filter({ hasText: "Hidden" })).toBeVisible();
});

test("by keyboard, and leaving changes nothing", async ({ page }) => {
  await open(page, "/preview/action-sheet?state=page");
  const more = page.getByRole("button", { name: "More, for Moonrise.png" });
  await more.focus();
  await page.keyboard.press("Enter");
  const sheet = page.getByRole("dialog", { name: "Moonrise.png" });
  await expect(sheet).toContainText("4.1 MB, taken on Tuesday");
  await expect(sheet).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await expect(sheet).toContainText("Can be undone for a minute");
  await page.keyboard.press("ArrowDown");
  await expect(sheet).toContainText("In place of the one with the pier");
  await page.keyboard.press("Escape");
  await expect(sheet).toBeHidden();
  await expect(more).toBeFocused();
  await expect(page.getByText("Tuesday, from the coast road")).toBeVisible();
});

test("a finger slides to the one it wants, and off the list does nothing", async ({ page }) => {
  await open(page, "/preview/action-sheet?state=page");
  const more = page.getByRole("button", { name: "More, for Moonrise.png" });
  const slide = async (to: string | null) => {
    await more.click();
    const sheet = page.getByRole("dialog");
    await expect(sheet).toBeVisible();
    // it comes up from below, and until it is there and lies still a finger would miss
    const first = sheet.getByRole("button", { name: "Send to the group" });
    await expect(first).toBeInViewport({ ratio: 1 });
    await still(first);
    const from = (await first.boundingBox())!;
    const end = to ? (await sheet.getByRole("button", { name: to }).boundingBox())! : { x: from.x, y: from.y - 200, width: from.width, height: 20 };
    await page.evaluate(
      ([x, y0, y1]) => {
        const el = document.elementFromPoint(x, y0)!;
        const send = (type: string, y: number) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, pointerId: 5, pointerType: "touch", clientX: x, clientY: y, isPrimary: true }));
        send("pointerdown", y0);
        send("pointermove", (y0 + y1) / 2);
        send("pointermove", y1);
        send("pointerup", y1);
      },
      [from.x + from.width / 2, from.y + 20, end.y + end.height / 2] as const,
    );
    return sheet;
  };
  const sheet = await slide(null);
  await expect(sheet).toBeVisible();
  await sheet.getByRole("button", { name: "Cancel" }).click();
  await expect(sheet).toBeHidden();
  await slide("Make a copy");
  await expect(page.getByRole("status").filter({ hasText: "Copied" })).toBeVisible();
});
