import { sumRows } from "../registry/moonlit/sum-rows";
import { expect, open, sound, test } from "./look";

test("it adds up by itself, and keeps what it left out", () => {
  const rows = [
    { k: "a", n: 5 },
    { k: "b", n: 4 },
    { k: "b", n: 3, draft: true },
    { k: "a", n: null },
  ];
  const left = [{ id: "d", label: "", rows: (r: { draft?: boolean }) => !!r.draft }];
  const s = sumRows(rows, (r) => r.k, (r) => r.n, left);
  expect(s.groups.map((g) => [g.key, g.total, g.out])).toEqual([["a", 5, 0], ["b", 4, 3]]);
  expect([s.total, s.count, s.unusable.length]).toEqual([9, 2, 1]);
  expect(sumRows(rows, (r) => r.k, (r) => r.n).groups[0]!.key).toBe("b");
});

test("counting the drafts changes the answer, and a bar opens to rows that add up to it", async ({ page }) => {
  await open(page, "/preview/data-answer");
  const main = page.locator("main");
  await expect(main.getByText("Halden Press. They owe £6,750 of the £16,200 that’s out.")).toBeVisible();
  await expect(main.getByText("1 row has no number in it, so it isn’t here.")).toBeVisible();
  await main.getByRole("button", { name: /^Tern & Tide/ }).click();
  const made = main.locator(".moon-data-rows");
  await expect(main.getByRole("list", { name: "What Tern & Tide is made of" })).toBeVisible();
  await expect(made.locator("li[data-out]")).toHaveText(/Invoice 2060.*Left out drafts.*£3,600/);
  await expect(made.locator("p strong")).toHaveText("£5,500");
  await main.getByRole("switch", { name: /Left out drafts/ }).click();
  await expect(main.getByText("Tern & Tide. They owe £9,100 of the £20,440 that’s out.")).toBeVisible();
  await expect(made.locator("p strong")).toHaveText("£9,100");
  await expect(main.locator(".moon-data-bars li").first()).toContainText("Tern & Tide");
  await expect(main.getByText("8 of 10 rows added")).toBeVisible();
});

test("by keyboard", async ({ page }) => {
  await open(page, "/preview/data-answer");
  const first = page.locator("main").getByRole("button", { name: /^Halden Press/ });
  await first.focus();
  await page.keyboard.press("Enter");
  await expect(first).toHaveAttribute("aria-expanded", "true");
  await page.keyboard.press("Enter");
  await expect(first).toHaveAttribute("aria-expanded", "false");
});

sound("data-answer", ["owed", "rows", "plain", "empty", "long", "rtl"], async (page, state) => {
  if (state !== "rows") await page.locator(".moon-data-bars button").nth(1).click({ timeout: 800 }).catch(() => {});
});
