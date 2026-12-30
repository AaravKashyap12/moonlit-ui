import { alignAnswers, sentencesOf } from "../registry/moonlit/align-answers";
import { expect, open, sound, test } from "./look";

test("sentences are matched by what they're about, and a different figure is always a difference", () => {
  expect(sentencesOf("It costs £4.50. Is that all? Yes.\n\nGood")).toEqual(["It costs £4.50.", "Is that all?", "Yes.", "Good"]);
  expect(alignAnswers("The rate is 8% a year. Ring them.", "The rate is 8% a year. Ring them.").map((p) => p.kind)).toEqual(["same", "same"]);
  expect(alignAnswers("The rate is 8% a year.", "The rate is 4% a year.")).toEqual([{ kind: "differ", a: "The rate is 8% a year.", b: "The rate is 4% a year." }]);
  expect(alignAnswers("Paper costs more. Ring Ines.", "Paper costs more. The mill closes on Friday. Ring Ines.")).toEqual([
    { kind: "same", a: "Paper costs more.", b: "Paper costs more." },
    { kind: "differ", b: "The mill closes on Friday." },
    { kind: "same", a: "Ring Ines.", b: "Ring Ines." },
  ]);
  // one small word can be the whole difference
  for (const [a, b] of [["It is charged at eight per cent a year above the base rate.", "It is charged at four per cent a year above the base rate."], ["You can charge interest on a late invoice.", "You can not charge interest on a late invoice."], ["Pay before Friday the second of January.", "Pay after Friday the second of January."]] as const) expect(alignAnswers(a, b), b).toEqual([{ kind: "differ", a, b }]);
  expect(alignAnswers("Pay the invoice today.", "Pay invoice today!")[0]!.kind).toBe("same");
  // whatever it's given, nothing either of them said is lost
  const [a, b] = ["One is red. Two is blue. Three is late by 4 days.", "Two is green. Four is new. Three is late by 9 days. End."];
  const p = alignAnswers(a, b);
  expect(p.map((x) => x.a).filter(Boolean).join(" ")).toBe(a);
  expect(p.map((x) => x.b).filter(Boolean).join(" ")).toBe(b);
});

test("take from either side; the names are told at the end", async ({ page }) => {
  await open(page, "/preview/answer-compare");
  const main = page.locator("main");
  await expect(main.getByText("Careful", { exact: true })).toHaveCount(0);
  await expect(main.getByRole("radio", { name: /^Second:/ }).first()).toBeVisible();
  await expect(main.getByText("The rate is 8% a year above the Bank of England base rate.")).toHaveCount(1);
  const groups = main.getByRole("radiogroup");
  const n = await groups.count();
  await expect(main.getByText(`${n} left to choose`)).toBeVisible();
  for (let i = 0; i < n; i++) await groups.nth(i).getByRole("radio").nth(i ? 1 : 0).click();
  await expect(main.getByText(`1 from Quick, ${n - 1} from Careful`)).toBeVisible();
  await expect(main.locator(".moon-versus-names")).toHaveText("QuickCareful");
  await main.getByRole("button", { name: "Use this answer" }).click();
  await expect(main.getByText(/^You can charge interest on a late invoice in the UK\. The rate.*£70 or £100/)).toBeVisible();
});

test("by keyboard, from one side to the other", async ({ page }) => {
  await open(page, "/preview/answer-compare");
  const radios = page.getByRole("radiogroup").first().getByRole("radio");
  await radios.first().focus();
  await page.keyboard.press("ArrowRight");
  await expect(radios.nth(1)).toBeFocused();
  await expect(radios.nth(1)).toBeChecked();
});

sound("answer-compare", ["blind", "named", "agree", "long", "rtl"]);
