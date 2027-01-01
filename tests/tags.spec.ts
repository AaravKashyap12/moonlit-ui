import { expect, open, test } from "./watch";

test("a tag is taken off", async ({ page }) => {
  await open(page, "/preview/tags?state=plain");
  const off = page.getByRole("button", { name: "Remove mara@studio.com" });
  await off.click();
  await expect(off).toHaveCount(0);
});
