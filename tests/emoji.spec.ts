import { expect, open, test } from "./watch";

test("a face is found by where it feels, and says how it is taken", async ({ page }) => {
  await open(page, "/preview/emoji?state=faces");
  const map = page.getByRole("listbox", { name: /^Faces/ });
  await expect(map.getByRole("option")).toHaveCount(74);
  // unhappy is to the left of happy, and quiet is under strong
  const at = async (name: RegExp) => (await map.getByRole("option", { name }).boundingBox())!;
  expect((await at(/^Furious/)).x).toBeLessThan((await at(/^Heart eyes/)).x);
  expect((await at(/^Rolling about/)).y).toBeLessThan((await at(/^At peace/)).y);
  const s = await at(/^Slight smile/);
  await page.mouse.move(s.x + s.width / 2, s.y + s.height / 2);
  await expect(page.getByText("Polite. Can read as cold")).toBeVisible();
  await page.mouse.down();
  await page.mouse.up();
  await expect(page.getByLabel("Your message")).toHaveText("The proofs are in 🙂");
});

test("found by a feeling, and by keyboard", async ({ page }) => {
  await open(page, "/preview/emoji?state=faces");
  await page.getByRole("searchbox").fill("awkward");
  await expect(page.getByRole("button", { name: /^Gritted teeth/ })).toBeVisible();
  await page.getByRole("searchbox").fill("");
  await page.getByRole("listbox", { name: /^Faces/ }).focus();
  await page.keyboard.press("ArrowRight");
  const chosen = page.locator('[role="option"][aria-selected="true"]');
  await expect(chosen).toHaveCount(1);
  const from = (await chosen.boundingBox())!;
  const was = await chosen.getAttribute("aria-label");
  await page.keyboard.press("ArrowRight");
  await expect(chosen).not.toHaveAttribute("aria-label", was!);
  expect((await chosen.boundingBox())!.x).toBeGreaterThan(from.x - 12);
  await page.keyboard.press("Enter");
  await expect(page.getByLabel("Your message")).not.toHaveText("The proofs are in ");
});

test("hands take the skin colour that is chosen", async ({ page }) => {
  await open(page, "/preview/emoji?state=faces");
  await page.getByText("Hands", { exact: true }).first().click();
  await page.getByRole("radio", { name: "Medium", exact: true }).check();
  await page.getByRole("button", { name: /^Thumbs up/ }).click();
  await expect(page.getByLabel("Your message")).toHaveText("The proofs are in 👍🏽");
});
