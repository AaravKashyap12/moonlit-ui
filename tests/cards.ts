import type { Page } from "@playwright/test";

/* What a test machine may not have. */

/** Whether there is a graphics card to draw with. Without one some parts are plain, on purpose. Most draw with webgl2. */
export const graphicsCard = (page: Page, kind: "webgl" | "webgl2" = "webgl2") => page.evaluate((k) => !!document.createElement("canvas").getContext(k), kind);
