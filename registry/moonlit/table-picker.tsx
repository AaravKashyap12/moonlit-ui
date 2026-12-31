"use client";

import { DoorOpen, Hourglass, Lamp, Sun, Volume1, Volume2 } from "lucide-react";
import { useId, useMemo, useState } from "react";
import { cn } from "@/lib/utils";
import { SegmentedControl } from "./segmented-control";
import "./moonlit.css";
import "./table-picker.css";

/*
 * Table picker that says what it is like to sit there.
 *
 * A plan with free tables in green tells you where you can sit and nothing about whether you will hear one another.
 * The people who work there know: this one is by the kitchen, that one has the evening light, and the one in the
 * corner is wanted again at nine. So the noise is drawn on the floor, the light comes in at the windows by the hour,
 * and every table says how loud, how light and how long.
 */

export type DiningTable = {
  id: string;
  /** The middle of it, on a plan 440 by 300. */
  x: number;
  y: number;
  seats: number;
  /** Long tables lie along the wall. */
  long?: boolean;
  /** When it is taken: [["19:30", "21:30"]]. */
  taken?: [string, string][];
};
export type Noise = { x: number; y: number; /** 0 to 1. */ loud: number; name: string; from?: string };
export type TablePickerProps = {
  tables: DiningTable[];
  value?: string | null;
  defaultValue?: string | null;
  onValueChange?: (id: string, about: { hour: string; until: string | null; loud: number }) => void;
  /** How many are coming. */
  party?: number;
  defaultParty?: number;
  onPartyChange?: (n: number) => void;
  /** "19:30". */
  time?: string;
  defaultTime?: string;
  onTimeChange?: (time: string) => void;
  /** Kitchen, bar, speakers. */
  noises?: Noise[];
  /** Panes in the left wall: from, to. */
  windows?: [number, number][];
  door?: { x: number; y: number };
  /** When it gets dark: "20:15". */
  dark?: string;
  opens?: string;
  shuts?: string;
  label?: string;
  className?: string;
};

const mins = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
const clock = (m: number) => `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`;
const [W, H] = [440, 300];
const STAY = 45; // less than this before it is wanted again is no use to anybody
const PARTY = ["1", "2", "3", "4", "6", "8"];

