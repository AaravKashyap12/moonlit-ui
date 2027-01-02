/*
 * A hand that uses the page. It doesn't act out a press: it sends the part the
 * same events a mouse would, at the place where it is, so what happens is what
 * the part does. What it must never do: take the keyboard from the person
 * reading, touch their clipboard, go on once they reach in, or get between
 * them and something they are dragging.
 */

/** Pointer ids nobody's real mouse or finger will have. */
let nextId = 9000;
const holding = new Map<number, Element>();
let taught = false;
/** The hand that has something held. Parts listen to the whole page while they are dragged, so while one holds, no other is heard. */
let holder: { stop(): void } | null = null;
/** A real button or finger is down somewhere: until it is up, no hand says anything. */
let person = false;
let clicking = false;
/** Whether what is heard just now is a hand's doing, for whoever listens for the keyboard. */
export const isHand = () => clicking;

/** The browser only lets a real pointer be captured. For the hand's own ids, capture is kept here. */
function teach() {
  if (taught) return;
  taught = true;
  addEventListener("pointerdown", (e) => {
    if (!e.isTrusted) return;
    // first of all, before the press reaches anything: letting go any later would end the reader's own drag as well
    holder?.stop();
    person = true;
  }, true);
  for (const t of ["pointerup", "pointercancel"] as const) addEventListener(t, (e) => void (e.isTrusted && (person = false)), true);
  addEventListener("pointermove", (e) => e.isTrusted && !e.buttons && (person = false), { capture: true, passive: true });
  const el = Element.prototype;
  const { setPointerCapture, releasePointerCapture, hasPointerCapture } = el;
  el.setPointerCapture = function (id) {
    if (id < 9000) return setPointerCapture.call(this, id);
    holding.set(id, this);
  };
  el.releasePointerCapture = function (id) {
    if (id < 9000) return releasePointerCapture.call(this, id);
    if (holding.get(id) !== this) return;
    holding.delete(id);
    this.dispatchEvent(new PointerEvent("lostpointercapture", { bubbles: true, pointerId: id }));
  };
  el.hasPointerCapture = function (id) {
    return id < 9000 ? hasPointerCapture.call(this, id) : holding.get(id) === this;
  };
  // a part may ask for the keyboard when it is pressed; while the hand is at work it doesn't get it
  const focus = HTMLElement.prototype.focus;
  HTMLElement.prototype.focus = function (o) {
    if (!this.closest("[data-by-hand]")) focus.call(this, o);
  };
}

export class Stopped extends Error {}
type At = readonly [x: number, y: number];
const ease = (k: number) => (k < 0.5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2);

export class Hand {
  private id = nextId++;
  private x = 0;
  private y = 0;
  private down = false;
  private over: Element | null = null;
  private stopped = false;
  /** Told where it is, in the window, each time it has moved. */
  moved?: (x: number, y: number) => void;

  /** `part`: the only thing it may touch. The rest of the square, with its link and its copy button, is not its business. */
  constructor(private cell: HTMLElement, private part: HTMLElement, private el: SVGSVGElement | null) {
    teach();
    // it comes back to where it last was; the first time, to the lower right, out of the way
    this.x = Number(el?.dataset.x ?? cell.clientWidth * 0.74);
    this.y = Number(el?.dataset.y ?? cell.clientHeight * 0.76);
    this.show();
    if (el) el.dataset.here = "";
  }

  private show() {
    if (this.el) Object.assign(this.el.dataset, { x: this.x, y: this.y });
    this.el?.toggleAttribute("data-holding", this.down);
    if (this.el) this.el.style.transform = `translate(${this.x.toFixed(1)}px, ${this.y.toFixed(1)}px) scale(${this.down ? 0.86 : 1})`;
  }
  private check() {
    if (this.stopped) throw new Stopped();
  }
  /** Lets go of whatever it has, and is gone. */
  stop() {
    if (this.stopped) return;
    if (this.down) this.fire("pointercancel", 0);
    this.down = false;
    if (holder === this) holder = null;
    if (this.over) this.cross(null, 0, 0);
    this.stopped = true;
    this.show();
    holding.delete(this.id);
  }

  find = (sel: string) => this.part.querySelector<HTMLElement>(sel);
  all = (sel: string) => [...this.part.querySelectorAll<HTMLElement>(sel)];

  wait = (ms: number) =>
    new Promise<void>((ok, no) => {
      setTimeout(() => (this.stopped ? no(new Stopped()) : ok()), ms);
    });
  private frame = () => new Promise<number>((ok, no) => requestAnimationFrame((t) => (this.stopped ? no(new Stopped()) : ok(t))));

