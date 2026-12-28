"use client";

import { useEffect, useRef, useState } from "react";
import { CopyButton } from "@/registry/moonlit/copy-button";
import { Peel } from "@/registry/moonlit/peel";
import type { Demo } from "./types";
import { part } from "@/site/parts/peel";

const KEY = "nf_live_9tQ4vWm2Zc7R";

/** Stands in for your own endpoint: the key arrives only once the seal has given way. */
const fetchKey = (signal: AbortSignal) =>
  new Promise<React.ReactNode>((resolve, reject) => {
    const t = window.setTimeout(
      () =>
        resolve(
          <span className="flex items-center justify-between gap-2">
            <span className="min-w-0 truncate font-mono text-[13px] text-foreground sm:text-[14px]">{KEY}</span>
            <CopyButton value={KEY} label="Copy key" className="-mr-1 shrink-0 [--copy-tag-surface:var(--card)]" />
          </span>,
        ),
      180,
    );
    signal.addEventListener("abort", () => {
      window.clearTimeout(t);
      reject(signal.reason);
    });
  });

/** A key on a settings sheet: fetched when opened, sealed again by itself. */
function ApiKey() {
  return (
    <section aria-label="Live key" className="mx-auto w-full max-w-[440px] rounded-[14px] bg-card p-5 shadow-(--moon-elevation-sheet) sm:p-6">
      <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
        <p className="text-sm font-medium text-foreground">Ferrow catalogue API</p>
        <p className="text-[13px]/[18px] text-muted-foreground tabular-nums">Issued 2 Dec 2026</p>
      </div>
      <p className="mt-1 text-[13px]/[18px] text-pretty text-muted-foreground">Anyone holding this key can place orders for the winter catalogue.</p>
      <Peel label="live key" maker="Northfield Studio" load={fetchKey} resealAfter={30_000} className="mt-5 h-[62px]" />
      <p className="mt-4 text-[13px]/[18px] text-muted-foreground">Seals itself again after 30 seconds.</p>
    </section>
  );
}

const CODE = "FERN 4K7Q WREN";

/** A gift slip: the seal is most of the sheet. */
function Gift() {
  return (
    <article aria-label="Gift from Northfield Studio" className="mx-auto w-full max-w-[408px] rounded-[14px] bg-card p-5 shadow-(--moon-elevation-sheet) sm:p-6">
      <div className="flex items-end justify-between gap-4">
        <p className="font-(family-name:--moon-font-editorial) text-[26px] leading-[28px] text-foreground italic">For Wren, with thanks</p>
        <p className="shrink-0 text-sm font-medium text-foreground tabular-nums">£50.00</p>
      </div>
      <p className="mt-2 text-[13px]/[18px] text-pretty text-muted-foreground">Towards anything in the Ferrow winter catalogue.</p>
      <Peel label="gift code" maker="Northfield Studio" className="mt-5 h-[212px]">
        <div className="grid justify-items-center gap-1.5 text-center">
          <p className="font-mono text-[21px] leading-7 text-foreground sm:text-[23px]">{CODE}</p>
          <p className="text-[13px]/[18px] text-muted-foreground">Enter it at checkout before 31 Jan 2027</p>
          <CopyButton variant="label" value={CODE} label="Copy gift code" className="mt-2">
            Copy
          </CopyButton>
        </div>
      </Peel>
    </article>
  );
}

const noise = (x: number) => {
  const n = Math.sin(x * 127.1) * 43758.5453;
  return n - Math.floor(n);
};

/**
 * The cover under the seal, ruled in the same grey ink: a night of close
 * lines, a moon and a lit window left as bare paper, snow in a few loose ones.
 */
