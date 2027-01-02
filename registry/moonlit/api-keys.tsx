"use client";

import { Plus, Undo2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { CheckboxItem } from "./checkbox";
import { Told } from "./count";
import { CopyButton } from "./copy-button";
import { CutKey } from "./cut-key";
import { Field, FieldError, FieldLabel } from "./field";
import { Input } from "./input";
import { Switch } from "./switch";
import "./moonlit.css";
import "./block.css";
import "./api-keys.css";

/*
 * API keys, and what would stop.
 *
 * Nobody ever takes an old key away, because nobody knows what it is holding up. So each is a key that is cut by its
 * own use, a tooth for every week, and lies in a place of its own with what has been using it by name. One that nobody
 * has used for months has gone to rust. Switch one off and it says first what would stop, and offers to try it for
 * five minutes: if somebody shouts, it comes back by itself. What is switched off leaves its place empty, and the ones
 * that nothing has used since the summer can all go at once. They are kept for a week in case.
 */

export type ApiKey = {
  id: string;
  name: string;
  /** The last four letters of it. */
  ends: string;
  made?: Date;
  /** Calls on each of the last days, the oldest first. */
  calls: number[];
  /** What has been using it, by name. */
  uses?: string[];
  /** What it may do. */
  can?: string[];
};
export type ApiKeysProps = Omit<React.ComponentProps<"section">, "children"> & {
  keys?: ApiKey[];
  /** What a new one can be allowed. */
  scopes?: { id: string; label: string; note?: string }[];
  now?: Date;
  /** Minutes that a trial lasts, and days that one is kept after it is switched off. */
  trial?: number;
  keep?: number;
  /** Unused for so many days is idle. */
  idle?: number;
  onSwitch?: (id: string, on: boolean, trial?: boolean) => void;
  /** Make one, and return the whole of it. It is shown once. */
  onMake?: (key: { name: string; can: string[] }) => Promise<string> | string;
  locale?: string;
};

const NUMBERS = ["None", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine"];

/** Every key, what has used it, and a way to find out if anybody would miss it. */
export function ApiKeys({ keys: given = KEYS, scopes = SCOPES, now = new Date(2026, 11, 31), trial = 5, keep = 7, idle = 45, onSwitch, onMake = sample, locale = "en-GB", className, ...props }: ApiKeysProps) {
  const [keys, setKeys] = useState(given);
  const [off, setOff] = useState<Record<string, "off" | number>>({});
  /** The one that is about to be switched off, and would be missed. */
  const [asking, setAsking] = useState<string | null>(null);
  const [making, setMaking] = useState(false);
  const [name, setName] = useState("");
  const [can, setCan] = useState<string[]>([scopes[0].id]);
  const [wrong, setWrong] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [secret, setSecret] = useState<{ name: string; text: string } | null>(null);
  const [clock, setClock] = useState(0);
  const uid = useId();
  /** A cap keeps its colour when a new key is put before it. */
  const capOf = (id: string) => {
    const at = given.findIndex((k) => k.id === id);
    return at >= 0 ? at : given.length + keys.length - 1 - keys.findIndex((k) => k.id === id);
  };
  const input = useRef<HTMLInputElement>(null);

  const count = new Intl.NumberFormat(locale);
  const day = new Intl.DateTimeFormat(locale, { day: "numeric", month: "long" });
  const names = new Intl.ListFormat(locale, { type: "conjunction" });
  const quiet = (k: ApiKey) => {
    const last = k.calls.findLastIndex((c) => c > 0);
    return last < 0 ? k.calls.length : k.calls.length - 1 - last;
  };
  const spare = keys.filter((k) => k.calls.length >= idle && quiet(k) >= idle);
  const left = spare.filter((k) => off[k.id] === undefined);
  const daily = (k: ApiKey) => Math.round(k.calls.slice(-14).reduce((a, b) => a + b, 0) / Math.min(14, Math.max(1, k.calls.length)));

  /* one that is being tried comes back when its time is up */
  const trying = Object.entries(off).filter((e): e is [string, number] => typeof e[1] === "number");
  const soonest = trying.length ? Math.min(...trying.map(([, t]) => t)) : null;
  useEffect(() => {
    if (soonest === null) return;
    const tick = () => {
      setClock(Date.now());
      setOff((o) => (Object.values(o).some((t) => typeof t === "number" && t <= Date.now()) ? Object.fromEntries(Object.entries(o).filter(([, t]) => typeof t !== "number" || t > Date.now())) : o));
    };
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [soonest]);

  const turn = (ids: string[], to: "on" | "off" | "trial") => {
    setAsking(null);
    setOff((o) => {
      const next = { ...o };
      for (const id of ids) {
        if (to === "on") delete next[id];
        else next[id] = to === "off" ? "off" : Date.now() + trial * 6e4;
      }
      return next;
    });
    for (const id of ids) onSwitch?.(id, to === "on", to === "trial");
  };
  const make = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setWrong("What will use it? You’ll be glad of it in a year.");
      return input.current?.focus();
    }
    setBusy(true);
    const text = await onMake({ name: name.trim(), can });
    setBusy(false);
    setKeys((l) => [{ id: `new-${l.length}`, name: name.trim(), ends: text.slice(-4), made: now, calls: [], can }, ...l]);
    setSecret({ name: name.trim(), text });
    setMaking(false);
    setName("");
  };

  const first = !keys.length ? "keys. Nothing gets in but you." : left.length ? `of your ${keys.length} keys ${left.length === 1 ? "hasn’t" : "haven’t"} been used for months.` : spare.length ? "that nobody uses, now." : "that nobody uses.";
  const second = !keys.length ? "A key lets one program in without you." : left.length ? "Each of them can still do everything it ever could." : spare.length ? `We’ll keep the ${spare.length === 1 ? "one" : (NUMBERS[spare.length] ?? spare.length).toString().toLowerCase()} you switched off for ${keep} days, in case.` : `All ${keys.length} of your keys are in use.`;

  return (
    <section data-slot="moon-api-keys" aria-label="API keys" className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="moon-panel px-4 pt-3.5 pb-4 @[560px]:px-5 @[560px]:pt-4">
        <Told
          to={left.length}
          ms={400}
          said={`${left.length} ${first} ${second}`}
          action={
            <span className="flex flex-wrap gap-2">
              {spare.length > 0 && (
                <Button size="sm" variant={left.length ? "primary" : "secondary"} register={false} className="h-auto min-h-9 max-w-full shrink [&>span]:py-1.5" onClick={() => turn((left.length ? left : spare).map((k) => k.id), left.length ? "off" : "on")}>
                  {left.length ? "Switch those off" : "Put them back"}
                </Button>
              )}
              <Button size="sm" variant="secondary" register={false} className="h-auto min-h-9 max-w-full shrink [&>span]:py-1.5" aria-expanded={making} onClick={() => (setMaking(!making), setSecret(null))}>
                <Plus /> New key
              </Button>
            </span>
          }
        >
          {first}
          <span className="block">{second}</span>
        </Told>

        {making && (
          <form noValidate onSubmit={make} className="moon-arrive mt-4 grid grid-cols-[minmax(0,1fr)] gap-4 border-t border-border pt-4 @[620px]:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
            <Field invalid={!!wrong}>
              <FieldLabel>What will use it?</FieldLabel>
              <Input ref={input} name="name" value={name} placeholder="The till in the shop" onChange={(e) => (setName(e.target.value), setWrong(null))} className="h-10" />
              <FieldError match={!!wrong}>{wrong}</FieldError>
            </Field>
            <div role="group" aria-label="What may it do?">
              <p className="mb-2 text-[13px] font-[540]">What may it do?</p>
              <div className="grid gap-2">
                {scopes.map((s) => (
                  <CheckboxItem key={s.id} checked={can.includes(s.id)} onCheckedChange={(on) => setCan((c) => (on ? [...c, s.id] : c.filter((x) => x !== s.id)))}>
                    {s.label}
                    {s.note && <span className="text-muted-foreground"> {s.note}</span>}
                  </CheckboxItem>
                ))}
              </div>
            </div>
            <div className="flex flex-wrap gap-2 @[620px]:col-span-2">
              <Button type="submit" loading={busy} disabled={!can.length}>
                Make it
              </Button>
              <Button type="button" variant="ghost" register={false} onClick={() => setMaking(false)}>
                Not now
              </Button>
            </div>
          </form>
        )}
        {secret && (
          <div className="moon-api-secret moon-arrive mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3" role="status">
            <div className="min-w-0 flex-1 basis-[240px]">
              <p className="font-[560]">{secret.name}. Copy it now, as we can’t show it again.</p>
              <p className="mt-0.5 font-mono text-[13px]/[20px] break-all">{secret.text}</p>
            </div>
            <CopyButton variant="label" value={secret.text} label="Copy the key" />
          </div>
        )}
      </div>

      <div className="moon-keycase mt-[5px]">
        <ul>
        {keys.map((k) => {
          const is = off[k.id];
          const days = quiet(k);
          const live = daily(k) > 0;
          const secs = typeof is === "number" ? Math.max(0, Math.round((is - (clock || is)) / 1000)) : 0;
          return (
            <li key={k.id} className="moon-keycase-one">
              <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-6 gap-y-2 @[660px]:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_106px]">
                <div className="min-w-0">
                  <p className="flex flex-wrap items-baseline gap-x-2">
                    <span className={cn("text-[14px]/[20px] font-[560] transition-colors duration-300", is !== undefined && "text-muted-foreground")}>{k.name}</span>
                    <span className="sr-only">ending in {k.ends}</span>
                  </p>
                  <p className="text-[13px]/[18px] text-pretty text-muted-foreground tabular-nums">
                    {is === "off"
                      ? `Off. Gone for good on ${day.format(now.getTime() + keep * 864e5)}`
                      : typeof is === "number"
                        ? `Off for ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")} more, then it comes back`
                        : !k.calls.length
                          ? "Made just now, and not used yet"
                          : live
                            ? `${count.format(daily(k))} a day${k.uses?.length ? `, from ${names.format(k.uses)}` : ""}`
                            : days >= k.calls.length
                              ? `Not used once in ${k.calls.length} days`
                              : `Nothing has used it for ${days} days`}
                  </p>
                </div>
                <div className="order-last col-span-2 @[660px]:order-none @[660px]:col-span-1">
                  <CutKey id={`${uid}-${k.id}`} days={k.calls} ends={k.ends} cap={capOf(k.id)} idle={k.calls.length >= idle && days >= idle} out={is !== undefined} />
                </div>
                {is === undefined ? (
                  <Switch size="sm" checked className="justify-self-end" aria-label={`${k.name} on`} onCheckedChange={() => (live ? setAsking(asking === k.id ? null : k.id) : turn([k.id], "off"))} />
                ) : (
                  <Button variant="secondary" size="sm" className="justify-self-end" register={false} onClick={() => turn([k.id], "on")} aria-label={`Put back ${k.name}`}>
                    <Undo2 /> Put back
                  </Button>
                )}
              </div>
              {asking === k.id && (
                <div className="moon-keycase-ask moon-arrive" role="alert">
                  <p className="text-pretty">
                    <span className="font-[570]">{k.uses?.length ? `${names.format(k.uses).replace(/^./, (c) => c.toUpperCase())} would stop.` : "Something would stop."}</span> That is {count.format(daily(k))} calls a day.
                  </p>
                  <div className="mt-2.5 flex flex-wrap gap-2">
                    <Button size="sm" register={false} className="h-auto min-h-8 max-w-full shrink [&>span]:py-1" onClick={() => turn([k.id], "trial")}>
                      Try it for {trial} minutes
                    </Button>
                    <Button size="sm" variant="secondary" register={false} className="h-auto min-h-8 max-w-full shrink [&>span]:py-1" onClick={() => turn([k.id], "off")}>
                      Switch it off
                    </Button>
                    <Button size="sm" variant="ghost" register={false} onClick={() => setAsking(null)}>
                      Leave it on
                    </Button>
                  </div>
                </div>
              )}
            </li>
          );
        })}
        {!keys.length && (
          <li className="moon-keycase-one grid items-center gap-x-6 gap-y-2 text-muted-foreground @[660px]:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)_106px]">
            <p className="text-pretty">There are none yet. Make one when something needs to get in.</p>
            <CutKey id={`${uid}-none`} days={[]} out />
          </li>
        )}
        </ul>
        {keys.some((k) => k.calls.length > 0) && <p className="moon-keycase-foot">A tooth for each week, as tall as the key was used.</p>}
      </div>
    </section>
  );
}

