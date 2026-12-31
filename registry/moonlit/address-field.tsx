"use client";

import { Check, ChevronDown } from "lucide-react";
import { useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { EMPTY, LANDS, linesFor, readAddress, wanting, writeAddress, type Address, type AddressPart } from "./address-words";
import "./moonlit.css";
import "./address-field.css";

/*
 * Address field that is the envelope.
 *
 * Seven boxes in an order that suits the database is how an address is usually asked for. Nobody has one in seven
 * pieces: they have it in a message, or in their head, all at once. So say it all in one go, in any order, and watch
 * it written on the envelope the way that country's post wants it, with a gap wherever something is missing.
 *
 * Every line on the envelope can be written on too. Send it abroad and it goes by air.
 */

export { readAddress, wanting, writeAddress } from "./address-words";
export type { Address, AddressPart } from "./address-words";

export type AddressFieldProps = {
  value?: Address;
  defaultValue?: Partial<Address>;
  onValueChange?: (value: Address, about: { missing: AddressPart[]; ready: boolean; printed: string }) => void;
  /** Where it is posted from, and the country meant when none is said. */
  home?: string;
  /** For the names of countries. */
  locale?: string;
  /** What is typed in the one box, to begin with. */
  defaultText?: string;
  label?: string;
  disabled?: boolean;
  className?: string;
};

const asked: Record<AddressPart, string> = { name: "Who it is for", extra: "Flat or building", street: "Number and street", town: "Town", region: "Region", postcode: "Postcode" };

export function AddressField({ value: valueProp, defaultValue, onValueChange, home = "GB", locale = "en-GB", defaultText = "", label = "Address", disabled, className }: AddressFieldProps) {
  const [own, setOwn] = useState<Address>(() => (defaultText ? readAddress(defaultText, home) : { ...EMPTY, country: home, ...defaultValue }));
  const a = valueProp ?? own;
  const [text, setText] = useState(defaultText);
  /** The country was chosen by hand, so what is typed doesn't change it. */
  const [fixed, setFixed] = useState(false);
  const id = useId();
  const first = useRef<Partial<Record<AddressPart, HTMLInputElement | null>>>({});
  const names = useMemo(() => new Intl.DisplayNames([locale], { type: "region" }), [locale]);
  const countries = useMemo(() => Object.keys(LANDS).sort((x, y) => names.of(x)!.localeCompare(names.of(y)!, locale)), [names, locale]);
  const land = LANDS[a.country] ?? LANDS.GB;
  const lines = linesFor(a.country);
  const missing = wanting(a);
  const abroad = a.country !== home;
  const begun = Object.entries(a).some(([k, v]) => k !== "country" && v);

  const change = (next: Address) => {
    if (valueProp === undefined) setOwn(next);
    const left = wanting(next);
    onValueChange?.(next, { missing: left, ready: !left.length, printed: writeAddress(next, home, names.of(next.country)) });
  };
  const readIt = (t: string) => {
    setText(t);
    const read = readAddress(t, fixed ? a.country : home);
    change(fixed ? { ...read, country: a.country } : read);
  };
  const nameOf = (p: AddressPart) => (p === "postcode" ? (land.called ?? "Postcode") : p === "region" ? (land.region ?? "Region") : asked[p]);
  const short = !!a.postcode && missing.includes("postcode");

  const says = !begun
    ? "Say it all in one go, in any order"
    : !missing.length
      ? null
      : missing.length === 1 && short
        ? `${land.called ?? "Postcodes"} there look like ${land.example}`
        : `Still wants ${missing.map((p) => (p === "name" ? "a name" : p === "street" ? "a street" : `a ${p === "postcode" && short ? "whole " : ""}${/^[A-Z]{3}/.test(nameOf(p)) ? nameOf(p) : nameOf(p).toLowerCase()}`)).join(", ").replace(/, ([^,]*)$/, " and $1")}`;

  return (
    <div role="group" aria-label={label} className={cn("moon-address", className)} data-slot="moon-address" data-disabled={disabled ? "" : undefined}>
      <div className="moon-address-envelope" data-abroad={abroad ? "" : undefined} data-ready={missing.length ? undefined : ""}>
        <span className="moon-address-air" aria-hidden />
        <Stamp />
        <span className="moon-address-by" aria-hidden>
          By air
        </span>
        <div className="moon-address-lines">
          {lines.map((l) => (
            <p key={l.map((p) => p.part).join()} data-line={l.map((p) => p.part).join(" ")}>
              {l.map(({ part, before }) => {
                const need = missing.includes(part);
                const loud = part === "town" && land.loud;
                const hint = nameOf(part);
                return (
                  <span key={part}>
                    {before.trim() && a[part] ? before : ""}
                    {/* the unseen words give it its width */}
                    <label className="moon-address-part" data-need={need ? "" : undefined} data-empty={a[part] ? undefined : ""} data-loud={loud ? "" : undefined}>
                      <span aria-hidden>{a[part] || hint}</span>
                      <input
                        ref={(el) => void (first.current[part] = el)}
                        aria-label={hint}
                        aria-required={part !== "extra" && (part !== "region" || !!land.region)}
                        aria-invalid={(part === "postcode" && short) || undefined}
                        autoComplete={{ name: "name", extra: "address-line2", street: "address-line1", town: "address-level2", region: "address-level1", postcode: "postal-code" }[part]}
                        placeholder={hint}
                        disabled={disabled}
                        value={a[part]}
                        onChange={(e) => change({ ...a, [part]: e.target.value })}
                        // a whole address pasted on one line of the envelope is read as if it were put in the box
                        onPaste={(e) => {
                          const t = e.clipboardData.getData("text/plain").trim();
                          const read = readAddress(t, fixed ? a.country : home);
                          if (!read.street || !(read.town || read.postcode)) return;
                          e.preventDefault();
                          readIt(t);
                        }}
                        onBlur={() => part === "postcode" && a.postcode && land.neat && land.neat(a.postcode) !== a.postcode && change({ ...a, postcode: land.neat(a.postcode) })}
                      />
                    </label>
                  </span>
                );
              })}
            </p>
          ))}
          {abroad && <p className="moon-address-land">{names.of(a.country)}</p>}
        </div>
      </div>
      <div className="moon-address-foot">
        <textarea
          rows={1}
          aria-label={`${label}, all of it`}
          aria-describedby={`${id}-says`}
          placeholder="Type or paste the whole address"
          disabled={disabled}
          value={text}
          onChange={(e) => readIt(e.target.value)}
        />
        <div className="moon-address-row">
          <p id={`${id}-says`} role="status">
            {says ?? (
              <>
                <Check aria-hidden /> Ready to post
              </>
            )}
          </p>
          {missing.length > 0 && begun && (
            <button type="button" className="moon-target" onClick={() => first.current[missing[0]]?.focus()}>
              Fill the gap
            </button>
          )}
          <label className="moon-address-country">
            <span aria-hidden>
              {names.of(a.country)} <ChevronDown />
            </span>
            <select
              aria-label="Country"
              autoComplete="country"
              disabled={disabled}
              value={a.country}
              onChange={(e) => {
                setFixed(true);
                change(text ? { ...readAddress(text, e.target.value), country: e.target.value } : { ...a, country: e.target.value });
              }}
            >
              {countries.map((c) => (
                <option key={c} value={c}>
                  {names.of(c)}
                </option>
              ))}
            </select>
          </label>
        </div>
      </div>
    </div>
  );
}

/** A pear, as it would be cut in wood: three inks and the paper. */
function Stamp() {
  // two envelopes on a page each have their own
  const bites = useId();
  return (
    <svg className="moon-address-stamp" viewBox="0 0 56 66" aria-hidden>
      {/* perforations: a row of bites all the way round */}
      <mask id={bites}>
        <rect width="56" height="66" fill="#fff" />
        {Array.from({ length: 9 }, (_, i) => (
          <g key={i}>
            <circle cx={4 + i * 6} cy="0" r="1.75" />
            <circle cx={4 + i * 6} cy="66" r="1.75" />
          </g>
        ))}
        {Array.from({ length: 11 }, (_, i) => (
          <g key={i}>
            <circle cx="0" cy={3 + i * 6} r="1.75" />
            <circle cx="56" cy={3 + i * 6} r="1.75" />
          </g>
        ))}
      </mask>
      <g mask={`url(#${bites})`}>
        <rect width="56" height="66" fill="#fffdf6" />
        <rect x="5" y="5" width="46" height="56" fill="#b9523d" />
        {/* the ground it stands on, and its shadow */}
        <path d="M5 51.500c14-1.200 31-1 46 .2V61H5Z" fill="#8f3a2b" />
        <path d="M27 54.500c6-1.300 15-1 19.500.4-5 1.500-14 1.700-19.500-.4Z" fill="#6d2a1f" />
        <path d="M28.200 18.600c4.300.2 6 3.600 6.200 7.600.3 5.200 3.400 7.300 6 11.200 4.500 6.900 1.400 16.700-7 18.100-2 .3-3.500-.3-5.300-.2-1.900.1-3.500.6-5.600.1-8.300-1.900-10.600-11.400-6-18 2.700-3.900 5.500-6.200 5.900-11.300.3-4 1.700-7.600 5.800-7.500Z" fill="#dcc75a" />
        {/* its shaded side, cut in strokes that follow the round of it */}
        <path d="M34.200 25c.5 5.800 3.700 8.200 6.200 12.400 4.400 7.200 1 16.800-7.200 18 4.500-4.200 6-10.800 3.200-16.700-2.200-4.500-3.800-8-2.200-13.700Z" fill="#a89537" />
        <path d="M31.600 30.500c.5 3.600 2.600 6 3.700 9.200M30.600 36c.9 2.400 2 4.700 2.100 7.600M33 46.500c-.2 2.300-1 4.300-2.200 6" fill="none" stroke="#a89537" strokeWidth=".9" strokeLinecap="round" />
        <path d="M22.800 35.200c-1.900 2.700-3.500 5.200-3.300 8.700" fill="none" stroke="#f3e79a" strokeWidth="1.500" strokeLinecap="round" />
        <g fill="#8a7a2c">
          <circle cx="24.500" cy="45" r=".5" />
          <circle cx="28" cy="49.500" r=".5" />
          <circle cx="22.500" cy="50" r=".45" />
          <circle cx="27.500" cy="41" r=".45" />
          <circle cx="29" cy="25" r=".4" />
        </g>
        <path d="M27.600 19.200c.3-3.300-.4-5.800-2.200-8.200l1.900-.7c1.900 2.600 2.500 5.500 2.200 8.900Z" fill="#4b2a18" />
        <path d="M28.500 14.800c2.700-5 7.800-6 13.200-4.300-2.700 4.700-7.700 6.600-13.200 4.300Z" fill="#3f6b4a" />
        <path d="M29.200 14.600c3.700-.8 7.400-2 11-3.700" fill="none" stroke="#a7c08d" strokeWidth=".7" strokeLinecap="round" />
      </g>
    </svg>
  );
}
