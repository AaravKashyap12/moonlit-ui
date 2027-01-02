/*
 * How long a hand took, for working out how fast it goes.
 *
 * A page that keeps up hears of a move in the frame it was made in, and its own clock will do. One that is behind, as on an
 * old phone, hears of several moves at once, or only that a hand has let go which had long been still, and by its own clock
 * either is a throw. From then on it goes by the time the browser wrote on each event.
 */

/** Anything heard of a hand: a pointer event, the browser's or React's. */
export type Heard = { timeStamp: number };

/** Three frames, in ms. */
const BEHIND = 50;
const FRAME = 1000 / 60;

/** Made when the hand takes hold, and asked at every move that counts and when it lets go. */
export class HandClock {
  /** For how long it has been held, in ms. */
  at = 0;
  /** Whether the page has fallen behind. */
  late = false;
  private heard = performance.now();
  private made: number;
  private last = 0;
  private asked = 0;
  private drawn = 0;

  constructor(first: Heard) {
    this.made = first.timeStamp;
    this.watch();
  }

  /** How many ms since it was asked before. */
  since(e: Heard) {
    const now = performance.now();
    // told late; or nothing was drawn for so long. A hand that rests is not heard of either, but then the frames go on
    if (now - e.timeStamp > BEHIND || (now - this.heard > BEHIND && this.drawn !== this.asked)) this.late = true;
    this.last = this.late ? e.timeStamp - this.made : now - this.heard;
    this.heard = now;
    this.made = e.timeStamp;
    this.at += this.last;
    this.watch();
    return this.last;
  }

  /**
   * How much of a smoothed speed the newest move makes up. Each makes up `part` of it, and one that took as long as several,
   * because the page heard of none in between, as much as they would have.
   */
  weight(part: number, took = this.last) {
    return this.late && took > FRAME ? 1 - (1 - part) ** (took / FRAME) : part;
  }

  /** The frame this is heard in says nothing: the one after it does. */
  private watch() {
    const mine = ++this.asked;
    requestAnimationFrame(() => requestAnimationFrame(() => (this.drawn = Math.max(this.drawn, mine))));
  }
}
