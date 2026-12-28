import "./reink.css";

/**
 * Re-ink: change the page's theme the way a press would.
 *
 * A slim roller crosses the page from left to right. Ahead of it the old sheet
 * stays put; behind it is the new ink. Built on the View Transitions API: the
 * old and new pages are browser snapshots, the roller is its own transition
 * group.
 *
 * The new sheet's edge and the roller are one moving edge. A single animation
 * moves one length, `--moon-reink-x`, on `::view-transition`; the new page's clip
 * and the roller's position both read it, so they are computed in the same
 * frame and can never drift apart (a clip-path animation and a transform
 * animation run on different threads and do). The sheet runs 2 px under the
 * drum, and the drum travels 24 px past the right edge before it stops.
 *
 * Changes never overlap: a call made while a roll is running waits for it to
 * finish, and `useTheme` keeps only the latest choice, so rapid presses
 * converge on the last selected theme.
 *
 * Under reduced motion or forced colours the theme simply switches. Without
 * View Transitions it changes with a 160 ms colour fade.
 */

export type ReinkOptions = {
  /** Total travel time in ms. Defaults to 640 ms, or 500 ms on a screen narrower than 768 px. */
  duration?: number;
};

const EASE = "cubic-bezier(0.65, 0, 0.35, 1)";
/** The drum's width: a leading edge, not a wall. */
const DRUM = 12;
/** Past the right edge, so the drum and its shadow leave the page before the roll ends. */
const OVERSCAN = 24;

let running: Promise<void> | null = null;

function fade(update: () => void) {
  const root = document.documentElement;
  root.classList.add("moon-theme-fade");
  update();
  window.setTimeout(() => root.classList.remove("moon-theme-fade"), 200);
}

function buildRoller() {
  const roller = document.createElement("div");
  roller.setAttribute("aria-hidden", "true");
  roller.dataset.reinkRoller = "";
  // the drum carries the new page's ink, lifted a touch, with fine roller lines, an edge on each
  // side and a 6 px contact shadow at 10 % falling ahead onto the old sheet
  Object.assign(roller.style, {
    position: "fixed",
    top: "0",
    bottom: "0",
    left: "0",
    width: `${DRUM}px`,
    zIndex: "2147483647",
    pointerEvents: "none",
    viewTransitionName: "moon-reink-roller",
    background:
      "repeating-linear-gradient(0deg, rgb(from var(--foreground) r g b / 0.05) 0 1px, transparent 1px 4px), color-mix(in oklab, var(--background) 90%, var(--foreground))",
    boxShadow:
      "inset 1px 0 0 rgb(from var(--foreground) r g b / 0.1), inset -1px 0 0 rgb(from var(--foreground) r g b / 0.18), 2px 0 6px rgb(0 0 0 / 0.1)",
  } satisfies Partial<CSSStyleDeclaration>);
  return roller;
}

/** Applies `update` (which should switch the theme) under a roller. Resolves when the page is settled. */
export function reink(update: () => void, options: ReinkOptions = {}): Promise<void> {
  // one roll at a time: the next waits for the page to settle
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
  const width = window.innerWidth;
  const duration = options.duration ?? (width < 768 ? 500 : 640);
  const roller = buildRoller();
  root.classList.add("moon-reinking");

  const transition = doc.startViewTransition(() => {
    update();
    document.body.appendChild(roller);
  });

  transition.ready
    .then(() => {
      root.animate(
        { "--moon-reink-x": [`${-DRUM}px`, `${width + OVERSCAN}px`] },
        { duration, easing: EASE, pseudoElement: "::view-transition", fill: "both" },
      );
    })
    .catch(() => {});

  const done = transition.finished
    .catch(() => {})
    .finally(() => {
      roller.remove();
      root.classList.remove("moon-reinking");
      running = null;
    });
  running = done;
  return done;
}
