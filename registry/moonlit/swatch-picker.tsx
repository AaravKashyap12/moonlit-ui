"use client";

import { Lamp, Sun } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { nameOf, parseColor, type Oklch } from "./color-words";
import { byLamp, castLight, dusk, TALL, WIDE } from "./room-light";
import "./moonlit.css";
import "./swatch-picker.css";

/*
 * Swatch picker that shows the colour after dark.
 *
 * A paint is chosen from a square on a white page and lived with in the evening, and that is where the regret comes
 * from. Here the wall is painted, and the light on it is real light: the sun crosses the room by the hour, and then
 * the lamp comes on. Each chip has a foot dipped in lamplight, so what it does at night is seen before it is tried.
 */

export type Swatch = {
  id: string;
  name: string;
  /** Any CSS colour. */
  color: string;
  /** After its name: "£48 for 2.5 litres". */
  note?: string;
  /** It can't be had, and this is why. */
  off?: string;
};
export type SwatchPickerProps = {
  swatches: Swatch[];
  value?: string;
  defaultValue?: string;
  onValueChange?: (id: string) => void;
  /** The hour it is in the room, 6 to 24. */
  hour?: number;
  defaultHour?: number;
  onHourChange?: (hour: number) => void;
  /** Draws your own thing in place of the room, 430 by 242, in flat colours. The light is laid over it. */
  scene?: (color: string) => React.ReactNode;
  label?: string;
  className?: string;
};

const grey: Oklch = { l: 0.7, c: 0, h: 0, a: 1 };
const [LX, LY] = [0.755, 0.43];
const REST = 90;