function Cover() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    let gone = false;
    const draw = () => {
      const w = 264;
      const h = 300;
      const scale = Math.max(2, window.devicePixelRatio || 1);
      c.width = w * scale;
      c.height = h * scale;
      const ctx = c.getContext("2d")!;
      ctx.scale(scale, scale);
      const css = getComputedStyle(c);
      ctx.fillStyle = css.color;
      const night = css.getPropertyValue("--night").trim() === "1";
      const far = (x: number) => 176 - 16 * Math.sin(x / 47 + 0.7) - 7 * Math.sin(x / 19);
      const mid = (x: number) => 214 - 22 * Math.sin(x / 78 + 2.4) - 3 * Math.sin(x / 23);
      const near = (x: number) => 262 + 20 * Math.sin(x / 92 + 2.7);
      const firs = Array.from({ length: 15 }, (_, i) => {
        const x = [10, 22, 33, 46, 58, 152, 163, 175, 188, 198, 210, 223, 234, 246, 258][i];
        return { x, y: mid(x) + 3 + noise(i) * 7, s: 19 + noise(i + 9) * 19 };
      });
      const house = { x: 100, y: mid(100) + 16 };
      // how much light there is at a point, 0 to 1
      const light = (x: number, y: number) => {
        const hx = x - house.x;
        const hy = y - house.y;
        if (Math.abs(hx) < 19 && hy > -17 && hy < 0) {
          if (Math.abs(hx - 6) < 4 && Math.abs(hy + 9) < 4.4) return 1; // the lit window
          return Math.abs(hx + 8) < 3.4 && hy > -11 ? 0.3 : 0.05;
        }
        if (hy <= -17 && hy > -31 && Math.abs(hx) < 25 - (-17 - hy) * 1.45) return 1; // snow on the roof
        if (hx > 7 && hx < 12 && hy <= -24 && hy > -36) return 0.1; // chimney
        for (const f of firs) {
          const up = f.y - y;
          if (up > 0 && up < f.s) {
            const skirt = 1 - ((up / f.s) * 4) % 1;
            if (Math.abs(x - f.x) < (1 - up / f.s) * f.s * 0.27 * (0.7 + 0.5 * skirt)) return x < f.x - 1 ? 0.24 : 0.04;
          }
        }
        if (y > near(x)) return 0.96 - 0.4 * Math.max(0, Math.min(1, (y - near(x)) / 46));
        if (y > mid(x)) {
          const glow = 0.5 * Math.exp(-(((x - house.x - 9) / 15) ** 2) - ((y - house.y - 6) / 9) ** 2);
          return Math.min(1, 0.92 - 0.5 * Math.max(0, Math.min(1, (y - mid(x)) / 50)) + glow);
        }
        if (y > far(x)) return 0.66 - 0.3 * Math.max(0, Math.min(1, (y - far(x)) / 34));
        const d = Math.hypot(x - 200, y - 92);
        if (d < 29) return 1;
        return 0.07 + 0.36 * Math.exp(-(d - 29) / 24) + 0.2 * Math.max(0, (y - 70) / 110);
      };
      const pitch = 2.3;
      for (let r = 0; r * pitch < h; r++) {
        const y0 = pitch / 2 + r * pitch;
        const up: [number, number][] = [];
        const down: [number, number][] = [];
        for (let x = 0; x <= w; x += 0.5) {
          // each edge of the line reads the light for itself, so a hill is a slope and not a stair
          const edge = (side: number) => {
            let l = 0;
            for (let i = 0; i < 3; i++) l += light(x, y0 + side * pitch * (0.08 + i * 0.17)) / 3;
            return (pitch / 2) * Math.max(0, Math.min(0.95, night ? l : 1 - l));
          };
          up.push([x, y0 - edge(-1)]);
          down.push([x, y0 + edge(1)]);
        }
        ctx.beginPath();
        for (const [x, y] of up) ctx.lineTo(x, y);
        for (const [x, y] of down.reverse()) ctx.lineTo(x, y);
        ctx.fill();
      }
      // the title is left out of the night: bare paper by day, bare ink on black
      const title = `italic 400 50px ${css.getPropertyValue("--font-newsreader") || "Georgia"}, Georgia, serif`;
      const small = `500 10.5px ${css.fontFamily}`;
      document.fonts.load(title, "Winter").then(() => {
        if (gone) return;
        for (const pass of night ? ["destination-out", "source-over"] : ["destination-out"]) {
          ctx.globalCompositeOperation = pass as GlobalCompositeOperation;
          ctx.font = title;
          ctx.lineWidth = 5;
          ctx.lineJoin = "round";
          if (night && pass === "destination-out") ctx.strokeText("Winter", 13, 50);
          else ctx.fillText("Winter", 13, 50);
          ctx.font = small;
          ctx.lineWidth = 4;
          if (night && pass === "destination-out") ctx.strokeText("Ferrow, 2026", 17, 70);
          else ctx.fillText("Ferrow, 2026", 17, 70);
        }
      });
    };
    draw();
    // re-inked with the page
    c.addEventListener("transitionend", draw);
    return () => {
      gone = true;
      c.removeEventListener("transitionend", draw);
    };
  }, []);
  return (
    <canvas
      ref={ref}
      role="img"
      aria-label="The cover, titled Winter: a small house with one lit window among fir trees, under a full moon."
      className="block w-full text-[#46413a] [transition:color_1ms] [--night:0] dark:text-[#cdc6b9] dark:[--night:1]"
      style={{ aspectRatio: "264 / 300" }}
    />
  );
}

/** A spoiler: next season's cover, for anyone who can't wait. */
function Spoiler() {
  return (
    <figure className="mx-auto w-full max-w-[312px]">
      <Peel label="winter cover" maker="Ferrow, winter 2026" className="h-[372px]" contentClassName="[&]:!px-4 [&]:!pt-[46px] pb-4">
        <Cover />
      </Peel>
      <figcaption className="mt-5 text-center text-[13px]/[18px] text-balance text-muted-foreground">
        The winter cover is chosen. Leave the seal on if you would rather meet it in print.
      </figcaption>
    </figure>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "gift") return <Gift />;
  if (state === "spoiler") return <Spoiler />;
  return <ApiKey />;
}

/** Tile: the seal comes away, shows what it kept, and is rolled back down. */
function Tile({ run }: { run: number }) {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!run) return;
    setOpen(true);
    const t = window.setTimeout(() => setOpen(false), 2600);
    return () => window.clearTimeout(t);
  }, [run]);
  return (
    <Peel label="gift code" maker="Northfield Studio" open={open} className="h-[132px] w-[218px]">
      <p className="text-center font-mono text-[15px] text-foreground">{CODE}</p>
    </Peel>
  );
}

function Default() {
  const [show, setShow] = useState(false);
  return (
    <div className="mx-auto w-full max-w-sm">
      <label className="mb-1 block text-sm font-medium text-gray-700 dark:text-gray-300">API Key</label>
      <div className="flex gap-2">
        <input
          readOnly
          type={show ? "text" : "password"}
          value={KEY}
          className="w-full rounded-md border border-gray-300 bg-white px-3 py-2 font-mono text-sm dark:border-gray-700 dark:bg-gray-900"
        />
        <button type="button" onClick={() => setShow(!show)} className="rounded-md bg-gray-900 px-3 py-2 text-sm font-medium text-white dark:bg-white dark:text-gray-900">
          {show ? "Hide" : "Show"}
        </button>
      </div>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
