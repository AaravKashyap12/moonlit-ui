"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "./button";
import { costOf, holdsOf, waitOf, type ModelAsk, type ModelChoice } from "./model-cost";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { coinFor, pour, SandTimer, sizeOf, type Coin } from "./sand-timer";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./model-picker.css";

/*
 * Model picker: what choosing costs you, for the question you're asking.
 *
 * "£12 for a million tokens" and "slower" are nothing you can feel. So each model is a sand timer, with as much sand
 * in it as the seconds it would take over this question, and beside it are the coins it would cost. They are all
 * turned over as it opens and run at their real speed: the quick one is done while the slow one is still on the pale
 * sand, which is the time before the first word. Point at one to turn it over again. One that can't hold the question
 * is full to the top, and what it can't hold lies in a heap beside it.
 */

export { costOf, holdsOf, waitOf, type ModelAsk, type ModelChoice } from "./model-cost";
type Words = {
  title: string;
  model: string;
  money: (pounds: number) => string;
  /** When it costs nothing. */
  free: string;
  seconds: (s: number) => string;
  /** While it runs: "2 of 24 s". */
  running: (s: number, of: number) => string;
  /** Beside the wait, for those who can't see the bar. */
  wait: (seconds: string, first: string) => string;
  short: (part: number) => string;
  month: (cost: string) => string;
  more: (by: string) => string;
  less: (by: string) => string;
};
const money = (n: number) => (n < 0.0995 ? `${n < 0.00095 ? "0.1" : (n * 100).toFixed(1).replace(/\.0$/, "")}p` : n < 0.995 ? `${Math.round(n * 100)}p` : `£${n.toLocaleString("en-GB", n < 20 ? { minimumFractionDigits: 2, maximumFractionDigits: 2 } : { maximumFractionDigits: 0 })}`);
const seconds = (s: number) => (s < 9.95 ? `${s.toFixed(1)} s` : s < 90 ? `${Math.round(s)} s` : `${Math.round(s / 60)} min`);
const WORDS: Words = {
  title: "For this question",
  model: "Model",
  money,
  free: "Free",
  seconds,
  running: (s, of) => `${of < 9.95 ? s.toFixed(1) : Math.floor(s)} of ${seconds(of)}`,
  wait: (all, first) => `about ${all}, the first word after ${first}`,
  short: (part) => `Too long for this one. It can hold ${Math.floor(part * 100)}% of it`,
  month: (cost) => `About ${cost} a month`,
  more: (by) => `${by} more than now`,
  less: (by) => `${by} less than now`,
};

export type ModelChoicesProps = Omit<React.ComponentProps<"div">, "children" | "onChange"> & {
  models: ModelChoice[];
  /** The question as it's written now, with everything that goes with it. */
  ask: ModelAsk;
  /** What you ask in a usual month, all together. */
  month?: ModelAsk;
  value: string;
  onChange: (id: string) => void;
  words?: Partial<Words>;
};

/** How big a timer stands: what's in it goes by the seconds, so how tall it is goes by their cube root. */
const sizeFor = (wait: number, longest: number) => 1.44 * Math.max(0.42, Math.cbrt(wait / longest));
/** How many stand side by side before there's a second shelf. */
const acrossFor = (n: number) => (n <= 4 ? n : Math.ceil(n / Math.ceil(n / 4)));
const SANDS = 6;

