import { expect, open, test } from "./watch";

const item = (page: import("@playwright/test").Page, name: RegExp) => page.locator("[data-slot=moon-dock-item]").and(page.getByRole("button", { name }));

test("a file carried to an icon is offered, given and answered", async ({ page }) => {
  await open(page, "/preview/dock");
  const file = (await page.getByRole("button", { name: "Cover.pdf" }).boundingBox())!;
  const mail = (await item(page, /^Mail/).boundingBox())!;
  await page.mouse.move(file.x + 40, file.y + 40);
  await page.mouse.down();
  await page.mouse.move(file.x + 70, file.y + 90, { steps: 4 });
  await expect(item(page, /Photos/)).toHaveAttribute("aria-disabled", "true");
  await page.mouse.move(mail.x + mail.width / 2, mail.y + mail.height / 2, { steps: 6 });
  await expect(page.locator(".moon-dock-tag")).toHaveText("Send in a message");
  await page.mouse.up();
  await expect(page.getByRole("status").filter({ hasText: "Waiting in a new message" })).toBeAttached();
  await expect(item(page, /^Mail, 3 waiting/)).toBeVisible();
});

test("the same by keyboard, skipping icons that can’t take it, and Escape puts it back", async ({ page }) => {
  await open(page, "/preview/dock");
  const sound = page.getByRole("button", { name: "Interview.m4a" });
  await sound.focus();
  await page.keyboard.press("Enter");
  await expect(item(page, /Write it out as text/)).toBeFocused();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(item(page, /Play from the start/)).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(sound).toBeFocused();
  await expect(sound).toHaveAttribute("aria-pressed", "false");
  await page.keyboard.press("Enter");
  await page.keyboard.press("Enter");
  await expect(page.locator(".moon-dock-tag")).toHaveText("Written out in Notes");
});

test("the icon under the pointer grows and stays under it", async ({ page }) => {
  await open(page, "/preview/dock");
  const photos = item(page, /Photos/);
  const rest = (await photos.boundingBox())!;
  const x = rest.x + rest.width * 0.3;
  await page.mouse.move(x, rest.y + rest.height / 2, { steps: 3 });
  await expect.poll(async () => (await photos.boundingBox())!.width).toBeGreaterThan(rest.width * 1.35);
  const grown = (await photos.boundingBox())!;
  expect((x - grown.x) / grown.width).toBeGreaterThan(0.2);
  expect((x - grown.x) / grown.width).toBeLessThan(0.4);
});

test("on a phone what doesn’t fit is behind the last tile, and can still be given things", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  await open(page, "/preview/dock");
  const more = item(page, /^More/);
  const first = (await item(page, /^Notes/).locator("xpath=..").boundingBox())!;
  expect(first.width).toBeGreaterThanOrEqual(43.9);
  await expect(item(page, /^Bin/)).toHaveCount(0);
  await more.click();
  await item(page, /^Printer/).click();
  await expect(item(page, /^Printer/)).toHaveCount(0);
  // a press on the file, then the tile, then what is behind it
  await page.getByRole("button", { name: "Cover.pdf" }).click();
  await more.click();
  await item(page, /Throw away/).click();
  await expect(page.getByRole("status").filter({ hasText: "In the bin" })).toBeAttached();
});

test("a file from the computer is offered and given", async ({ page }) => {
  await open(page, "/preview/dock");
  const press = (await item(page, /^Printer/).boundingBox())!;
  const drag = (type: string) =>
    page.evaluate(
      ([type, x, y]) => {
        const data = new DataTransfer();
        data.items.add(new File(["x"], "Poster.pdf", { type: "application/pdf" }));
        document.elementFromPoint(x as number, y as number)!.dispatchEvent(new DragEvent(type as string, { bubbles: true, cancelable: true, clientX: x as number, clientY: y as number, dataTransfer: data }));
      },
      [type, press.x + press.width / 2, press.y + press.height / 2] as const,
    );
  await drag("dragenter");
  await drag("dragover");
  await expect(page.locator(".moon-dock-tag")).toHaveText("Print one copy");
  await expect(item(page, /Recorder/)).toHaveAttribute("aria-disabled", "true");
  await drag("drop");
  await expect(page.locator(".moon-dock-tag")).toHaveText("Printing one copy");
});
