import type { Page } from "@playwright/test";

/* What a test machine may not have: a graphics card, and a sound card. */

/** Whether there is a graphics card to draw with. Without one some parts are plain, on purpose. Most draw with webgl2. */
export const graphicsCard = (page: Page, kind: "webgl" | "webgl2" = "webgl2") => page.evaluate((k) => !!document.createElement("canvas").getContext(k), kind);

/** Keeps hold of what a page makes its sounds with, for `silent` to ask. Said before the page is opened. */
export const hearing = (page: Page) =>
  page.addInitScript(() => {
    const sounds: AudioContext[] = [];
    const Real = window.AudioContext;
    window.AudioContext = class extends Real {
      constructor(options?: AudioContextOptions) {
        super(options);
        sounds.push(this);
      }
    };
    Object.assign(window, { sounds });
  });

/**
 * GitHub's Linux machines have no sound device, and in some browsers there the clock a sound goes by stands still or
 * limps: a piece is played, and never gets anywhere. The part's own clock is asked, and only there, so that anywhere else
 * a part that doesn't play is a fault.
 */
export async function silent(page: Page) {
  if (process.platform !== "linux") return false;
  return page.evaluate(async () => {
    const own = (window as unknown as { sounds: AudioContext[] }).sounds.at(-1);
    if (!own) return true;
    const from = own.currentTime;
    await new Promise((r) => setTimeout(r, 1500));
    return own.currentTime - from < 1.2;
  });
}