/** The models, with what each would cost and how long it would take over this question. */
export function ModelChoices({ models, ask, month, value, onChange, words: wordsProp, className, ...props }: ModelChoicesProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const [near, setNear] = useState<string | null>(null);
  const able = models.filter((m) => holdsOf(m, ask) === 1);
  const longest = Math.max(...able.map((m) => waitOf(m, ask)), 0.1);
  const coin = coinFor(Math.max(...able.map((m) => costOf(m, ask) * 100), 0));
  const chosen = models.find((m) => m.id === value);
  const shown = models.find((m) => m.id === near) ?? chosen;
  const by = shown && chosen && month ? costOf(shown, month) - costOf(chosen, month) : 0;
  const price = (n: number) => (n > 0 ? words.money(n) : words.free);
  const pictures = models.map((m) => {
    const part = holdsOf(m, ask);
    return part === 1 ? { size: sizeFor(waitOf(m, ask), longest), coins: (costOf(m, ask) * 100) / coin } : { size: 0.72, over: part };
  });
  const across = acrossFor(models.length);
  return (
    <div data-slot="moon-model-choices" className={cn("moon-model", className)} {...props}>
      <p id={`${uid}-title`} className="moon-model-title">
        {words.title}
      </p>
      <RadioGroup
        aria-labelledby={`${uid}-title`}
        value={value}
        onValueChange={(v) => onChange(v as string)}
        className="moon-model-list"
        data-many={models.length > 3 || undefined}
        // each has the room its picture takes, and never less than its ticket does
        style={{ "--model-across": models.length <= 4 ? pictures.map((p) => `minmax(0, ${Math.max(86, sizeOf(p).wide + 8)}fr)`).join(" ") : `repeat(${across}, minmax(0, 1fr))` } as React.CSSProperties}
      >
        {models.map((m, i) => {
          const fits = holdsOf(m, ask) === 1;
          return (
            <label key={m.id} data-chosen={m.id === value || undefined} data-short={!fits || undefined} data-sand-colour={i % SANDS} className="moon-model-row" onPointerEnter={(e) => e.pointerType === "mouse" && setNear(m.id)} onPointerLeave={() => setNear(null)}>
              {fits ? (
                <Wait id={`${uid}-${m.id}-glass`} model={m} ask={ask} size={pictures[i]!.size} coins={pictures[i]!.coins!} coin={coin} again={near === m.id} chosen={m.id === value} words={words} price={price(costOf(m, ask))} name={<Name id={`${uid}-${m.id}`} more={`${uid}-${m.id}-more`} model={m} fits onNear={setNear} />} />
              ) : (
                <>
                  <span className="moon-model-picture" aria-hidden>
                    <SandTimer id={`${uid}-${m.id}-glass`} {...pictures[i]!} />
                  </span>
                  <span className="moon-model-ticket">
                    <Name id={`${uid}-${m.id}`} more={`${uid}-${m.id}-more`} model={m} fits={false} onNear={setNear} />
                  </span>
                </>
              )}
              <span id={`${uid}-${m.id}-more`} className="sr-only">
                {fits ? `${m.note}. ${price(costOf(m, ask))}, ${words.wait(words.seconds(waitOf(m, ask)), words.seconds(m.first))}` : words.short(holdsOf(m, ask))}
              </span>
            </label>
          );
        })}
      </RadioGroup>
      {shown && (
        <div className="moon-model-foot">
          <p>
            <strong>{holdsOf(shown, ask) === 1 ? shown.note : shown.name}</strong>
            {models.some((m) => m.record) && shown.record && <span>{shown.record}</span>}
          </p>
          {month && (
            <p>
              {words.month(price(costOf(shown, month)))}
              {Math.abs(by) >= 0.01 && <strong>{by > 0 ? words.more(words.money(by)) : words.less(words.money(-by))}</strong>}
            </p>
          )}
          {models.map((m) => {
            const part = holdsOf(m, ask);
            return (
              part < 1 && (
                <p key={m.id} aria-hidden>
                  <strong>{m.name}</strong>
                  <span>{words.short(part)}</span>
                </p>
              )
            );
          })}
        </div>
      )}
    </div>
  );
}

