/* The press: turns a drawing into a picture with an address, once, off the page's own thread where it can. */

import { draw, type Picture } from "./prints-plate";

export type { Picture };

const pulled = new Map<Picture, Promise<string>>();
let press: Worker | null = null;
let queue: Promise<unknown> = Promise.resolve();

/** A picture, drawn once and handed back as an address for it. */
export function picture(name: Picture): Promise<string> {
  let made = pulled.get(name);
  if (made) return made;
  const here = () => (queue = queue.then(() => new Promise((r) => setTimeout(r)))).then(() => draw(name));
  const there = () =>
    new Promise<Blob>((done, no) => {
      press ??= new Worker(new URL("./prints-worker.ts", import.meta.url), { type: "module" });
      const hear = (e: MessageEvent<{ name: Picture; blob?: Blob }>) => {
        if (e.data.name !== name) return;
        press?.removeEventListener("message", hear);
        if (e.data.blob) done(e.data.blob);
        else no(new Error("The press failed."));
      };
      press.addEventListener("message", hear);
      press.addEventListener("error", no, { once: true });
      press.postMessage(name);
    });
  const able = typeof Worker !== "undefined" && typeof OffscreenCanvas !== "undefined";
  made = (able ? there().catch(here) : here()).then((b) => URL.createObjectURL(b));
  pulled.set(name, made);
  return made;
}
