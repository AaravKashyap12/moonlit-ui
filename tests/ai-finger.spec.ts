import { middle, phone } from "./finger";
import { expect, test } from "./watch";

test.skip(({ browserName }) => browserName !== "chromium", "only Chromium can be given real touches");

test("approval: the fader", async ({ browser, baseURL }) => {
  const { page, finger, close } = await phone(browser, baseURL, "/preview/approval");
  await page.locator(".moon-approval-groove").scrollIntoViewIfNeeded();
  const g = (await page.locator(".moon-approval-groove").boundingBox())!;
  await finger.down([g.x + 4, g.y + 3]);
  await finger.to([g.x + g.width * 0.66, g.y + 6]);
  await finger.up();
  await expect(page.getByRole("slider")).toHaveAttribute("aria-valuetext", /someone at Halden Press/);
  await close();
});

test("suggestions: pulled, and the page still scrolls under it", async ({ browser, baseURL }) => {
  const { page, finger, close } = await phone(browser, baseURL, "/preview/suggestions");
  const chip = await middle(page, ".moon-suggest-chip");
  await finger.down(chip);
  await finger.to([chip[0] + 98, chip[1] + 3]);
  await expect(page.getByRole("button", { name: "One sentence" })).toBeVisible();
  await finger.up();
  await expect(page.getByText("Asked for: One sentence.")).toBeVisible();
  await close();
});

test("voice: words held by drawing across them", async ({ browser, baseURL }) => {
  const { page, finger, close } = await phone(browser, baseURL, "/preview/voice?state=done");
  await finger.down(await middle(page, '[data-word="1"]'));
  await finger.to(await middle(page, '[data-word="3"]'));
  await finger.up();
  await expect(page.locator(".moon-voice-word[data-held]")).toHaveCount(3);
  await close();
});

test("research: a join", async ({ browser, baseURL }) => {
  const { page, finger, close } = await phone(browser, baseURL, "/preview/research");
  const strip = (await page.locator(".moon-research-strip").boundingBox())!;
  const join = await middle(page, ".moon-research-join");
  await finger.down(join);
  await finger.to([join[0] - (strip.width * 2) / 12, join[1] + 8]);
  await finger.up();
  await expect(page.getByRole("slider", { name: "Time between 1 and 2" })).toHaveAttribute("aria-valuetext", "3 min and 5 min");
  await close();
});

test("task queue: carried by its grip; anywhere else, the page scrolls", async ({ browser, baseURL }) => {
  const { page, finger, close } = await phone(browser, baseURL, "/preview/task-queue");
  const grip = await middle(page, "li:last-of-type button.moon-queue-grip");
  await finger.down(grip);
  await finger.to([grip[0], grip[1] - 190]);
  await finger.up();
  await expect(page.getByText("3 of 5 ready when you’re back")).toBeVisible();
  // the page that shows one part alone never scrolls, so here it is let
  await page.addStyleTag({ content: "html, body { overflow: auto !important; height: auto !important } main { min-height: 2400px !important }" });
  await finger.down([200, 700]);
  await finger.to([200, 420]);
  await finger.up();
  await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(100);
  await close();
});

test("rewind: the line", async ({ browser, baseURL }) => {
  const { page, finger, close } = await phone(browser, baseURL, "/preview/rewind");
  await expect(page.getByText("Two things went out and can’t be called back")).toBeVisible();
  const f = (await page.locator(".moon-rewind-field").boundingBox())!;
  await finger.down([f.x + f.width - 8, f.y + 40]);
  await finger.to([f.x + f.width * 0.62, f.y + 44]);
  await finger.up();
  await expect(page.getByRole("button", { name: "Go back to 14:14" })).toBeVisible();
  await close();
});

test("variations: the cross", async ({ browser, baseURL }) => {
  const { page, finger, close } = await phone(browser, baseURL, "/preview/variations");
  const f = (await page.locator(".moon-variations-field").boundingBox())!;
  await finger.down(await middle(page, ".moon-variations-handle"));
  await finger.to([f.x + f.width * 0.85, f.y + f.height * 0.85]);
  await finger.up();
  await expect(page.getByRole("slider")).toHaveAttribute("aria-valuetext", "Almost all the first");
  await close();
});

test("steer: the slip goes where it's put", async ({ browser, baseURL }) => {
  const { page, finger, close } = await phone(browser, baseURL, "/preview/steer?state=waiting");
  const grip = await middle(page, ".moon-steer-grip");
  await finger.down(grip);
  await finger.to([grip[0], grip[1] - 60]);
  await expect(page.getByText("Stops what it’s doing to read this")).toBeVisible();
  await finger.to([grip[0], grip[1] + 210], 14);
  await finger.up();
  await expect(page.getByText("Reads this when it’s finished")).toBeVisible();
  await close();
});
