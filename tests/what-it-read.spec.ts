import { pagesLeft, pagesRead, pageState, partsMissed, sheets, type ReadFile } from "../registry/moonlit/pages-read";
import { middle, phone } from "./finger";
import { expect, open, sound, test } from "./look";

const file: ReadFile = { id: "a", name: "a", pages: 1000, read: [[1, 10]], skimmed: [[8, 20]], used: [4] };
/** The nth page of the lease, from 1. */
const page = (n: number) => `.moon-read-pages [data-word="${n - 1}"]`;

test("a page is only called read when it was, and a sheet is as good as the worst in it", () => {
  expect(pagesRead(file)).toBe(10);
  expect(pagesLeft(file, [1, 20])).toBe(10);
  expect([4, 9, 15, 21].map((p) => pageState(file, p))).toEqual(["used", "read", "skimmed", "closed"]);
  const s = sheets(file, 250);
  expect(s).toHaveLength(250);
  // pages 9 to 12: two read, two skimmed
  expect(s[2]).toEqual({ from: 9, to: 12, state: "skimmed" });
  expect(partsMissed({ ...file, parts: [{ title: "A", from: 1 }, { title: "B", from: 20 }, { title: "C", from: 21 }] }).map((p) => p.title)).toEqual(["C"]);
  expect(sheets({ ...file, pages: 3 }).at(-1)).toEqual({ from: 3, to: 3, state: "read" });
});

test("drawn across, blank pages are read, and only those are counted", async ({ page: tab }) => {
  await open(tab, "/preview/what-it-read");
  const main = tab.locator("main");
  await expect(main.getByText("18 of 216 pages")).toBeVisible();
  await tab.mouse.move(...(await middle(tab, page(130))));
  await expect(main.getByText("Page 130, Ending it early")).toBeVisible();
  await expect(main.getByRole("status").getByText("not opened")).toBeVisible();
  await tab.mouse.move(...(await middle(tab, page(46))));
  await tab.mouse.down();
  await tab.mouse.move(...(await middle(tab, page(52))), { steps: 6 });
  await tab.mouse.up();
  await expect(main.getByText("Pages 46 to 52, Rent")).toBeVisible();
  await expect(main.getByText("4 pages to read, about 5 seconds")).toBeVisible();
  await main.getByRole("button", { name: "Read these too" }).click();
  await expect(main.getByText("22 of 216 pages")).toBeVisible();
});

test("by keyboard", async ({ page: tab }) => {
  await open(tab, "/preview/what-it-read");
  const main = tab.locator("main");
  const pages = main.getByRole("group", { name: /unit-9-lease/ });
  await pages.focus();
  await tab.keyboard.press("PageDown");
  await tab.keyboard.press("PageDown");
  await expect(main.getByText("Page 21, The building")).toBeVisible();
  await tab.keyboard.press("Shift+PageDown");
  await tab.keyboard.press("Enter");
  await expect(main.getByText("11 pages to read, about 15 seconds")).toBeVisible();
  await expect(main.getByRole("button", { name: "Read these too" })).toBeFocused();
  await tab.keyboard.press("Escape");
  await expect(pages).toBeFocused();
});

test("with a finger: along chooses, up and down scrolls", async ({ browser, baseURL, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium can be given real touches");
  const { page: tab, finger, wrong, close } = await phone(browser, baseURL, "/preview/what-it-read");
  // somewhere in the blank ones, along whatever row that is on this phone
  await finger.down(await middle(tab, page(150)));
  await finger.to(await middle(tab, page(154)));
  await finger.up();
  await expect(tab.getByText("Pages 150 to 154, Ending it early")).toBeVisible();
  await expect(tab.getByRole("button", { name: "Read these too" })).toBeVisible();
  expect(wrong).toEqual([]);
  await close();
});

sound("what-it-read", ["contract", "short", "trouble", "huge", "empty", "rtl"]);
