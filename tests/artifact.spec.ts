import { mergeDraft } from "../registry/moonlit/draft-merge";
import { expect, open, sound, test } from "./look";

test("a new version goes round what's theirs, whatever it does", () => {
  const now = [{ id: "a", text: "A" }, { id: "b", text: "mine", yours: true, was: "B" }, { id: "c", text: "C" }];
  expect(mergeDraft(now, [{ id: "a", text: "A2" }, { id: "b", text: "B2" }, { id: "d", text: "D" }])).toEqual([
    { id: "a", text: "A2", was: "A" },
    { id: "b", text: "mine", yours: true, was: "B", offer: "B2" },
    { id: "d", text: "D", was: "" },
  ]);
  // taken out by the new version: it stays, where it was
  expect(mergeDraft(now, [{ id: "a", text: "A" }, { id: "c", text: "C" }]).map((b) => [b.id, b.text, b.offer])).toEqual([["a", "A", undefined], ["b", "mine", ""], ["c", "C", undefined]]);
});

test("what's typed is yours, a new version is written round it, and its offer can be taken", async ({ page }) => {
  await open(page, "/preview/artifact");
  const main = page.locator("main");
  const invoice = main.getByLabel("Paragraph 3");
  await invoice.fill("Shall I ring on Thursday?");
  await expect(main.getByText("One paragraph is yours")).toBeVisible();
  await main.getByLabel("Ask for a change").fill("Warmer");
  await page.keyboard.press("Enter");
  await expect(main.getByText("Writing round your words")).toBeVisible();
  await expect(main.getByText("It changed 2 paragraphs")).toBeVisible({ timeout: 4000 });
  await expect(invoice).toHaveValue("Shall I ring on Thursday?");
  await expect(main.getByText("seems to have slipped past us both")).toBeVisible();
  await expect(main.locator("[data-block=thanks] [data-changed]").first()).toBeVisible();
  await main.getByRole("button", { name: "Take it" }).click();
  await expect(invoice).toHaveValue(/slipped past us both/);
  await main.getByRole("button", { name: "Seen" }).click();
  await expect(main.locator("[data-changed]")).toHaveCount(0);
});

test("a paragraph can be split, taken out, given up, or put back as it was", async ({ page }) => {
  await open(page, "/preview/artifact");
  const main = page.locator("main");
  const thanks = main.getByLabel("Paragraph 2");
  const was = await thanks.inputValue();
  await thanks.focus();
  await thanks.evaluate((el: HTMLTextAreaElement) => el.setSelectionRange(26, 26));
  await page.keyboard.press("Enter");
  await expect(main.getByLabel("Paragraph 3")).toHaveValue(/^They look very good/);
  await expect(main.getByLabel("Paragraph 3")).toBeFocused();
  await main.getByLabel("Paragraph 3").fill("");
  await page.keyboard.press("Backspace");
  await expect(main.locator(".moon-artifact-block")).toHaveCount(4);
  await thanks.fill(was);
  await expect(main.locator("[data-yours]")).toHaveCount(0);
  await thanks.fill("Lovely.");
  await main.getByRole("button", { name: "Yours. Let it change this" }).click();
  await expect(main.locator("[data-yours]")).toHaveCount(0);
});

sound("artifact", ["letter", "yours", "offer", "busy", "long", "rtl"]);
