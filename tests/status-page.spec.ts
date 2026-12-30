import { expect, open, test } from "./watch";

test("status page: what it was to you, and to everybody", async ({ page }) => {
  await open(page, "/preview/status-page?state=well");
  const main = page.locator("main");
  await expect(main.getByRole("heading", { level: 2 })).toHaveText("All of it is working");
  await expect(main).toContainText("3 things of yours were held up in 90 days.None of them was lost.");
  await expect(main).toContainText("Three of yours were held up, for 31 minutes at most. A letter to Ines, the November bill and an answer to Noor.");
  await expect(main).toContainText("You were asleep, or ought to have been.");
  await main.getByRole("tab", { name: "Everybody" }).click();
  await expect(main).toContainText("41,200 people. A queue filled up");
});

test("status page: while it’s going on, and when nothing ever did", async ({ page }) => {
  await open(page, "/preview/status-page?state=now");
  const main = page.locator("main");
  await expect(main.getByRole("heading", { level: 2 })).toHaveText("Letters are slow at the moment");
  await expect(main).toContainText("Two of yours are waiting, and will go by themselves. There’s no need to send them again.");
  await open(page, "/preview/status-page?state=never");
  await expect(main).toContainText("Nothing has been wrong in 90 days.");
});
