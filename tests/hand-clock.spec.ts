import { HandClock } from "../registry/moonlit/hand-clock";
import { expect, open, slowly, test } from "./watch";

/*
 * On an old phone the page is often behind the hand. It hears of the last move and of the letting go at one moment, and by
 * its own clock a hand that had long been still has then thrown something.
 */

type Gesture = { hold: string; /** Round its middle: from this angle, so many radians a ms. */ turn?: [number, number]; /** Or straight, so many px a ms. */ by?: [number, number]; /** From here, in widths and heights from its middle. */ from?: [number, number] };
type Part = Gesture & { state: string; /** Where it is. */ read: () => number; /** As far as it may go by itself from where a hand that was still left it, and as far as a throw must take it. */ near: number; far: number; /** It is at its next place the moment it is let go: then from where it was before. */ sudden?: true; /** What it counts to before it begins again. */ round?: number };

/** One gesture, run inside the page: marked with when the hand made it, and heard of when the page gets round to it. Says where it was left. */
const hand = async ({ hold, turn, by, from = [0, 0], held, sudden }: Gesture & { held: boolean; sudden?: true }, read: () => number) => {
  const before = read();
  const el = document.querySelector("main")!.querySelector(hold)!;
  const b = el.getBoundingClientRect();
  const [cx, cy] = [b.x + b.width / 2, b.y + b.height / 2];
  const at = (t: number) => (turn ? [cx + Math.cos(turn[0] + turn[1] * t) * b.width * 0.33, cy + Math.sin(turn[0] + turn[1] * t) * b.width * 0.33] : [cx + from[0] * b.width + by![0] * t, cy + from[1] * b.height + by![1] * t]);
  const start = performance.now();
  const send = (type: string, t: number, made = t) => {
    const e = new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 1, isPrimary: true, pointerType: "mouse", button: type === "pointermove" ? -1 : 0, buttons: type === "pointerup" ? 0 : 1, clientX: at(t)[0], clientY: at(t)[1] });
    Object.defineProperty(e, "timeStamp", { value: start + made });
    el.dispatchEvent(e);
  };
  const busy = (ms: number) => new Promise((done) => setTimeout(done, ms));
  // a pointer that isn't there can't be captured
  Object.assign(Element.prototype, { setPointerCapture() {}, releasePointerCapture() {}, hasPointerCapture: () => true });
  send("pointerdown", 0);
  await busy(125);
  send("pointermove", 112);
  await busy(held ? 250 : 125);
  send("pointermove", 168);
  send("pointerup", 168, held ? 330 : 171);
  // the next frame shows it there
  await new Promise(requestAnimationFrame);
  return sudden ? before : read();
};

const PARTS: Record<string, Part> = {
  dial: { state: "volume", hold: "[role=slider]", turn: [-2.2, 0.004], read: () => parseFloat(document.querySelector<HTMLElement>("[data-slot=moon-dial]")!.style.getPropertyValue("--moon-dial-turn")), near: 3, far: 12 },
  carousel: { state: "peek", hold: "[aria-roledescription=carousel] > *", by: [-0.2, 0], read: () => [...document.querySelectorAll<HTMLElement>("main [data-slot=moon-carousel-slide]")].findIndex((s) => !s.inert), near: 0, far: 1, sudden: true },
  "gallery-wall": { state: "wall", hold: ".moon-wall-hang > li [role=group], .moon-wall-hang > li button", by: [0.1, 0], from: [0, 0.3], read: () => parseFloat(document.querySelector<HTMLElement>("[style*='--moon-wall-turn']")!.style.getPropertyValue("--moon-wall-turn")), near: 0.1, far: 1 },
  globe: { state: "team", hold: ".moon-globe-view", by: [-0.3, 0], read: () => parseFloat([...document.querySelectorAll<HTMLElement>(".moon-globe-view *")].find((e) => e.style.transform)!.style.transform.split("(")[1]!), near: 1, far: 12 },
  // it only says where it is once it rests: how long it goes on, in frames, of which it takes ten to settle on a drawing
  "loop-disc": { state: "hares", hold: ".moon-loop-view", turn: [0, 0.006], read: () => (window as unknown as { drawn: number }).drawn, near: 16, far: 40 },
  loupe: { state: "print", hold: "[aria-roledescription=loupe]", by: [0.3, 0], read: () => parseFloat(document.querySelector<HTMLElement>("main [aria-roledescription=loupe]")!.style.transform.split("(")[1]!), near: 1, far: 15 },
  "music-box": { state: "words", hold: ".moon-music-crank", turn: [0, 0.009], read: () => parseFloat(document.querySelector<HTMLElement>(".moon-music-arm")!.style.rotate), near: 4, far: 30 },
  peel: { state: "gift", hold: ".moon-peel-seal", by: [0.34, 0.34], from: [-0.47, -0.47], read: () => (document.querySelector("main [data-open]") ? 1 : 0), near: 0, far: 1, sudden: true },
  // it brakes by the frame, so how far it runs on is not the hand's to say
  turntable: { state: "deck", hold: ".moon-turntable-record", turn: [0, 0.008], read: () => parseFloat(document.querySelector<HTMLElement>(".moon-turntable-rotor")!.style.transform.split("(")[1]!) * 57.3, near: 3, far: 0 },
  wheel: { state: "birthday", hold: ".moon-wheel-hit", by: [0, -0.3], read: () => [...document.querySelectorAll(".moon-wheel-drum")[0]!.querySelectorAll("[role=option]")].findIndex((o) => o.getAttribute("aria-selected") === "true"), near: 1, far: 3, sudden: true, round: 31 },
};

