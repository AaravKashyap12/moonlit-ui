import { expect, open, sound, test } from "./look";

const at = (page: Parameters<typeof open>[0], state = "ask") => open(page, `/preview/prompt?state=${state}`);

test("words switch on the tool they need; a hand on the switch wins", async ({ page }) => {
  await at(page);
  const box = page.getByLabel("Ask a question");
  const search = page.getByRole("button", { name: "Search" });
  await box.fill("What’s the lat");
  await expect(search).toHaveAttribute("aria-pressed", "false");
  // a thing that belongs to today isn't a question about today
  await box.fill("Where is today’s paper, and today's post? What’s the lat");
  await expect(search).toHaveAttribute("aria-pressed", "false");
  await box.pressSequentially("est on paper?");
  await expect(search).toHaveAttribute("aria-pressed", "true");
  await expect(search).toHaveAttribute("aria-description", "On because of “latest”");
  await expect(page.locator(".moon-prompt-cue[data-on]")).toHaveText("latest");
  await search.click();
  await box.pressSequentially(" And today?");
  await expect(search).toHaveAttribute("aria-pressed", "false");
  await expect(page.locator(".moon-prompt-cue[data-on]")).toHaveCount(0);
  await page.getByRole("button", { name: "Draw" }).click();
  await box.press("Enter");
  await expect(page.getByText("Sent to Quick, with Draw.")).toBeVisible();
  await expect(box).toHaveValue("");
  await expect(box).toBeFocused();
  // the next question starts afresh
  await box.fill("today");
  await expect(search).toHaveAttribute("aria-pressed", "true");
});

test("pointing at a switch leaves only its own words lit", async ({ page }) => {
  await at(page, "lit");
  await expect(page.locator(".moon-prompt-cue[data-on]")).toHaveText(["Compare", "today", "query"]);
  await page.getByRole("button", { name: "Code" }).hover();
  await expect(page.locator(".moon-prompt-cue:not([data-dim])")).toHaveText(["query"]);
});

test("a model can be chosen by keyboard, and long pasted text becomes a file", async ({ page }) => {
  await at(page);
  await page.getByRole("combobox", { name: "Model" }).focus();
  await page.keyboard.press("Enter");
  // the list takes the keyboard a moment after it opens
  await expect(page.getByRole("option", { name: /^Quick/ })).toBeFocused();
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("combobox", { name: "Model" })).toHaveText("Careful");
  await page.getByLabel("Ask a question").evaluate((el) => {
    const data = new DataTransfer();
    data.setData("text/plain", "a line of text\n".repeat(200));
    const event = new ClipboardEvent("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(event, "clipboardData", { value: data });
    el.dispatchEvent(event);
  });
  await expect(page.getByText("Pasted text, 201 lines")).toBeVisible();
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByText("Sent to Careful.")).toBeVisible();
});

test("a send that fails keeps it all; Shift+Enter is a new line", async ({ page }) => {
  await at(page, "failed");
  const box = page.getByLabel("Ask a question");
  await box.press("End");
  await box.press("Shift+Enter");
  await box.pressSequentially("Both.");
  await box.press("Enter");
  await expect(page.locator("main").getByRole("alert")).toHaveText("There’s no connection. Nothing you wrote is lost.");
  await expect(box).toHaveValue(/spring list\nBoth\.|\nBoth\./);
  await box.press("Enter");
  await expect(box).toHaveValue("");
});

sound("prompt", ["ask", "lit", "files", "busy", "long", "rtl"]);
