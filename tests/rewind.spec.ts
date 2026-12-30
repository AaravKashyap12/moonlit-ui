import { rewindTo, type RewindEvent } from "../registry/moonlit/rewind-rules";
import { expect, open, sound, test } from "./look";

test("newest first, and what can't be undone is never among what is", () => {
  const e = (id: string, at: number, can: RewindEvent["can"]): RewindEvent => ({ id, agent: "a", label: id, at, can });
  const all = [e("a", 1, "undo"), e("b", 2, "never"), e("c", 3, "mark"), e("d", 4, "undo"), e("e", 5, "none")];
  const { undone, stays, kept } = rewindTo(all, 2);
  expect(undone.map((x) => x.id)).toEqual(["d", "c"]);
  expect(stays.map((x) => x.id)).toEqual(["c", "b"]);
  expect(kept.map((x) => x.id)).toEqual(["a"]);
});

test("pulled back by hand: it says what goes, what stays, and does it", async ({ page }) => {
  await open(page, "/preview/rewind");
  const main = page.locator("main");
  const field = (await main.locator(".moon-rewind-field").boundingBox())!;
  const line = main.getByRole("slider", { name: "Go back to" });
  await expect(line).toHaveAttribute("aria-valuetext", "Now");
  await page.mouse.move(field.x + field.width - 6, field.y - 14);
  await page.mouse.down();
  await page.mouse.move(field.x + field.width * 0.62, field.y + 40, { steps: 8 });
  await page.mouse.up();
  await expect(main.getByRole("heading", { name: "Can’t be undone, 2" })).toBeVisible();
  await expect(main.getByText("It was delivered at 14:19")).toBeVisible();
  await expect(main.getByText("Ines has already opened the ledger")).toBeVisible();
  await main.getByRole("button", { name: "Go back to 14:14" }).click();
  await expect(main.getByText("Back at 14:14")).toBeVisible({ timeout: 4000 });
});

test("by keyboard, from one thing to the next, in either direction", async ({ page }) => {
  await open(page, "/preview/rewind");
  const line = page.getByRole("slider");
  await line.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(line).toHaveAttribute("aria-valuetext", "14:20. Puts back 1");
  await page.keyboard.press("ArrowLeft");
  await expect(line).toHaveAttribute("aria-valuetext", "14:19. Puts back 1, and 1 can’t be undone");
  await page.keyboard.press("Escape");
  await expect(line).toHaveAttribute("aria-valuetext", "Now");
  await open(page, "/preview/rewind?state=rtl");
  await page.getByRole("slider").focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.getByRole("slider")).toHaveAttribute("aria-valuetext", /14:00/);
});

sound("rewind", ["now", "back", "one", "long", "rtl"]);
