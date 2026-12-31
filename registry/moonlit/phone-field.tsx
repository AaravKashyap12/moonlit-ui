"use client";

import { Combobox as BaseCombobox } from "@base-ui/react/combobox";
import { Check, ChevronDown } from "lucide-react";
import { useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { blanks, COUNTRIES, countryOf, doing, readPhone, timeIn, type Country, type PhoneReading } from "./phone-words";
import "./moonlit.css";
import "./phone-field.css";

/*
 * Phone number field that knows what is missing, and what time it is there.
 *
 * The places still to be filled are there as dots, grouped as that country writes its numbers, so a short number is
 * seen to be short. Below is a small window onto the sky where that phone is: before you ring Tokyo you see the moon.
 *
 * Type or paste it any way at all: +91, 0091, or with the 0 you dial at home. It never refuses a number.
 */

export { readPhone } from "./phone-words";
export type { PhoneReading } from "./phone-words";

export type PhoneFieldProps = {
  /** As it is kept: "+919876543210". */
  value?: string;
  defaultValue?: string;
  onValueChange?: (value: string, reading: PhoneReading) => void;
  /** Two letters: "GB". Until the number says otherwise. */
  defaultCountry?: string;
  /** Put at the top of the list. */
  first?: string[];
  label?: string;
  /** The window, and the time there. */
  time?: boolean;
  /** For the names of countries and the time. */
  locale?: string;
  name?: string;
  disabled?: boolean;
  /** Holds the clock still, for pictures and tests. */
  now?: Date;
  className?: string;
};

const plain = (s: string) => s.replace(/[٠-٩]/g, (d) => String(d.charCodeAt(0) - 0x660)).replace(/[۰-۹]/g, (d) => String(d.charCodeAt(0) - 0x6f0));
const count = (s: string) => s.replace(/\D/g, "").length;
/** Where the caret goes to have this many digits before it. */
function after(text: string, digits: number) {
  if (digits >= count(text)) return text.length;
  let i = 0;
  for (let n = 0; i < text.length && n < digits; i++) if (/\d/.test(text[i])) n++;
  return i;
}

export function PhoneField({ value, defaultValue = "", onValueChange, defaultCountry = "GB", first = [], label = "Phone number", time = true, locale = "en-GB", name, disabled, now: still, className }: PhoneFieldProps) {
  const [state, setState] = useState(() => {
    const r = readPhone(value ?? defaultValue, countryOf(defaultCountry));
    return { iso: r.country?.iso ?? "", text: r.shown };
  });
  const country = countryOf(state.iso);
  const r = readPhone(state.text, country);
  const said = useRef(value ?? defaultValue);
  const input = useRef<HTMLInputElement>(null);
  const caret = useRef<number | null>(null);
  const id = useId();

  const names = useMemo(() => new Intl.DisplayNames([locale], { type: "region" }), [locale]);
  const english = useMemo(() => new Intl.DisplayNames(["en"], { type: "region" }), []);
  const list = useMemo(() => {
    const rank = (c: Country) => (first.includes(c.iso) ? first.indexOf(c.iso) : 999);
    return [...COUNTRIES].sort((a, b) => rank(a) - rank(b) || names.of(a.iso)!.localeCompare(names.of(b.iso)!, locale));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [names, locale, first.join()]);

  const take = (next: PhoneReading) => {
    setState({ iso: next.country?.iso ?? "", text: next.shown });
    said.current = next.e164;
    onValueChange?.(next.e164, next);
  };
  useEffect(() => {
    if (value === undefined || value === said.current) return;
    said.current = value;
    const next = readPhone(value, country);
    setState({ iso: next.country?.iso ?? "", text: next.shown });
  }, [value, country]);
  useLayoutEffect(() => {
    if (caret.current === null || document.activeElement !== input.current) return;
    const at = after(state.text, caret.current);
    input.current?.setSelectionRange(at, at);
    caret.current = null;
  });

  const words = !r.national && !r.shown ? "" : !r.country ? "Kept as typed" : r.missing ? `${r.missing} more digit${r.missing > 1 ? "s" : ""}${r.loose ? ", usually" : ""}` : r.extra ? `${r.extra} digit${r.extra > 1 ? "s" : ""} too many` : r.kind === "mobile" ? "Mobile" : r.kind === "landline" ? "Landline" : "Complete";

  return (
    <div className={cn("moon-phone", className)} data-slot="moon-phone" data-disabled={disabled ? "" : undefined}>
      <div className="moon-phone-panel" onPointerDown={(e) => e.target === e.currentTarget && (e.preventDefault(), input.current?.focus())}>
        <div className="moon-phone-top">
          <label htmlFor={id}>{label}</label>
          <span id={`${id}-said`} role="status" data-done={r.complete ? "" : undefined} data-over={r.extra ? "" : undefined}>
            {r.complete && <Check aria-hidden />}
            {words}
          </span>
        </div>
        <div className="moon-phone-line" dir="ltr">
          <BaseCombobox.Root
            items={list}
            value={country ?? null}
            disabled={disabled}
            // “ind” and Enter is India: the first that fits is ready to be taken
            autoHighlight
            itemToStringLabel={(c: Country) => names.of(c.iso)!}
            isItemEqualToValue={(a: Country, b: Country) => a.iso === b.iso}
            filter={(c: Country, q: string) => {
              const t = q.trim().toLowerCase();
              return !t || [names.of(c.iso)!, english.of(c.iso)!].some((n) => n.toLowerCase().split(/[\s-]/).some((w) => w.startsWith(t)) || n.toLowerCase().startsWith(t)) || c.iso.toLowerCase() === t || c.dial.startsWith(t.replace(/^(\+|00)/, "") || "x");
            }}
            onValueChange={(c: Country | null) => {
              if (!c) return;
              take(readPhone(r.country ? r.national : "", c));
              requestAnimationFrame(() => input.current?.focus());
            }}
          >
            <BaseCombobox.Trigger className="moon-phone-country moon-target" aria-label={country ? `${country.iso} +${country.dial}, ${names.of(country.iso)}. Change country` : "Choose a country"}>
              <b aria-hidden>{country?.iso ?? "?"}</b>
              {country && <span>+{country.dial}</span>}
              <ChevronDown aria-hidden />
            </BaseCombobox.Trigger>
            <BaseCombobox.Portal>
              <BaseCombobox.Positioner sideOffset={8} align="start" collisionPadding={8} className="moon-phone-positioner">
                <BaseCombobox.Popup className="moon-phone-popup" aria-label="Country">
                  <BaseCombobox.Input className="moon-phone-find" placeholder="Country or code" aria-label="Find a country" />
                  <BaseCombobox.Empty className="moon-phone-none">No country by that name. Start the number with + and it is kept as typed.</BaseCombobox.Empty>
                  <BaseCombobox.List className="moon-phone-list">
                    {(c: Country) => (
                      <BaseCombobox.Item key={c.iso} value={c} className="moon-phone-item">
                        <b aria-hidden>{c.iso}</b>
                        <span>{names.of(c.iso)}</span>
                        <i>+{c.dial}</i>
                      </BaseCombobox.Item>
                    )}
                  </BaseCombobox.List>
                </BaseCombobox.Popup>
              </BaseCombobox.Positioner>
            </BaseCombobox.Portal>
          </BaseCombobox.Root>

          <div className="moon-phone-number">
            <input
              ref={input}
              id={id}
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              disabled={disabled}
              aria-describedby={`${id}-said`}
              value={state.text}
              onChange={(e) => {
                const raw = plain(e.target.value);
                const at = e.target.selectionStart ?? raw.length;
                let digits = count(raw.slice(0, at));
                let text = raw;
                const how = (e.nativeEvent as InputEvent).inputType;
                // rubbing out a space rubs out the digit beyond it
                if (raw.replace(/\D/g, "") === state.text.replace(/\D/g, "") && raw.length < state.text.length) {
                  const drop = how === "deleteContentForward" ? digits : digits - 1;
                  const all = raw.replace(/\D/g, "");
                  if (drop >= 0) text = all.slice(0, drop) + all.slice(drop + 1);
                  if (how !== "deleteContentForward") digits = Math.max(0, digits - 1);
                }
                const next = readPhone(text, country ?? countryOf(defaultCountry));
                // a code at the front has gone to the button, so the caret goes by what is after it
                caret.current = /^\s*(\+|00)/.test(raw) ? Math.max(0, digits - (count(raw) - count(next.shown))) : digits;
                take(next);
              }}
            />
            {/* the places still to be filled */}
            <span className="moon-phone-blanks" aria-hidden>
              <span>{state.text}</span>
              {[...blanks(r)].map((c, i, all) => (c === " " ? " " : <i key={all.length - i} />))}
            </span>
          </div>
        </div>
      </div>
      {time && <There country={r.country} locale={locale} name={r.country ? names.of(r.country.iso)! : ""} still={still} />}
      {name && <input type="hidden" name={name} value={r.e164} disabled={disabled} />}
    </div>
  );
}

function There({ country, name, locale, still }: { country?: Country; name: string; locale: string; still?: Date }) {
  const [now, setNow] = useState<Date | null>(still ?? null);
  useEffect(() => {
    if (still) return setNow(still);
    setNow(new Date());
    const t = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(t);
  }, [still]);
  if (!now) return <div className="moon-phone-foot" />;
  if (!country)
    return (
      <div className="moon-phone-foot">
        <span className="moon-phone-there">
          <span>We don’t know this country’s numbers, so nothing is checked.</span>
        </span>
      </div>
    );
  const at = country.zones.map((z) => timeIn(z, now, locale));
  const [here, far] = at;
  const hour = here.hour + here.minute / 60;
  const same = !far || doing(far.hour) === doing(here.hour);
  const span = far ? [here, far].sort((a, b) => a.hour * 60 + a.minute + (a.day ? 1440 : 0) - (b.hour * 60 + b.minute + (b.day ? 1440 : 0))) : at;
  return (
    <div className="moon-phone-foot">
      <Sky hour={hour} />
      <span className="moon-phone-there">
        <b>{same ? doing(here.hour) : "It depends where"}</b>
        <span>
          {name}, {span.map((t) => t.text).join(" to ")}
          {here.day && ` on ${here.day}`}
        </span>
      </span>
    </div>
  );
}

/** Hour, the top of the sky, the bottom of it. */
const SKY: [number, number[], number[]][] = [
  [0, [11, 20, 48], [30, 44, 88]],
  [4.6, [17, 28, 66], [52, 66, 118]],
  [6.4, [84, 118, 176], [246, 186, 142]],
  [8.6, [82, 160, 226], [194, 226, 246]],
  [16, [74, 152, 222], [190, 222, 242]],
  [18.4, [74, 84, 146], [242, 156, 114]],
  [20.4, [22, 34, 76], [66, 70, 122]],
  [24, [11, 20, 48], [30, 44, 88]],
];
function skyAt(h: number) {
  const i = SKY.findIndex((k) => k[0] > h);
  const [a, b] = [SKY[i - 1], SKY[i]];
  const k = (h - a[0]) / (b[0] - a[0]);
  return [1, 2].map((n) => `rgb(${(a[n] as number[]).map((v, j) => Math.round(v + ((b[n] as number[])[j] - v) * k)).join(" ")})`);
}

/** A window onto it. Another country, and the sun goes round to where it is there. */
function Sky({ hour }: { hour: number }) {
  const [h, setH] = useState(hour);
  const from = useRef(hour);
  useEffect(() => {
    const start = from.current;
    const by = ((((hour - start + 12) % 24) + 24) % 24) - 12;
    if (Math.abs(by) < 0.02) return;
    const long = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 500 + Math.abs(by) * 70;
    const t0 = performance.now();
    let frame = 0;
    const step = (t: number) => {
      const k = long ? Math.min(1, Math.max(0, t - t0) / long) : 1;
      from.current = (((start + by * (1 - (1 - k) ** 3)) % 24) + 24) % 24;
      setH(from.current);
      if (k < 1) frame = requestAnimationFrame(step);
    };
    frame = requestAnimationFrame(step);
    return () => cancelAnimationFrame(frame);
  }, [hour]);
  const [top, foot] = skyAt(Math.min(23.999, h));
  const arc = (from0: number) => {
    const k = (((h - from0) % 24) + 24) % 24 / 12;
    return { left: `${8 + k * 84}%`, top: `${86 - Math.sin(k * Math.PI) * 62}%`, opacity: k > 1 ? 0 : 1 };
  };
  const night = h < 5.4 || h > 19.6;
  return (
    <span className="moon-phone-sky" aria-hidden data-night={night ? "" : undefined} style={{ backgroundImage: `linear-gradient(${top}, ${foot})` }}>
      <i className="moon-phone-stars" />
      <i className="moon-phone-sun" style={arc(6)} />
      <i className="moon-phone-moon" style={arc(18)} />
      <svg viewBox="0 0 60 40" preserveAspectRatio="none">
        <path d="M0 40V33.5C7 31.4 13 30.6 20 31.6V28.8l3-2.6 3 2.6v3.4c5 .9 9 1.7 14 1.3C47 33 53 31 60 31.6V40Z" />
        {/* a light left on */}
        <path className="moon-phone-lamp" d="M22 29.4h2v1.9h-2z" />
      </svg>
    </span>
  );
}