export function SwatchPicker({ swatches, value: valueProp, defaultValue, onValueChange, hour: hourProp, defaultHour = 14, onHourChange, scene, label = "Colour", className }: SwatchPickerProps) {
  const [own, setOwn] = useState(defaultValue ?? swatches.find((s) => !s.off)?.id ?? "");
  const value = valueProp ?? own;
  const [ownHour, setOwnHour] = useState(defaultHour);
  const hour = hourProp ?? ownHour;
  const [look, setLook] = useState<string | null>(null);
  const rest = useRef(0);
  const light = useRef<HTMLCanvasElement>(null);
  const shown = useRef(hour);
  const id = useId();
  const chosen = swatches.find((s) => s.id === value) ?? swatches[0];
  const seen = swatches.find((s) => s.id === look) ?? chosen;
  const night = dusk(hour);

  useLayoutEffect(() => {
    const c = light.current?.getContext("2d");
    if (!c) return;
    const img = c.createImageData(WIDE, TALL);
    const draw = (h: number) => {
      castLight(img.data, h, LX, LY);
      c.putImageData(img, 0, 0);
      light.current!.parentElement!.style.setProperty("--night", dusk(h).toFixed(3));
    };
    const from = shown.current;
    // under the hand it keeps up; told from outside, it takes its time
    const far = Math.abs(hour - from);
    if (far < 0.6 || matchMedia("(prefers-reduced-motion: reduce)").matches) {
      shown.current = hour;
      return draw(hour);
    }
    draw(from);
    const t0 = performance.now();
    let frame = requestAnimationFrame(function step(t) {
      const k = Math.min(1, Math.max(0, (t - t0) / (380 + far * 90)));
      shown.current = from + (hour - from) * (1 - (1 - k) ** 3);
      draw(shown.current);
      if (k < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [hour]);
  useEffect(() => () => clearTimeout(rest.current), []);

  const choose = (s: Swatch) => {
    if (s.off) return;
    if (valueProp === undefined) setOwn(s.id);
    if (s.id !== value) onValueChange?.(s.id);
  };
  const setHour = (h: number) => {
    if (hourProp === undefined) setOwnHour(h);
    onHourChange?.(h);
  };
  const paint = parseColor(seen.color) ?? grey;
  const [day, lamp] = [nameOf(paint), nameOf(parseColor(byLamp(paint)) ?? grey)];
  const time = `${String(Math.floor(hour) % 24).padStart(2, "0")}:${String(Math.round((hour % 1) * 60)).padStart(2, "0")}`;

  return (
    <div className={cn("moon-swatches", className)} data-slot="moon-swatches" role="group" aria-label={label}>
      <div className="moon-swatches-room" dir="ltr" role="img" aria-label={`${seen.name} on a wall at ${time}, ${night > 0.5 ? "by lamplight" : "in daylight"}`}>
        {scene ? scene(seen.color) : <Room color={seen.color} />}
        <canvas ref={light} width={WIDE} height={TALL} aria-hidden />
        {!scene && <Lit />}
      </div>
      <label className="moon-swatches-hour">
        <Sun aria-hidden data-on={night < 0.5 ? "" : undefined} />
        <input type="range" aria-label="Time of day" aria-valuetext={time} min={7} max={23} step={0.25} value={hour} onChange={(e) => setHour(Number(e.target.value))} style={{ "--k": (hour - 7) / 16 } as React.CSSProperties} />
        <Lamp aria-hidden data-on={night >= 0.5 ? "" : undefined} />
        <span aria-hidden>{time}</span>
      </label>
      <div className="moon-swatches-chips" role="radiogroup" aria-label={label} style={{ "--n": swatches.length, "--half": Math.ceil(swatches.length / 2) } as React.CSSProperties} onPointerLeave={() => (clearTimeout(rest.current), setLook(null))}>
        {swatches.map((s) => (
          <label
            key={s.id}
            className="moon-target"
            data-off={s.off ? "" : undefined}
            style={{ "--day": s.color, "--lamp": byLamp(parseColor(s.color) ?? grey) } as React.CSSProperties}
            onPointerEnter={(e) => {
              if (e.pointerType !== "mouse") return;
              clearTimeout(rest.current);
              if (look) return setLook(s.id);
              rest.current = window.setTimeout(() => setLook(s.id), REST);
            }}
          >
            <input type="radio" name={id} aria-label={`${s.name}${s.off ? `, ${s.off}` : ""}`} checked={s.id === value} disabled={!!s.off} onChange={() => choose(s)} />
          </label>
        ))}
      </div>
      <p className="moon-swatches-says" role="status">
        <b>{seen.name}</b>
        <span>{seen.off ?? seen.note}</span>
        <i>{day === lamp ? `Keeps its colour by lamplight` : `${day} by day, ${lamp.toLowerCase()} by lamp`}</i>
      </p>
    </div>
  );
}

/** The room in flat colours, as if lit evenly by white light. */
function Room({ color }: { color: string }) {
  return (
    <svg viewBox="0 0 430 242" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <rect width="430" height="205" className="moon-swatches-wall" style={{ fill: color }} />
      {/* the skirting, and the boards */}
      <rect y="193" width="430" height="13" fill="#f3f1ea" />
      <path d="M0 195.500H430" stroke="#d8d5ca" />
      <rect y="206" width="430" height="36" fill="#b98d62" />
      <path d="M0 206.500H430" stroke="#5d4028" strokeOpacity=".55" />
      <path d="M0 217H430M0 230H430" stroke="#8d6641" strokeOpacity=".5" />
      <path d="M62 206v11M188 206v11M301 206v11M120 217v13M246 217v13M382 217v13M40 230v12M170 230v12M330 230v12" stroke="#8d6641" strokeOpacity=".5" />
      {/* a print, hung a little off the straight */}
      <g transform="rotate(-.7 128 82)">
        <rect x="87.500" y="33" width="84" height="104" fill="#000" opacity=".16" />
        <rect x="86" y="30" width="84" height="104" fill="#3a2a1e" />
        <rect x="90" y="34" width="76" height="96" fill="#f7f4ea" />
        <rect x="101" y="46" width="54" height="68" fill="#cfd8d3" />
        <circle cx="136" cy="65" r="8.500" fill="#f4ead0" />
        <path d="M101 92c11-7 22-8.500 32-5.500 8 2.300 15 2.600 22 .4V114h-54Z" fill="#5f7d6b" />
        <path d="M101 101c13-5 26-4.500 37-1.500 7 1.800 12 1.500 17 .2V114h-54Z" fill="#3f5b4c" />
      </g>
      {/* the sideboard */}
      <path d="M246 206h166v3H246Z" fill="#000" opacity=".28" />
      <rect x="250" y="146" width="158" height="6" rx="1.500" fill="#8a5a38" />
      <rect x="254" y="152" width="150" height="42" fill="#7a4d2f" />
      <path d="M329 152v42" stroke="#4d2e1a" strokeWidth="1.200" />
      <path d="M254 152.600H404" stroke="#4d2e1a" strokeOpacity=".6" />
      <circle cx="322.500" cy="172" r="1.900" fill="#d9b26a" />
      <circle cx="335.500" cy="172" r="1.900" fill="#d9b26a" />
      <path d="M262 194l-3 13h4.500l3-13ZM396 194l3 13h-4.500l-3-13Z" fill="#5c3821" />
      {/* books, and one leaning */}
      <rect x="268" y="121" width="7" height="25" fill="#b5533f" />
      <rect x="275.500" y="124" width="6" height="22" fill="#e6dcc3" />
      <rect x="282" y="119" width="8.500" height="27" fill="#37506e" />
      <path d="m292.500 146 6.800-23.500 5.600 1.700-6.500 21.800Z" fill="#c79a3f" />
      {/* a bowl */}
      <path d="M364 134h30c-.8 7-5.500 11-9.500 12h-11c-4-1-8.700-5-9.500-12Z" fill="#dfe3e4" />
      <path d="M369.500 134a5.500 5.500 0 0 1 10.500-1.600 5 5 0 0 1 8.600 1.600Z" fill="#d98a2b" />
    </svg>
  );
}

/** The lamp gives light, so it is not under it. */
function Lit() {
  return (
    <svg viewBox="0 0 430 242" preserveAspectRatio="xMidYMax slice" aria-hidden>
      <path d="M322.500 145.500c-7-3-9.500-8-8.500-13 .8-4 4-6.500 5.700-9.500h9.600c1.700 3 4.900 5.500 5.700 9.500 1 5-1.500 10-8.500 13Z" fill="#2c4a4a" />
      <path d="M317.500 131c.8-2.700 2.700-4.600 4-7" fill="none" stroke="#fff" strokeOpacity=".28" strokeWidth="1.400" strokeLinecap="round" />
      <path d="M323 116h3v8h-3Z" fill="#a9874a" />
      <path d="M311 86h27l9.500 32h-46Z" className="moon-swatches-shade" />
      <path d="M311 86h27l9.500 32h-46Z" className="moon-swatches-shade" data-on="" />
    </svg>
  );
}
