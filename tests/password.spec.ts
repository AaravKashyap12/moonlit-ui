import { makePassword, worthOf } from "../registry/moonlit/password-worth";
import { expect, open, test } from "./watch";

test("says why it is weak without printing it while it is hidden", async ({ page }) => {
  await open(page, "/preview/password?state=empty");
  const field = page.locator("#choose");
  await field.pressSequentially("Password1987!");
  const why = page.locator(".moon-password-why");
  await expect(why).toHaveText("Guessed at once. The first 8 are one of the first things tried.");
  await expect(page.locator(".moon-password")).not.toContainText("Password1987");
  await expect(page.locator(".moon-password-strip")).not.toContainText("1987");
  await expect(page.locator(".moon-password-foot")).toContainText("13 characters, 3 things to guess");
  await page.getByRole("button", { name: "Show the password" }).click();
  await expect(field).toHaveAttribute("type", "text");
  await expect(why).toContainText("“Password” is one of the first things tried.");
  await expect(field).toBeFocused();
  await field.fill("quillmara90");
  await expect(why).toContainText("in your own details");
});

test("makes one that is strong enough, and different each time", async ({ page }) => {
  await open(page, "/preview/password?state=empty");
  const make = page.getByRole("button", { name: "Make one for me" });
  await make.click();
  const field = page.locator("#choose");
  const first = await field.inputValue();
  expect(first).toMatch(/^[a-z]+(-[a-z]+){4}$/);
  await expect(page.locator(".moon-password")).toHaveAttribute("data-state", "enough");
  await make.click();
  await expect(field).not.toHaveValue(first);
  // and it is an ordinary field, that a form can send
  expect(await field.evaluate((el) => (el as HTMLInputElement).name)).toBe("password");
});

test("makes hundreds, and none of them short of its own mark", () => {
  const own = ["Quill", "mara@quill.example", "winter"];
  for (let i = 0; i < 400; i++) {
    const made = makePassword(13.5, "-", own);
    expect(worthOf(made, { own }).digits, made).toBeGreaterThanOrEqual(13.5);
  }
});

test("for signing in it is a plain field with an eye", async ({ page }) => {
  await open(page, "/preview/password?state=signin");
  const field = page.locator("#password");
  await expect(field).toHaveAttribute("type", "password");
  await expect(field).toHaveAttribute("autocomplete", "current-password");
  await expect(page.locator(".moon-password-strip")).toHaveCount(0);
  await page.getByRole("button", { name: "Show the password" }).click();
  await expect(field).toHaveAttribute("type", "text");
});

test("knows an ordinary word, with a number after it", async ({ page }) => {
  await open(page, "/preview/password?state=empty");
  const field = page.locator("#choose");
  const box = page.locator(".moon-password");
  for (const word of ["moonlight1", "Moonlight!", "m00nlight", "umbrellas7", "walking99", "butterfly2026", "kitchentable", "siobhan99", "worcestershire1"]) {
    await field.fill(word);
    await expect(box, word).toHaveAttribute("data-state", /little|some/);
  }
  // letters it can make nothing of, but that could be somebody's name
  await field.fill("Tzivoluqem-Wokazibu");
  await expect(page.locator(".moon-password-why")).toContainText("is a name or a word");
  await field.fill("x9$Kq2!mWz7Lp");
  await expect(box).toHaveAttribute("data-state", "enough");
  await expect(page.locator(".moon-password-why")).toContainText("No word, name or pattern in it.");
});