/** What's on a ticket first: the one to press, and its name. */
function Name({ id, more, model, fits, onNear }: { id: string; more: string; model: ModelChoice; fits: boolean; onNear: (id: string | null) => void }) {
  return (
    <>
      <Radio.Root value={model.id} disabled={!fits} aria-labelledby={id} aria-describedby={more} className="moon-model-dot" onFocus={(e) => e.currentTarget.matches(":focus-visible") && onNear(model.id)} onBlur={() => onNear(null)}>
        <Radio.Indicator />
      </Radio.Root>
      <strong id={id}>{model.name}</strong>
    </>
  );
}

/** How long it takes to turn one over. */
const TURN = 340;
const settle = (t: number) => 1 - (1 - t) ** 3;

/** The wait, run at the speed it really has. Drawn straight to the page, since nothing else has to know. */
function Wait({ id, model, ask, size, coins, coin, again, chosen, words, price, name }: { id: string; model: ModelChoice; ask: ModelAsk; size: number; coins: number; coin: Coin; again: boolean; chosen: boolean; words: Words; price: string; name: React.ReactNode }) {
  const el = useRef<HTMLSpanElement>(null);
  const glass = useRef<SVGSVGElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const say = useRef(words);
  useEffect(() => {
    say.current = words;
  });
  const wait = waitOf(model, ask);
  const first = Math.min(1, model.first / wait);
  const was = useRef({ opened: false, again, chosen });
  const busy = useRef(false);
  const stop = useRef(() => {});
  useEffect(() => {
    // it's turned over when they open, when it's pointed at, and when it's picked unless it's running already
    const now = was.current;
    was.current = { opened: true, again, chosen };
    const asked = !now.opened || (again && !now.again) || (chosen && !now.chosen && !busy.current);
    if (!asked || !glass.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    stop.current();
    const [svg, box, text] = [glass.current, el.current!, time.current!];
    const start = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const ms = Math.max(0, t - start);
      const s = Math.min(wait, ms / 1000);
      const turning = ms < TURN;
      pour(svg, turning ? 1 : s / wait, first, turning ? settle(ms / TURN) * 180 : 0);
      box.style.setProperty("--model-run", String(s / wait));
      text.textContent = s === wait ? say.current.seconds(wait) : say.current.running(s, wait);
      box.toggleAttribute("data-running", s < wait);
      busy.current = s < wait;
      if (s < wait) raf = requestAnimationFrame(step);
    };
    stop.current = () => {
      cancelAnimationFrame(raf);
      busy.current = false;
      stop.current = () => {};
      pour(svg, 1, first);
      box.style.removeProperty("--model-run");
      box.removeAttribute("data-running");
      text.textContent = say.current.seconds(wait);
    };
    raf = requestAnimationFrame(step);
  }, [again, chosen, wait, first]);
  useEffect(
    () => () => {
      stop.current();
      was.current.opened = false;
    },
    [wait, first],
  );
  return (
    <span ref={el} className="moon-model-wait">
      <span className="moon-model-picture" aria-hidden>
        <SandTimer ref={glass} id={id} size={size} first={first} coins={coins} coin={coin} />
      </span>
      <span className="moon-model-ticket">
        {name}
        <span className="moon-model-price" aria-hidden>{price}</span>
        <span ref={time} className="moon-model-time" aria-hidden>{words.seconds(wait)}</span>
      </span>
    </span>
  );
}

export type ModelPickerProps = ModelChoicesProps & { defaultOpen?: boolean };
/** A small button that says which model has it, and opens the choice. */
export function ModelPicker({ defaultOpen, className, ...props }: ModelPickerProps) {
  const words = { ...WORDS, ...props.words };
  const [open, setOpen] = useState(!!defaultOpen);
  const chosen = props.models.find((m) => m.id === props.value);
  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger
        render={
          <Button size="sm" variant="ghost" className={className} aria-label={`${chosen?.name ?? ""}, ${words.model}`}>
            {chosen?.name}
            <ChevronDown aria-hidden />
          </Button>
        }
      />
      <PopoverContent aria-label={words.model} align="end" className="moon-model-panel">
        <ModelChoices {...props} />
      </PopoverContent>
    </Popover>
  );
}
