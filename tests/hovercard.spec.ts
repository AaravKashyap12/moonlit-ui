import { linkToLine } from "../registry/moonlit/hover-card";
import { expect, open, test } from "./watch";

test("link preview: it shows the line, and the link goes to it", async ({ page }) => {
  await open(page, "/preview/hovercard?state=prose");
  const line = page.locator("[data-slot=moon-hover-card-line]");
  await expect(line).toContainText("to impart certain qualities to the paper");
  const link = page.getByRole("link", { name: "registration" });
  await link.hover();
  await expect(line.last()).toContainText("there will be no white space");
  await expect(link).toHaveAttribute("href", "https://en.wikipedia.org/wiki/Printing_registration#:~:text=there%20will%20be%20no,images%20in%20the%20print.");
});

test("the address of a line", () => {
  expect(linkToLine("/a", "A well-made, short line")).toBe("/a#:~:text=A%20well%2Dmade%2C%20short%20line");
  expect(linkToLine("/a#part", "Short")).toBe("/a#part:~:text=Short");
});
