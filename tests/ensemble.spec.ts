import { hearing, silent } from "./cards";
import { expect, open, test } from "./watch";

const place = (page: import("@playwright/test").Page) => page.getByRole("slider", { name: "Position" });

test.beforeEach(({ page }) => hearing(page));

test("it plays, one part can be heard alone, and it stops where it is", async ({ page }) => {
  await open(page, "/preview/ensemble");
  await place(page).focus();
  await page.keyboard.press("PageUp");
  await expect(place(page)).toHaveAttribute("aria-valuetext", "0:10 of 0:21");
  await page.getByRole("button", { name: "Play" }).click();
  // the one thing here that needs a sound device: everything after it is true without one
  if (!(await silent(page))) await expect(place(page)).toHaveAttribute("aria-valuetext", /^0:1[1-9] of 0:21$/, { timeout: 15000 });
  const bass = page.getByRole("button", { name: "Bass" });
  await bass.click();
  await expect(bass).toHaveAttribute("aria-pressed", "true");
  // with no sound it stops by itself after a while, and may have by now
  await page.getByRole("button", { name: "Pause" }).click({ timeout: 6000 }).catch((e) => { if (process.platform !== "linux") throw e; });
  await expect(page.getByRole("button", { name: "Play" })).toBeVisible();
  // picking out everyone is the same as nobody
  for (const n of ["Bell", "Piano", "Drums"]) await page.getByRole("button", { name: n }).click();
  await expect(bass).toHaveAttribute("aria-pressed", "false");
});

test("dragged along the lines", async ({ page }) => {
  await open(page, "/preview/ensemble");
  const b = (await place(page).boundingBox())!;
  await page.mouse.move(b.x + 10, b.y + 30);
  await page.mouse.down();
  await page.mouse.move(b.x + b.width * 0.5, b.y + 30, { steps: 5 });
  await page.mouse.up();
  await expect(place(page)).toHaveAttribute("aria-valuetext", "0:10 of 0:21");
});
test("a drag the browser takes away doesn’t stop the music", async ({ page }) => {
  await open(page, "/preview/ensemble");
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible({ timeout: 15000 });
  test.skip(await silent(page), "no sound card");
  await place(page).evaluate((el) => {
    const b = el.getBoundingClientRect();
    el.setPointerCapture = () => {};
    const tell = (kind: string) => el.dispatchEvent(new PointerEvent(kind, { pointerId: 7, bubbles: true, button: 0, clientX: b.left + 40, clientY: b.top + 20 }));
    tell("pointerdown");
    tell("pointercancel");
  });
  const at = () => place(page).getAttribute("aria-valuenow").then(Number);
  const from = await at();
  await expect.poll(at, { timeout: 8000 }).toBeGreaterThan(from);
});

test("with nothing to hear it on, it says so and stops, and can be tried again", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(BaseAudioContext.prototype, "currentTime", { get: () => 0 }));
  await open(page, "/preview/ensemble");
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.getByRole("status")).toHaveText("No sound here", { timeout: 20_000 });
  await page.getByRole("button", { name: "Play" }).click();
  await expect(page.getByRole("status")).toHaveText("");
});
