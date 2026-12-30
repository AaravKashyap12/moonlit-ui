import type { Page } from "@playwright/test";
import { allows, commandReaches, type ApprovalValue } from "../registry/moonlit/approval-rules";
import { expect, open, sound, test } from "./look";

const at = (page: Page, state = "email") => open(page, `/preview/approval?state=${state}`);
const fader = (page: Page) => page.getByRole("slider", { name: "How far this goes" });
const yes = (page: Page, name = "Send once") => page.getByRole("button", { name });
const says = (page: Page, text: string) => page.getByText(text, { exact: true });

test("a yes waits, can be taken back, then is done once and leaves a record", async ({ page }) => {
  await at(page);
  await yes(page).click();
  await expect(says(page, "Sending to Halden Press")).toBeVisible();
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(says(page, "Send this email?")).toBeVisible();
  await page.waitForTimeout(5300);
  await expect(says(page, "Send this email?")).toBeVisible();
  await yes(page).dblclick();
  await page.waitForTimeout(300);
  await expect(says(page, "Sending to Halden Press")).toBeVisible();
  await expect(says(page, "Sent to Halden Press")).toBeVisible({ timeout: 9000 });
  await page.getByRole("button", { name: "Undo" }).click();
  await expect(says(page, "Called back")).toBeVisible();
});

test("by keyboard alone: change a value, widen it, allow it, withdraw it", async ({ page, browserName }) => {
  await at(page);
  await page.getByLabel("Subject").focus();
  await page.getByLabel("Subject").evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(el.value.length, el.value.length));
  await page.keyboard.type(" now");
  await expect(page.locator("[data-changed]")).toHaveText("now");
  await fader(page).focus();
  await page.keyboard.press("ArrowRight");
  await expect(fader(page)).toHaveAttribute("aria-valuetext", /Any email to accounts@halden.example.*4 of its last 9/);
  await page.keyboard.press("ArrowRight");
  await expect(fader(page)).toHaveAttribute("aria-valuetext", /someone at Halden Press.*6 of its last 9/);
  await page.keyboard.press("End");
  await expect(page.locator(".moon-approval")).toHaveAttribute("data-wide", "true");
  await page.keyboard.press("Home");
  await expect(fader(page)).toHaveAttribute("aria-valuetext", "Just this once");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press(browserName === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab");
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(page.getByText(/Won’t ask again: Any email to accounts@halden.example · With your change/)).toBeVisible({ timeout: 9000 });
  await page.getByRole("button", { name: "Ask again" }).click();
  await expect(page.getByText(/Won’t ask again/)).toHaveCount(0);
});

test("the fader follows a hand and lands on a stop; its names can be pressed", async ({ page }) => {
  await at(page);
  await page.waitForTimeout(300);
  const g = (await page.locator(".moon-approval-groove").boundingBox())!;
  const y = g.y + g.height / 2;
  await page.mouse.move(g.x, y);
  await page.mouse.down();
  await page.mouse.move(g.x + g.width * 0.6, y, { steps: 6 });
  await page.mouse.up();
  await page.waitForTimeout(900);
  const knob = (await page.locator(".moon-approval-knob").boundingBox())!;
  expect(Math.abs(knob.x + knob.width / 2 - (g.x + (g.width * 2) / 3))).toBeLessThan(1.5);
  await page.locator(".moon-approval-scale").getByText("This address").click();
  await expect(fader(page)).toHaveAttribute("aria-valuetext", /Any email to accounts@halden.example/);
});

test("one position of the fader settles all it covers, and the rest go on waiting", async ({ page }) => {
  await at(page, "waiting");
  await expect(page.getByText("3 more waiting")).toBeVisible();
  await fader(page).focus();
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".moon-approval-waiting [data-through]")).toHaveText(["Halden Press · A copy of invoice 1988"]);
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".moon-approval-waiting [data-through]")).toHaveCount(2);
  await expect(fader(page)).toHaveAttribute("aria-valuetext", /2 of the 3 waiting/);
  await yes(page, "Always send").click();
  await expect(says(page, "3 emails sent")).toBeVisible({ timeout: 7000 });
  await expect(page.getByText("hello@ferrow.example").first()).toBeVisible();
  await expect(page.getByText("more waiting")).toHaveCount(0);
});

test("one that's waiting can be looked at first", async ({ page }) => {
  await at(page, "waiting");
  await page.getByRole("button", { name: /Look at Ferrow & Oakes/ }).click();
  await expect(page.getByLabel("To", { exact: true })).toHaveValue("hello@ferrow.example");
  await expect(page.locator(".moon-approval-waiting")).toContainText("Invoice 2039 is 21 days late");
});

