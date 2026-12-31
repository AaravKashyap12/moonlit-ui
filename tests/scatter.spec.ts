import { phone } from "./finger";
import { expect, open, test } from "./watch";

test("tilting the ruler changes the answer, in words", async ({ page }) => {
  await open(page, "/preview/scatter?state=lamps");
  const words = page.locator(".moon-scatter-words");
  await expect(words).toHaveText("If one more hour is worth £4 to you, it’s Heron.");
  const strip = page.getByRole("slider", { name: "What matters, from price to battery" });
  await strip.focus();
  await page.keyboard.press("PageUp");
  await expect(words).toHaveText(/it’s Kestrel\.$/);
  await page.keyboard.press("End");
  await expect(words).toHaveText(/it’s Osprey\.$/);
  await page.keyboard.press("Home");
  await expect(words).toHaveText(/it’s Wren\.$/);
});

test("one that is beaten both ways says by which", async ({ page }) => {
  await open(page, "/preview/scatter?state=lamps");
  const plot = page.getByRole("slider", { name: /Reading lamps by price and battery/ });
  await plot.focus();
  for (let i = 0; i < 3; i++) await page.keyboard.press("ArrowRight"); // in order of price: Wren, Finch, Dunlin
  await expect(plot).toHaveAttribute("aria-valuetext", /^Dunlin: Price £62, Battery 14 .* Dunlin is never the one\. Finch is better both ways, £8 less and 5 .* more\.$/);
  await expect(page.getByRole("row", { name: /Dunlin/ })).toContainText("no: Finch is better both ways");
});

test("the ruler itself can be taken hold of", async ({ page }) => {
  await open(page, "/preview/scatter?state=flats");
  await page.waitForTimeout(1500);
  const strip = page.getByRole("slider", { name: /What matters/ });
  const was = await strip.getAttribute("aria-valuenow");
  const grip = (await page.locator(".moon-scatter-grip").first().boundingBox())!;
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
  await page.mouse.down();
  await page.mouse.move(grip.x + grip.width / 2 + 10, grip.y + grip.height / 2 + 60, { steps: 6 });
  await page.mouse.up();
  expect(await strip.getAttribute("aria-valuenow")).not.toBe(was);
});

test("on a phone, a dot that was tapped gives way to the ruler", async ({ browser, baseURL, browserName }) => {
  test.skip(browserName !== "chromium", "only Chromium can be given real touches");
  const { page, finger, wrong, close } = await phone(browser, baseURL, "/preview/scatter?state=flats");
  await page.waitForTimeout(1200);
  const words = page.locator(".moon-scatter-words");
  const park = (await page.locator(".moon-scatter-dot").nth(7).boundingBox())!; // Park Row, beaten both ways
  await page.touchscreen.tap(park.x + park.width / 2, park.y + park.height / 2);
  await expect(words).toHaveText(/^Park Row is never the one/);
  const strip = (await page.getByRole("slider", { name: /What matters/ }).boundingBox())!;
  await finger.down([strip.x + strip.width * 0.45, strip.y + strip.height / 2]);
  await finger.to([strip.x + strip.width * 0.9, strip.y + strip.height / 2]);
  await finger.up();
  await expect(words).toHaveText(/it’s Castle View\.$/);
  expect(wrong).toEqual([]);
  await close();
});

test("a name on the strip with no room beside the handle is not shown by halves", async ({ page }) => {
  await open(page, "/preview/scatter?state=flats");
  await page.getByRole("slider", { name: /What matters/ }).focus();
  await page.keyboard.press("PageUp"); // the handle comes to the middle of Station Road
  const name = page.locator(".moon-scatter-bar span", { hasText: "Station Road" });
  await expect(name).toHaveCSS("opacity", "0");
  await expect(page.locator(".moon-scatter-words")).toHaveText(/it’s Station Road\.$/);
});
