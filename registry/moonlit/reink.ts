import "./reink.css";

/**
 * Re-ink: change the page's theme as the light would change it.
 *
 * The light belongs to the thing that was pressed. Going dark, the day draws
 * back into it from every side, and the last of it goes out there. Going light,
 * day spreads from it until it has reached the corners. The edge is soft, as
 * the edge of light is.
 *
 * Built on the View Transitions API: the browser keeps a picture of the page as
 * it was, and the page as it will be is live beside it. A theme toggle that
 * asks for the change stays live too, above both, so that what it does by
 * itself is seen from the first frame and not hidden behind a picture.
 *
 * One animation moves one length, `--moon-reink-x`, the reach of the light.
 * Changes never overlap: a call made while the light is moving waits for it,
 * and `useTheme` keeps only the latest choice, so rapid presses end on the last
 * theme chosen.
 *
 * Under reduced motion or forced colours the theme simply switches. Without
 * View Transitions it changes with a 160 ms colour fade.
 */

export type ReinkOptions = {
  /** How long the light takes, in ms. Defaults to 900, or 720 on a screen narrower than 768 px. */
  duration?: number;
  /** What was pressed. The light goes back into it, or comes out of it. Without one it is the top of the page. */
  from?: Element | null;
};

/** The softness of the light's edge, as a part of its whole reach. */
const EDGE = 0.22;

let running: Promise<void> | null = null;

function fade(update: () => void) {
  const root = document.documentElement;
  root.classList.add("moon-theme-fade");
  update();
  window.setTimeout(() => root.classList.remove("moon-theme-fade"), 200);
}

/** Applies `update` (which should switch the theme) as the light comes or goes. Resolves when the page is settled. */
export function reink(update: () => void, options: ReinkOptions = {}): Promise<void> {
  // one at a time: the next waits for the page to settle
  if (running) return running.then(() => reink(update, options));

  const media = (q: string) => window.matchMedia(q).matches;
  if (media("(prefers-reduced-motion: reduce)") || media("(forced-colors: active)")) {
    update();
    return Promise.resolve();
  }
  const doc = document as Document & {
    startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> };
  };
  if (!doc.startViewTransition) {
    fade(update);
    return Promise.resolve();
  }

  const root = document.documentElement;
  const [w, h] = [window.innerWidth, window.innerHeight];
  const box = options.from?.getBoundingClientRect();
  const x = box ? box.left + box.width / 2 : w / 2;
  const y = box ? box.top + box.height / 2 : 0;
  // to the corner farthest off, and past it by the softness of the edge
  const reach = Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) * (1 + EDGE);
  const duration = options.duration ?? (w < 768 ? 720 : 900);
  const pressed = options.from instanceof HTMLElement ? options.from : null;

  root.style.setProperty("--moon-reink-at", `${x.toFixed(1)}px ${y.toFixed(1)}px`);
  root.style.setProperty("--moon-reink-edge", `${(reach * EDGE).toFixed(1)}px`);
  root.style.setProperty("--moon-reink-for", `${duration}ms`);
  if (pressed) {
    pressed.style.viewTransitionName = "moon-reink-pressed";
    pressed.dataset.reinkPressed = "";
  }
  const wasDark = root.classList.contains("dark");
  root.classList.add("moon-reinking", wasDark ? "moon-reink-day" : "moon-reink-night");

  const transition = doc.startViewTransition(update);
  transition.ready
    .then(() => {
      const length = [`${-(reach * EDGE).toFixed(1)}px`, `${reach.toFixed(1)}px`];
      root.animate(
        { "--moon-reink-x": wasDark ? length : length.reverse() },
        // the day comes quickly and arrives slowly; it leaves the corners at once and lingers where it goes out
        { duration, easing: wasDark ? "cubic-bezier(0.4, 0, 0.16, 1)" : "cubic-bezier(0.32, 0.06, 0.2, 1)", pseudoElement: "::view-transition", fill: "both" },
      );
    })
    .catch(() => {});

  const done = transition.finished
    .catch(() => {})
    .finally(() => {
      if (pressed) {
        pressed.style.viewTransitionName = "";
        delete pressed.dataset.reinkPressed;
      }
      root.classList.remove("moon-reinking", "moon-reink-day", "moon-reink-night");
      for (const p of ["--moon-reink-at", "--moon-reink-edge", "--moon-reink-for"]) root.style.removeProperty(p);
      running = null;
    });
  running = done;
  return done;
}
