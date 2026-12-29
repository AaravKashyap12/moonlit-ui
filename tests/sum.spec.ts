import { expect, test } from "@playwright/test";
import { workOut } from "../registry/moonlit/sum";

test.skip(({ browserName }) => browserName !== "chromium", "the same in every browser");

test("a sum is worked out the way it is said", () => {
  const sums: [string, number | undefined][] = [
    ["12*40", 480],
    ["12 x 40", 480],
    ["12×40", 480],
    ["100/8", 12.5],
    ["100÷8", 12.5],
    ["2+3*4", 14],
    ["(2+3)*4", 20],
    ["(2+3", 5],
    ["10-4-3", 3],
    ["200+10%", 220],
    ["200-10%", 180],
    ["10%*50", 5],
    ["50*10%", 5],
    ["1.5k", 1500],
    ["2k+1", 2001],
    ["1,200*2", 2400],
    ["£1,200 + £50", 1250],
    ["0.1+0.2", 0.3],
    ["-5+12", 7],
    ["7", 7],
    // unfinished, or not a sum: say nothing
    ["12*", undefined],
    ["12+", undefined],
    ["1/0", undefined],
    ["", undefined],
    ["12**4", undefined],
    ["alert(1)", undefined],
    ["1 2 +", undefined],
  ];
  expect(sums.map(([s]) => [s, workOut(s)])).toEqual(sums);
});