  private init(type: string, buttons: number, x: number, y: number, dx = 0, dy = 0, to?: Element | null): PointerEventInit {
    return {
      bubbles: !/enter|leave/.test(type), cancelable: true, composed: true, view: window,
      pointerId: this.id, pointerType: "mouse", isPrimary: true, pressure: buttons ? 0.5 : 0, width: 1, height: 1,
      clientX: x, clientY: y, movementX: dx || 1, movementY: dy, relatedTarget: to ?? null,
      button: /down|up/.test(type) ? 0 : -1, buttons, detail: /down|up/.test(type) ? 1 : 0,
    };
  }
  private client(): At {
    const r = this.cell.getBoundingClientRect();
    return [r.left + this.x, r.top + this.y];
  }
  private under(x: number, y: number) {
    const hit = document.elementFromPoint(x, y);
    return hit && this.part.contains(hit) ? hit : null;
  }
  /** Crossing from one thing to the next, as a pointer does. */
  private cross(to: Element | null, x: number, y: number) {
    const from = this.over;
    if (from === to) return;
    this.over = to;
    if (from) for (const t of ["pointerout", "mouseout"]) from.dispatchEvent(new (t[0] === "p" ? PointerEvent : MouseEvent)(t, this.init(t, 0, x, y, 0, 0, to)));
    if (to) for (const t of ["pointerover", "mouseover"]) to.dispatchEvent(new (t[0] === "p" ? PointerEvent : MouseEvent)(t, this.init(t, 0, x, y, 0, 0, from)));
  }
  private fire(type: string, buttons: number, dx = 0, dy = 0) {
    if (type === "pointermove" && (person || (holder && holder !== this))) return null;
    const [x, y] = this.client();
    const held = holding.get(this.id);
    const on = held ?? this.under(x, y);
    if (!held) this.cross(on, x, y);
    if (!on) return null;
    on.dispatchEvent(new PointerEvent(type, this.init(type, buttons, x, y, dx, dy)));
    const mouse = { pointerdown: "mousedown", pointerup: "mouseup", pointermove: "mousemove" }[type];
    if (mouse) on.dispatchEvent(new MouseEvent(mouse, this.init(mouse, buttons, x, y, dx, dy)));
    return on;
  }
  private put(x: number, y: number) {
    const dx = x - this.x, dy = y - this.y;
    this.x = x;
    this.y = y;
    this.show();
    this.moved?.(...this.client());
    this.fire("pointermove", this.down ? 1 : 0, dx, dy);
  }

  /** A point in something, as parts of its width and height, in the cell's own pixels. */
  at = (el: Element, fx = 0.5, fy = 0.5): At => {
    const r = el.getBoundingClientRect(), c = this.cell.getBoundingClientRect();
    // the part has been put in the place of its printed self since the hand set out: there is nothing there to go to
    if (!r.width && !r.height) throw new Stopped();
    return [r.left - c.left + r.width * fx, r.top - c.top + r.height * fy];
  };
  /** Goes there, unhurried, on a slight curve. */
  to = async (el: Element | null | undefined, fx = 0.5, fy = 0.5, ms?: number) => {
    this.check();
    if (!el) return;
    const [tx, ty] = this.at(el, fx, fy);
    const x = this.x, y = this.y, far = Math.hypot(tx - x, ty - y);
    const time = ms ?? Math.min(900, 300 + far * 2.1);
    const bow = Math.min(16, far * 0.09);
    const t0 = performance.now();
    for (;;) {
      const k = Math.min(1, ((await this.frame()) - t0) / time);
      const q = ease(Math.max(0, k)), up = Math.sin(q * Math.PI) * bow;
      this.put(x + (tx - x) * q, y + (ty - y) * q - up);
      if (k >= 1) return;
    }
  };
  press = async () => {
    while (person || holder) await this.wait(60);
    this.check();
    holder = this;
    this.down = true;
    this.show();
    return this.fire("pointerdown", 1);
  };
  release = () => {
    this.check();
    const on = this.fire("pointerup", 0);
    holder = null;
    this.down = false;
    this.show();
    return on;
  };
  click = async (el: Element | null | undefined, fx?: number, fy?: number) => {
    if (!el) return;
    await this.to(el, fx, fy);
    await this.wait(110);
    const on = await this.press();
    await this.wait(105);
    const off = this.release();
    // what was pressed and let go of is clicked, or whatever holds them both
    const [x, y] = this.client();
    const target = on && off ? (on.contains(off) ? on : off.contains(on) ? off : on) : null;
    // a click on a label gives its field the keyboard, whoever clicked: it goes straight back to where it was
    const had = document.activeElement;
    clicking = true;
    (target ?? el).dispatchEvent(new MouseEvent("click", { ...this.init("click", 0, x, y), button: 0, detail: 1 }));
    const has = document.activeElement;
    if (has !== had && has instanceof HTMLElement && this.cell.contains(has)) {
      has.blur();
      if (had instanceof HTMLElement && had !== document.body) had.focus({ preventScroll: true });
    }
    clicking = false;
  };
  /** Follows a path while pressed. `path` gives a place in the cell for each moment from 0 to 1. */
  draw = async (path: (k: number) => At, ms: number, soft = true) => {
    const t0 = performance.now();
    for (;;) {
      const k = Math.min(1, Math.max(0, ((await this.frame()) - t0) / ms));
      this.check();
      const [x, y] = path(soft ? ease(k) : k);
      this.put(x, y);
      if (k >= 1) return;
    }
  };
  drag = async (el: Element | null | undefined, from: At, to: At, ms: number) => {
    if (!el) return;
    await this.to(el, ...from);
    await this.wait(120);
    await this.press();
    const a = this.at(el, ...from), b = this.at(el, ...to);
    await this.draw((k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], ms);
    await this.wait(60);
    this.release();
  };
  /** Letters going into a field, one at a time, without the field having the keyboard. */
  type = async (input: HTMLInputElement | null, text: string, every = 120) => {
    if (!input) return;
    const set = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
    for (let i = 1; i <= text.length; i++) {
      this.check();
      set.call(input, text.slice(0, i));
      input.dispatchEvent(new Event("input", { bubbles: true }));
      await this.wait(every);
    }
  };
}
