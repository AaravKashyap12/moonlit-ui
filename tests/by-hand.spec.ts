import { expect, open, test } from "./watch";

/* What turned up when every part was used by hand: one test for each. */

test("a sum in a field that counts whole things gives a whole number", async ({ page }) => {
  await open(page, "/preview/stepper?state=default");
  const copies = page.locator("main input[aria-label=Copies], main input").first();
  await page.waitForTimeout(1200);
  await copies.focus();
  await page.keyboard.press("ControlOrMeta+a");
  await page.keyboard.type("12*3+10%");
  await page.keyboard.press("Enter");
  await expect(copies).toHaveValue("40");
});

test("a country found by typing is taken with Enter", async ({ page }) => {
  await open(page, "/preview/phone?state=empty");
  await page.getByRole("combobox").first().click();
  await expect(page.getByPlaceholder("Country or code")).toBeFocused();
  await page.keyboard.type("ind");
  await expect(page.getByRole("option", { name: /India/ })).toHaveAttribute("data-highlighted", "");
  await page.keyboard.press("Enter");
  await expect(page.getByRole("combobox", { name: /India/ })).toBeVisible();
});

test("somebody’s name comes before what somebody else does", async ({ page }) => {
  await open(page, "/preview/mention?state=empty");
  const box = page.getByRole("combobox").or(page.locator("main textarea")).first();
  await box.click();
  await page.keyboard.type("For @pr");
  await page.keyboard.press("Enter");
  await expect(page.locator("main textarea")).toHaveValue(/^For @Priya Nair/);
});

test("the 31st comes back when the month has one", async ({ page }) => {
  await open(page, "/preview/wheel?state=birthday");
  await page.getByRole("listbox", { name: "Month" }).focus();
  const day = () => page.getByRole("listbox", { name: "Day" }).evaluate((l) => document.getElementById(l.getAttribute("aria-activedescendant")!)?.textContent);
  await page.keyboard.press("ArrowDown"); // April
  await expect.poll(day).toBe("30");
  await page.keyboard.press("ArrowDown"); // May
  await expect.poll(day).toBe("31");
});

test("what was just signed is taken back with the keys", async ({ page }) => {
  await open(page, "/preview/signature?state=approve");
  const sheet = (await page.locator("[data-slot=moon-signature-sheet]").boundingBox())!;
  for (const y of [40, 60]) {
    await page.mouse.move(sheet.x + 60, sheet.y + y);
    await page.mouse.down();
    await page.mouse.move(sheet.x + 220, sheet.y + y + 10, { steps: 8 });
    await page.mouse.up();
  }
  await expect(page.getByRole("img", { name: "Signature drawn, 2 strokes" })).toBeVisible();
  await page.keyboard.press("ControlOrMeta+z");
  await expect(page.getByRole("img", { name: "Signature drawn, 1 stroke" })).toBeVisible();
});

test("a day whose hours are taken away keeps the keyboard, and Enter brings them back", async ({ page }) => {
  await open(page, "/preview/opening?state=week");
  await page.getByRole("slider", { name: "Tuesday opens" }).focus();
  await page.keyboard.press("Delete");
  const tuesday = page.getByRole("button", { name: /^Tue/ });
  await expect(tuesday).toBeFocused();
  await expect(tuesday).toHaveAccessibleName(/closed/);
  await page.keyboard.press("Enter");
  await expect(page.getByRole("slider", { name: "Tuesday opens" })).toHaveAttribute("aria-valuetext", "09:00");
});

test("a bar pulled past the edge still says how far, and no date is half under the last day", async ({ page }) => {
  await open(page, "/preview/gantt?state=plan");
  await page.waitForTimeout(1300);
  const bar = (await page.getByRole("slider", { name: /Put right what they find/ }).or(page.locator(".moon-gantt-bar").nth(-2)).first().boundingBox())!;
  await page.mouse.move(bar.x + bar.width / 2, bar.y + bar.height / 2);
  await page.mouse.down();
  for (const far of [60, 120, 200, 320]) {
    await page.mouse.move(bar.x + bar.width / 2 + far, bar.y + bar.height / 2, { steps: 6 });
    await page.waitForTimeout(120);
    const faults = await page.evaluate(() => {
      const box = (e: Element) => e.getBoundingClientRect();
      const chart = box(document.querySelector(".moon-gantt")!);
      const tag = box(document.querySelector(".moon-gantt-flag")!);
      const over = [...document.querySelectorAll(".moon-gantt .moon-plot-axis:not(.moon-gantt-now)")].filter((e) => box(e).right > tag.left && box(e).left < tag.right).map((e) => `${e.textContent} is under the tag`);
      const cut = [...document.querySelectorAll(".moon-gantt-by")].filter((e) => box(e).right > chart.right || box(e).left < chart.left).map((e) => `${e.textContent} is cut`);
      return [...over, ...cut, ...(tag.right > chart.right ? ["the tag is cut"] : [])];
    });
    expect(faults, `pulled ${far}px`).toEqual([]);
  }
  await page.mouse.up();
});

test("a fall is written with a minus, not a hyphen", async ({ page }) => {
  await open(page, "/preview/stat?state=change");
  const signs = () => page.locator(".moon-stat-delta").first().evaluate((e) => [...e.shadowRoot!.querySelectorAll('[part~="prefix"], [part~="minusSign"]')].filter((s) => getComputedStyle(s).opacity !== "0").map((s) => s.textContent!.trim()).join(""));
  await expect.poll(signs).toBe("+");
  await page.locator("main").getByText("90 days", { exact: true }).click();
  await expect.poll(signs).toBe("−");
});

test("two that are written the same are not said to be apart", async ({ page }) => {
  await open(page, "/preview/pivot?state=split");
  await page.getByRole("combobox", { name: "Down" }).click();
  await page.getByRole("option", { name: "Season" }).click();
  await expect(page.locator(".moon-pivot-words")).toHaveText(/^Spring is only just ahead of Summer, both at 85\.3%/);
});

test("a board with more to one side fades there, and a date is never broken", async ({ page }) => {
  await page.setViewportSize({ width: 808, height: 700 });
  await open(page, "/preview/kanban?state=release");
  const board = page.locator(".moon-kanban-board");
  await expect(board).toHaveAttribute("data-after", "");
  await expect(board).not.toHaveAttribute("data-before", "");
  await board.evaluate((b) => b.scrollTo(9999, 0));
  await expect(board).toHaveAttribute("data-before", "");
  await expect(board).not.toHaveAttribute("data-after", "");
  await page.setViewportSize({ width: 390, height: 700 });
  await open(page, "/preview/json-viewer?state=orders");
  const day = page.locator(".moon-json-text", { hasText: /^2026-12-28T/ }).first();
  expect(await day.evaluate((e) => e.getClientRects().length)).toBe(1);
});
