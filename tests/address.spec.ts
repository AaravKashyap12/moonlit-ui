import { expect, open, test } from "./watch";

test("said in one go, it is written as that country wants it, and the gap is named", async ({ page }) => {
  await open(page, "/preview/address?state=empty");
  await page.getByRole("textbox", { name: "Address, all of it" }).fill("14 hill street bristol bs1 4dj");
  await expect(page.getByRole("textbox", { name: "Number and street" })).toHaveValue("14 Hill Street");
  await expect(page.getByRole("textbox", { name: "Town" })).toHaveValue("Bristol");
  await expect(page.getByRole("textbox", { name: "Postcode" })).toHaveValue("BS1 4DJ");
  await expect(page.getByRole("status")).toHaveText("Still wants a name");
  await page.getByRole("button", { name: "Fill the gap" }).click();
  await expect(page.getByRole("textbox", { name: "Who it is for" })).toBeFocused();
  await page.keyboard.type("Kofi Mensah");
  await expect(page.getByRole("status")).toHaveText("Ready to post");
});

test("abroad, it finds the country, and puts the number before Paris", async ({ page }) => {
  await open(page, "/preview/address?state=abroad");
  await expect(page.getByRole("combobox", { name: "Country" })).toHaveValue("FR");
  await expect(page.locator(".moon-address-envelope")).toHaveAttribute("data-abroad", "");
  const [code, town] = [(await page.getByRole("textbox", { name: "Postcode" }).boundingBox())!, (await page.getByRole("textbox", { name: "Town" }).boundingBox())!];
  expect(code.x).toBeLessThan(town.x);
  expect(Math.abs(code.y - town.y)).toBeLessThan(2);
  // the country can be changed by hand, and the lines are set out again
  await page.getByRole("combobox", { name: "Country" }).selectOption("GB");
  await expect(page.locator(".moon-address-envelope")).not.toHaveAttribute("data-abroad", "");
});

test("a postcode that is short is shown what one looks like", async ({ page }) => {
  await open(page, "/preview/address?state=gap");
  await page.getByRole("textbox", { name: "Who it is for" }).fill("Kofi Mensah");
  await page.getByRole("textbox", { name: "Postcode" }).fill("BS1 4D");
  await expect(page.getByRole("status")).toHaveText("Postcodes there look like BS1 4DJ");
  await expect(page.getByRole("textbox", { name: "Postcode" })).toHaveAttribute("aria-invalid", "true");
  // written without its space, it is given one
  await page.getByRole("textbox", { name: "Postcode" }).fill("bs14dj");
  await page.keyboard.press("Tab");
  await expect(page.getByRole("textbox", { name: "Postcode" })).toHaveValue("BS1 4DJ");
  await expect(page.getByRole("status")).toHaveText("Ready to post");
});
test("a whole address pasted on one line of the envelope is read all the same", async ({ page }) => {
  await open(page, "/preview/address?state=empty");
  await page.getByRole("textbox", { name: "Who it is for" }).evaluate((el) => {
    const data = new DataTransfer();
    data.setData("text/plain", "Ada Okafor\n14 Hill Street\nBristol\nBS1 4DJ");
    const paste = new Event("paste", { bubbles: true, cancelable: true });
    Object.defineProperty(paste, "clipboardData", { value: data }); // Firefox gives a made-up paste an empty clipboard
    el.dispatchEvent(paste);
  });
  await expect(page.getByRole("status")).toHaveText("Ready to post");
  await expect(page.getByRole("textbox", { name: "Postcode" })).toHaveValue("BS1 4DJ");
  await expect(page.getByRole("textbox", { name: "Who it is for" })).toHaveValue("Ada Okafor");
});
