import type { Page } from "@playwright/test";

/** How much ink there is on a piece of the page, from 0 if it's white to 1 if it's black. For what only the eye would notice: a browser can lose every line of a pattern and no element is missing. */
export async function inkOn(page: Page, clip: { x: number; y: number; width: number; height: number }) {
  const png = (await page.screenshot({ clip, animations: "disabled" })).toString("base64");
  return page.evaluate(async (png) => {
    const image = new Image();
    image.src = `data:image/png;base64,${png}`;
    await image.decode();
    const c = Object.assign(document.createElement("canvas"), { width: image.width, height: image.height }).getContext("2d")!;
    c.drawImage(image, 0, 0);
    const { data } = c.getImageData(0, 0, image.width, image.height);
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) sum += 1 - (data[i]! + data[i + 1]! + data[i + 2]!) / 765;
    return sum / (data.length / 4);
  }, png);
}

/** The ink and the paper as a fresh shadcn project has them. */
export const OKLCH = ":root,.light{--foreground:oklch(0.145 0 0)!important;--card:oklch(1 0 0)!important;--muted-foreground:oklch(0.556 0 0)!important;--primary:oklch(0.205 0 0)!important}";