for (const [id, { state, read, near, far, round = Infinity, ...gesture }] of Object.entries(PARTS))
  test(`${id}: on a slow page too, held still it stays, and thrown it goes on`, async ({ page }) => {
    await slowly(page, 80);
    await open(page, `/preview/${id}?state=${state}`);
    await page.waitForTimeout(600);
    let left = 0;
    const make = async (held: boolean) => void (left = await page.evaluate<number>(`(${hand})(${JSON.stringify({ ...gesture, held })}, ${read})`));
    const gone = async () => {
      const by = Math.abs((await page.evaluate(read)) - left);
      return Math.min(by, round - by);
    };
    await make(true);
    // it rests when nothing is drawn any more
    let drawn = NaN;
    await expect.poll(async () => drawn === (drawn = await page.evaluate(() => (window as unknown as { drawn: number }).drawn)), { intervals: [400], timeout: 25_000 }).toBe(true);
    expect(await gone(), "held still, it is where the hand left it").toBeLessThanOrEqual(near);
    await make(false);
    await expect.poll(gone, "thrown, it goes on").toBeGreaterThanOrEqual(far);
  });

test("a page that keeps up goes by its own clock, and one that is behind by the hand's", () => {
  const real = performance.now;
  const frames: FrameRequestCallback[] = [];
  let now = 0;
  performance.now = () => now;
  globalThis.requestAnimationFrame = (f) => frames.push(f);
  /** A frame is drawn, and whatever asked for it hears so. */
  const draw = () => frames.splice(0).forEach((f) => f(now));
  /** At `heard` the page hears of what the hand did at `made`. */
  const at = (clock: HandClock, heard: number, made: number) => ((now = heard), clock.since({ timeStamp: made }));
  try {
    // sixty frames a second, each with what the hand did a few ms before it
    const quick = new HandClock({ timeStamp: 0 });
    for (let t = 16; t <= 96; t += 16) { expect(at(quick, t, t - (t % 7))).toBe(16); draw(); }
    // then it rests, and the frames go on
    for (let t = 112; t < 300; t += 16) { now = t; draw(); }
    expect(at(quick, 300, 298)).toBe(204);
    expect([quick.late, quick.at, quick.weight(0.4)]).toEqual([false, 300, 0.4]);

    // eight frames a second: the last move and the letting go come together
    now = 1000;
    const slow = new HandClock({ timeStamp: 1000 });
    draw();
    expect(at(slow, 1125, 1120)).toBe(120);
    expect(slow.weight(0.4), "as much as seven moves and a bit").toBeCloseTo(1 - 0.6 ** 7.2, 6);
    draw();
    expect(at(slow, 1375, 1200)).toBe(80);
    expect(at(slow, 1375, 1330), "held still for so long before it let go").toBe(130);
    expect([slow.late, slow.at]).toEqual([true, 330]);
  } finally {
    performance.now = real;
    delete (globalThis as { requestAnimationFrame?: unknown }).requestAnimationFrame;
  }
});
