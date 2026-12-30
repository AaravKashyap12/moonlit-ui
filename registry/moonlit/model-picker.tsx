"use client";

import { Radio } from "@base-ui/react/radio";
import { RadioGroup } from "@base-ui/react/radio-group";
import { ChevronDown } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { Button } from "./button";
import { costOf, holdsOf, waitOf, type ModelAsk, type ModelChoice } from "./model-cost";
import { Popover, PopoverContent, PopoverTrigger } from "./popover";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./model-picker.css";

/*
 * Model picker: what choosing costs you, for the question you're asking.
 *
 * "£12 for a million tokens" and "slower" are nothing you can feel. Here each
 * price is for the question that's written, and each wait is run for you, at
 * its real speed: they all set off as it opens, and the quick one is home while
 * the slow one is still thinking. Point at one to run it again.
 */

export { costOf, holdsOf, waitOf, type ModelAsk, type ModelChoice } from "./model-cost";
type Words = {
  title: string;
  model: string;
  money: (pounds: number) => string;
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

/** The models, with what each would cost and how long it would take over this question. */
export function ModelChoices({ models, ask, month, value, onChange, words: wordsProp, className, ...props }: ModelChoicesProps) {
  const uid = useId();
  const words = { ...WORDS, ...wordsProp };
  const [near, setNear] = useState<string | null>(null);
  const longest = Math.max(...models.filter((m) => holdsOf(m, ask) === 1).map((m) => waitOf(m, ask)), 0.1);
  const chosen = models.find((m) => m.id === value);
  const shown = models.find((m) => m.id === near) ?? chosen;
  const by = shown && chosen && month ? costOf(shown, month) - costOf(chosen, month) : 0;
  return (
    <div data-slot="moon-model-choices" className={cn("moon-model", className)} {...props}>
      <p id={`${uid}-title`} className="moon-model-title">
        {words.title}
      </p>
      <RadioGroup aria-labelledby={`${uid}-title`} value={value} onValueChange={(v) => onChange(v as string)} className="moon-model-list">
        {models.map((m) => {
          const part = holdsOf(m, ask);
          const fits = part === 1;
          return (
            <label key={m.id} data-chosen={m.id === value || undefined} data-short={!fits || undefined} className="moon-model-row" onPointerEnter={(e) => e.pointerType === "mouse" && setNear(m.id)} onPointerLeave={() => setNear(null)}>
              <Radio.Root value={m.id} disabled={!fits} aria-labelledby={`${uid}-${m.id}`} aria-describedby={`${uid}-${m.id}-more`} className="moon-model-dot" onFocus={(e) => e.currentTarget.matches(":focus-visible") && setNear(m.id)} onBlur={() => setNear(null)}>
                <Radio.Indicator />
              </Radio.Root>
              <strong id={`${uid}-${m.id}`}>{m.name}</strong>
              {fits && <span className="moon-model-price">{words.money(costOf(m, ask))}</span>}
              <span id={`${uid}-${m.id}-more`} className="moon-model-note">
                {fits ? m.note : words.short(part)}
                {fits && <span className="sr-only">{`. ${words.money(costOf(m, ask))}, ${words.wait(words.seconds(waitOf(m, ask)), words.seconds(m.first))}`}</span>}
              </span>
              {fits && <Wait model={m} ask={ask} longest={longest} again={near === m.id} words={words} />}
            </label>
          );
        })}
      </RadioGroup>
      {(models.some((m) => m.record) || month) && shown && (
        <div className="moon-model-foot">
          {models.some((m) => m.record) && <p>{shown.record ?? "\u00a0"}</p>}
          {month && (
            <p>
              {words.month(words.money(costOf(shown, month)))}
              {Math.abs(by) >= 0.01 && <span>{by > 0 ? words.more(words.money(by)) : words.less(words.money(-by))}</span>}
            </p>
          )}
        </div>
      )}
    </div>
  );
}

/** The wait, run at the speed it really has. Drawn straight to the page, since nothing else has to know. */
function Wait({ model, ask, longest, again, words }: { model: ModelChoice; ask: ModelAsk; longest: number; again: boolean; words: Words }) {
  const el = useRef<HTMLSpanElement>(null);
  const time = useRef<HTMLSpanElement>(null);
  const say = useRef(words);
  useEffect(() => {
    say.current = words;
  });
  const wait = waitOf(model, ask);
  const last = useRef(again);
  useEffect(() => {
    // it runs when it opens and when it's pointed at, and not when the pointer goes
    const left = last.current && !again;
    last.current = again;
    if (left || !el.current || !time.current || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const [bar, text] = [el.current, time.current];
    const start = performance.now();
    let raf = 0;
    const step = (t: number) => {
      const s = Math.min(wait, Math.max(0, (t - start) / 1000));
      bar.style.setProperty("--model-run", String(s / wait));
      text.textContent = s === wait ? say.current.seconds(wait) : say.current.running(s, wait);
      bar.toggleAttribute("data-running", s < wait);
      if (s < wait) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      bar.style.removeProperty("--model-run");
      bar.removeAttribute("data-running");
      text.textContent = say.current.seconds(wait);
    };
  }, [again, wait]);
  return (
    <span className="moon-model-wait" aria-hidden>
      <span ref={el} style={{ width: `${(wait / longest) * 100}%`, "--model-first": `${(model.first / wait) * 100}%` } as React.CSSProperties}>
        <i />
      </span>
      <span ref={time}>{words.seconds(wait)}</span>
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