/** A made up one. Yours comes from your server. */
const sample = () => `sample_${Array.from({ length: 28 }, () => "abcdefghjkmnpqrstuvwxyz23456789"[Math.floor(Math.random() * 31)]).join("")}`;

/* ---- a sample of five ---- */
const SCOPES = [
  { id: "read", label: "Read", note: "what is there" },
  { id: "write", label: "Write", note: "new things, and change them" },
  { id: "delete", label: "Take away", note: "for good" },
];
const calls = (seed: number, of: (i: number, r: number) => number) => {
  let s = seed;
  return Array.from({ length: 90 }, (_, i) => Math.max(0, Math.round(of(i, ((s = (s * 16807) % 2147483647) - 1) / 2147483646))));
};
export const SAMPLE_KEYS: ApiKey[] = [
  { id: "1", name: "The website", ends: "4kq7", calls: calls(3, (i, r) => (820 + i * 6) * (0.8 + r * 0.4) * ((i + 3) % 7 > 4 ? 0.55 : 1)), uses: ["the front page", "the search box"] },
  { id: "2", name: "Nightly report", ends: "9mzt", calls: calls(5, (_, r) => 24 + r * 3), uses: ["the report at two in the morning"] },
  { id: "3", name: "Test, do not use", ends: "c2hd", calls: calls(7, (i, r) => (i < 9 ? r * 60 : 0)), uses: ["somebody’s laptop"] },
  { id: "4", name: "The till", ends: "w8ra", calls: calls(11, (i, r) => ((i + 3) % 7 === 6 ? 0 : 140 * (0.7 + r * 0.6))), uses: ["the till in the shop"] },
  { id: "5", name: "Old telephone app", ends: "j5vn", calls: calls(13, (i, r) => (i < 34 ? (34 - i) * 9 * (0.5 + r) : 0)), uses: ["version 2 of the app"] },
];
const KEYS = SAMPLE_KEYS;