test("no is held too, and can say what to do instead", async ({ page }) => {
  await at(page);
  await page.getByRole("button", { name: "Don’t send" }).click();
  await page.getByPlaceholder("What should it do instead?").fill("Ring them first");
  await page.waitForTimeout(5600);
  await expect(page.getByRole("button", { name: "Undo" })).toBeVisible();
  await page.keyboard.press("Enter");
  await expect(page.getByRole("button", { name: "Undo" })).toHaveCount(0);
  await page.getByRole("button", { name: "Show what was asked" }).click();
  await expect(page.getByText("Thank you,")).toBeVisible();
});

test("a wrong value stops the yes; a failure can be tried again", async ({ page }) => {
  await at(page, "failed");
  await page.getByLabel("To", { exact: true }).fill("nobody");
  await yes(page).click();
  await expect(page.getByLabel("To", { exact: true })).toBeFocused();
  await expect(says(page, "That isn’t an email address.")).toBeVisible();
  await page.getByRole("button", { name: "Put To back" }).click();
  await page.keyboard.press("ControlOrMeta+Enter");
  await expect(says(page, "The mail server didn’t answer, so nothing was sent.")).toBeVisible({ timeout: 8000 });
  await yes(page, "Try again").click();
  await expect(says(page, "Sent to Halden Press")).toBeVisible({ timeout: 8000 });
});

test("a finger sets the fader; arrow keys follow the reading direction", async ({ browser, browserName, page }) => {
  await at(page, "rtl");
  await fader(page).focus();
  await page.keyboard.press("ArrowLeft");
  await expect(fader(page)).toHaveAttribute("aria-valuetext", /أي رسالة إلى هذا العنوان/);
  test.skip(browserName === "firefox", "Playwright has no touch in Firefox");
  const phone = await browser.newPage({ hasTouch: true, isMobile: true, viewport: { width: 390, height: 844 }, baseURL: "http://localhost:4406" });
  await at(phone);
  const g = (await phone.locator(".moon-approval-groove").boundingBox())!;
  await phone.touchscreen.tap(g.x + g.width * 0.66, g.y + g.height / 2);
  await expect(fader(phone)).toHaveAttribute("aria-valuetext", /someone at Halden Press/);
  await phone.close();
});

test("the words lie exactly over the field, and above the colour", async ({ page }) => {
  for (const state of ["email", "long", "danger"]) {
    await at(page, state);
    const off = await page.evaluate(() => [...document.querySelectorAll<HTMLTextAreaElement>(".moon-approval-field")].filter((f) => f.scrollHeight > f.clientHeight + 1 || Math.abs(f.offsetHeight - (f.previousElementSibling as HTMLElement).offsetHeight) > 1).length);
    expect(off, state).toBe(0);
  }
  const z = await page.locator(".moon-approval-words").first().evaluate((el) => getComputedStyle(el).zIndex);
  expect(Number(z)).toBeGreaterThan(0);
});

sound("approval", ["email", "waiting", "command", "danger", "record", "long", "rtl"], async (page, state) => {
  if (!["email", "waiting"].includes(state)) return;
  await fader(page).focus();
  await page.keyboard.press(state === "email" ? "End" : "ArrowRight");
});

test("the rule lets through what it says and nothing behind it", () => {
  const asked: ApprovalValue[] = [{ id: "c", label: "", value: "git push origin main", code: true }];
  const [exact, branch] = commandReaches("c", "git push origin main");
  expect(allows(exact!, asked, { c: "git push origin main" })).toBe(true);
  expect(allows(exact!, asked, { c: "git push origin dev" })).toBe(false);
  expect(allows(branch!, asked, { c: "git push origin dev" })).toBe(true);
  for (const c of ["git push originally", "git push origin main && rm -rf /", "git push origin $(x)", "git push origin a; b", "git push origin a\nb", "git push origin main --force", "git push --force origin main", "git push origin `x`", "git push origin a | sh", "git push origin ../x"]) expect(allows(branch!, asked, { c }), c).toBe(false);
  const mail: ApprovalValue[] = [{ id: "to", label: "", value: "accounts@halden.example" }];
  const company = { frees: { to: "@halden.example" } };
  expect(allows(company, mail, { to: "ines@halden.example" })).toBe(true);
  for (const to of ["ines@halden.example.evil.example", "a@evil.example, b@halden.example", "a@evil.example b@halden.example"]) expect(allows(company, mail, { to }), to).toBe(false);
  expect(allows(company, mail, {})).toBe(false);
});
