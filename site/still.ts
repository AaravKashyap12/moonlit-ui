/*
 * The page belongs to whoever is reading it. Examples here open, type and play by themselves, and the parts in them do
 * what parts do: a menu takes the keyboard, a list brings its chosen row into view. In somebody's own app that answers
 * a press. Here nobody pressed, and the browser would pull the whole page to it. So an example moves the page only
 * just after the reader has pressed something, or while they hold something.
 */

const EXAMPLE = "[data-example], [data-cell], [data-tile]";
const JUST = 900;
let last = -Infinity;
let holding = false;

const asked = () => holding || performance.now() - last < JUST;
/** In an example, or in something an example has opened over the page. */
const shown = (e: Element) => window.parent !== window || !!e.closest(EXAMPLE) || !e.closest("main, header, footer");

if (typeof window !== "undefined" && !("moonStill" in window)) {
  Object.assign(window, { moonStill: true });
  addEventListener("pointerdown", (e) => { if (e.isTrusted) { last = performance.now(); holding = true; } }, true);
  for (const up of ["pointerup", "pointercancel", "blur"] as const) addEventListener(up, (e) => { if (e.isTrusted) { if (holding) last = performance.now(); holding = false; } }, true);
  addEventListener("keydown", (e) => { if (e.isTrusted) last = performance.now(); }, true);

  const { focus } = HTMLElement.prototype;
  HTMLElement.prototype.focus = function (o) {
    focus.call(this, asked() || !shown(this) ? o : { ...o, preventScroll: true });
  };
  const { scrollIntoView } = Element.prototype;
  Element.prototype.scrollIntoView = function (o) {
    if (asked() || !shown(this)) return scrollIntoView.call(this, o);
    // its own list moves, the page stays; an example in a frame has a page round it too
    const pages = window.parent === window ? [window] : [window, window.parent];
    const were = pages.map((p) => [p.scrollX, p.scrollY] as const);
    scrollIntoView.call(this, { ...(typeof o === "object" ? o : { block: o === false ? "end" : "start" }), behavior: "instant" });
    pages.forEach((p, i) => p.scrollTo({ left: were[i]![0], top: were[i]![1], behavior: "instant" }));
  };
}

export {};