export function TablePicker({ tables, value: valueProp, defaultValue = null, onValueChange, party: partyProp, defaultParty = 2, onPartyChange, time: timeProp, defaultTime = "19:00", onTimeChange, noises = [], windows = [], door, dark = "20:15", opens = "17:00", shuts = "23:00", label = "Your table", className }: TablePickerProps) {
  const [own, setOwn] = useState(defaultValue);
  const value = valueProp === undefined ? own : valueProp;
  const [ownParty, setOwnParty] = useState(defaultParty);
  const party = partyProp ?? ownParty;
  const [ownTime, setOwnTime] = useState(defaultTime);
  const now = mins(timeProp ?? ownTime);
  const [look, setLook] = useState<string | null>(null);
  const id = useId();
  const sunset = mins(dark);
  /** 1 by day, and gone half an hour after sunset. */
  const day = Math.min(1, Math.max(0, (sunset + 30 - now) / 110));

  const seen = useMemo(() => {
    const busy = tables.filter((t) => t.taken?.some(([a, b]) => now >= mins(a) && now < mins(b)));
    return new Map(
      tables.map((t) => {
        const near = (x: number, y: number, r: number) => 1 / (1 + (Math.hypot(t.x - x, t.y - y) / r) ** 2);
        const loud = noises.reduce((n, s) => n + (s.from && now < mins(s.from) ? 0 : s.loud * near(s.x, s.y, 74)), 0) + busy.reduce((n, b) => n + (b === t ? 0 : b.seats * 0.034 * near(b.x, b.y, 66)), 0.08);
        const pane = Math.min(...windows.map(([a, b]) => Math.hypot(t.x, t.y < a ? a - t.y : t.y > b ? t.y - b : 0)), 999);
        const taken = busy.includes(t);
        const next = (t.taken ?? []).map(([a]) => mins(a)).filter((a) => a > now).sort((a, b) => a - b)[0];
        const long = (next ?? mins(shuts)) - now;
        const why = taken ? "taken" : t.seats < party ? `seats ${t.seats}` : long < STAY ? `wanted at ${clock(next)}` : t.seats > party + 3 ? "kept for more people" : "";
        return [t.id, { t, loud: Math.min(1, loud), sill: pane < 90, light: pane < 90 ? day : pane < 170 ? day * 0.5 : day * 0.2, draught: !!door && Math.hypot(t.x - door.x, t.y - door.y) < 78, taken, until: next ?? null, long, why }] as const;
      }),
    );
  }, [tables, noises, windows, door, now, party, day, shuts]);
  type Seen = NonNullable<ReturnType<typeof seen.get>>;

  const chosen = value ? seen.get(value) : undefined;
  const shown = (look ? seen.get(look) : undefined) ?? chosen;
  const say = (s: Seen) => ({
    loud: s.loud < 0.24 ? "Quiet. You can talk low" : s.loud < 0.42 ? "Lively. A normal voice will do" : "Loud. You will lean in to hear",
    light: s.sill ? (now < sunset ? `By the window, light until ${dark}` : "By the window, dark by now") : s.light > 0.3 ? "Some daylight" : "By lamplight",
    long: s.until === null ? "Yours for the evening" : `Yours until ${clock(s.until)}`,
  });
  const choose = (t: string) => {
    const s = seen.get(t)!;
    if (s.why) return;
    if (valueProp === undefined) setOwn(t);
    onValueChange?.(t, { hour: clock(now), until: s.until === null ? null : clock(s.until), loud: s.loud });
  };
  const free = [...seen.values()].filter((s) => !s.why);
  const setTime = (t: string) => {
    if (timeProp === undefined) setOwnTime(t);
    onTimeChange?.(t);
  };
  /** When there is nothing now: the nearest time there is something for so many. */
  const next = useMemo(() => {
    const fits = (at: number) =>
      tables.some((t) => {
        if (t.seats < party || t.seats > party + 3) return false;
        const until = Math.min(mins(shuts), ...(t.taken ?? []).map(([a]) => mins(a)).filter((a) => a > at));
        return until - at >= STAY && !t.taken?.some(([a, b]) => at >= mins(a) && at < mins(b));
      });
    const times = Array.from({ length: Math.floor((mins(shuts) - 60 - mins(opens)) / 15) + 1 }, (_, i) => mins(opens) + i * 15).filter(fits);
    return times.sort((a, b) => Math.abs(a - now) - Math.abs(b - now))[0];
  }, [tables, party, now, opens, shuts]);
  const best = {
    Quietest: [...free].sort((a, b) => a.loud - b.loud)[0],
    Lightest: [...free].sort((a, b) => b.light - a.light || a.loud - b.loud)[0],
    Longest: [...free].sort((a, b) => b.long - a.long || a.loud - b.loud)[0],
  };

  /** A table from above, with its chairs. Somebody is in them if it is taken. */
  const draw = (s: Seen) => {
    const { t } = s;
    const r = 11 + t.seats * 1.5;
    const half = t.seats * 9.5;
    const chairs = t.long
      ? Array.from({ length: t.seats }, (_, i) => ({ x: -half + ((Math.floor(i / 2) + 0.5) * half * 2) / Math.ceil(t.seats / 2), y: i % 2 ? 21 : -21 }))
      : Array.from({ length: t.seats }, (_, i) => {
          const a = (i / t.seats) * Math.PI * 2 + (t.seats === 2 ? Math.PI / 2 : Math.PI / 4);
          return { x: Math.cos(a) * (r + 6.5), y: Math.sin(a) * (r + 6.5) };
        });
    return (
      <>
        {chairs.map((c, i) => (
          <circle key={i} cx={c.x} cy={c.y} r="5.500" className="moon-tables-chair" />
        ))}
        {t.long ? <rect x={-half} y={-15} width={half * 2} height={30} rx={5} className="moon-tables-top" /> : <circle r={r} className="moon-tables-top" />}
        <text y="4.300">{t.id}</text>
      </>
    );
  };

  return (
    <div role="group" aria-label={label} className={cn("moon-tables", className)} data-slot="moon-tables">
      <div className="moon-tables-plan" role="radiogroup" aria-label={label} dir="ltr" onPointerLeave={() => setLook(null)}>
        <svg viewBox={`0 0 ${W} ${H}`} aria-hidden>
          <rect width={W} height={H} className="moon-tables-floor" />
          <path d={Array.from({ length: 11 }, (_, i) => `M0 ${i * 27 + 14}H${W}`).join("")} className="moon-tables-boards" />
          {/* what comes in at the windows, lower and longer as the evening goes on */}
          <g className="moon-tables-light" style={{ opacity: day }}>
            {windows.map(([a, b]) => {
              const far = 70 + 90 * (1 - day);
              const drop = 26 + 18 * (1 - day);
              return <path key={a} d={`M7 ${a}L${far} ${a + drop}V${b + drop + 8}L7 ${b}Z`} />;
            })}
          </g>
          {/* noise, as rings on the floor. They are as many as it is loud */}
          <g className="moon-tables-noise">
            {noises
              .filter((n) => !n.from || now >= mins(n.from))
              .flatMap((n) => Array.from({ length: Math.round(n.loud * 9) }, (_, i) => <circle key={`${n.name}${i}`} cx={n.x} cy={n.y} r={17 + i * 14.500} style={{ opacity: 0.5 * (1 - i / (n.loud * 9 + 1)) }} />))}
          </g>
          <path d={`M3.500 0V${H}`} className="moon-tables-wall" />
          {windows.map(([a, b]) => (
            <path key={a} d={`M3.500 ${a}V${b}`} className="moon-tables-pane" />
          ))}
          {door && <path d={`M${door.x - 17} ${H}v-3h34v3M${door.x - 17} ${H - 3}a34 34 0 0 1 34-31`} className="moon-tables-door" />}
          {noises.map((n) => (
            <text key={n.name} x={Math.min(W - 9, Math.max(9, n.x))} y={n.y < 30 ? 15 : n.y + 4} textAnchor={n.x > W - 60 ? "end" : n.x < 60 ? "start" : "middle"} className="moon-tables-place">
              {n.name}
            </text>
          ))}
          {[...seen.values()].map((s) => (
            <g key={s.t.id} transform={`translate(${s.t.x} ${s.t.y})`} className="moon-tables-table" data-on={s.t.id === value ? "" : undefined} data-look={look === s.t.id ? "" : undefined} data-taken={s.taken ? "" : undefined} data-off={s.why && !s.taken ? "" : undefined}>
              {draw(s)}
            </g>
          ))}
        </svg>
        {[...seen.values()].map((s) => {
          const w = say(s);
          const [rx, ry] = s.t.long ? [s.t.seats * 9.5 + 4, 27] : [24, 24];
          return (
            <button
              key={s.t.id}
              type="button"
              role="radio"
              aria-checked={s.t.id === value}
              aria-disabled={s.why ? true : undefined}
              tabIndex={(value ? s.t.id === value : s === free[0]) ? 0 : -1}
              aria-label={`Table ${s.t.id}, ${s.why || `seats ${s.t.seats}. ${w.loud}. ${w.light}. ${w.long}`}`}
              style={{ left: `${((s.t.x - rx) / W) * 100}%`, top: `${((s.t.y - ry) / H) * 100}%`, width: `${((rx * 2) / W) * 100}%`, height: `${((ry * 2) / H) * 100}%` }}
              onPointerEnter={(e) => e.pointerType === "mouse" && setLook(s.t.id)}
              onFocus={(e) => e.currentTarget.matches(":focus-visible") && setLook(s.t.id)}
              onBlur={() => setLook(null)}
              onClick={() => choose(s.t.id)}
              onKeyDown={(e) => {
                const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
                if (!d) return;
                e.preventDefault();
                // to the nearest table that way, free or not, so that the room can be walked round
                const to = tables
                  .map((t, i) => ({ i, on: (t.x - s.t.x) * d[0] + (t.y - s.t.y) * d[1], off: Math.abs((t.x - s.t.x) * d[1] + (t.y - s.t.y) * d[0]) }))
                  .filter((t) => t.on > 6)
                  .sort((a, b) => a.on + a.off * 2 - b.on - b.off * 2)[0];
                if (to) e.currentTarget.parentElement!.querySelectorAll<HTMLElement>("button")[to.i].focus();
              }}
            />
          );
        })}
      </div>
      <div className="moon-tables-set">
        <SegmentedControl
          label="How many"
          options={PARTY}
          value={String(party)}
          onValueChange={(n) => {
            if (partyProp === undefined) setOwnParty(Number(n));
            onPartyChange?.(Number(n));
          }}
        />
        <label>
          <input
            type="range"
            aria-label="Time"
            aria-valuetext={clock(now)}
            min={mins(opens)}
            max={mins(shuts) - 60}
            step={15}
            value={now}
            onChange={(e) => setTime(clock(Number(e.target.value)))}
          />
          <span aria-hidden>{clock(now)}</span>
        </label>
      </div>
      <div className="moon-tables-foot">
        <div role="status">
          {shown ? (
            <>
              <b>
                Table {shown.t.id}
                <span>{shown.why && `, ${shown.why}`}</span>
              </b>
              {!shown.taken && (
                <ul>
                  <li>
                    {shown.loud < 0.42 ? <Volume1 aria-hidden /> : <Volume2 aria-hidden />}
                    {say(shown).loud}
                  </li>
                  <li>
                    {shown.sill && now < sunset ? <Sun aria-hidden /> : <Lamp aria-hidden />}
                    {say(shown).light}
                  </li>
                  <li>
                    <Hourglass aria-hidden />
                    {say(shown).long}
                  </li>
                  {shown.draught && (
                    <li>
                      <DoorOpen aria-hidden />
                      By the door, with a draught
                    </li>
                  )}
                </ul>
              )}
            </>
          ) : (
            <>
              <b>{free.length ? `${free.length} table${free.length > 1 ? "s" : ""} for ${party} at ${clock(now)}` : `Nothing for ${party} at ${clock(now)}`}</b>
              <ul>
                <li>{free.length ? "The rings are how far the noise carries" : next === undefined ? "Nor at any other time this evening" : `The nearest is at ${clock(next)}`}</li>
              </ul>
            </>
          )}
        </div>
        <span className="moon-tables-best" id={id} role="group" aria-label="Find me the">
          {!free.length && next !== undefined && (
            <button type="button" className="moon-target" onClick={() => (setLook(null), setTime(clock(next)))}>
              Go to {clock(next)}
            </button>
          )}
          {(free.length > 0 || next === undefined) && Object.entries(best).map(([name, s]) => (
            <button key={name} type="button" className="moon-target" disabled={!s} aria-pressed={!!s && s.t.id === value} data-on={s && s.t.id === value ? "" : undefined} onClick={() => s && (setLook(null), choose(s.t.id))}>
              {name}
            </button>
          ))}
        </span>
      </div>
    </div>
  );
}
