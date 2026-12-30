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
          onChange={(e) => {
            const t = e.target.value;
            setText(t);
            const read = readAddress(t, fixed ? a.country : home);
            change(fixed ? { ...read, country: a.country } : read);
          }}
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

/** A hare on a hill, by moonlight. */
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
        <rect x="5" y="5" width="46" height="56" fill="#22366b" />
        <rect x="5" y="34" width="46" height="27" fill="#2c4480" />
        <circle cx="35" cy="22" r="9.5" fill="#f6ecc9" />
        <path d="M31 19.5a2 2 0 1 0 .1 0M38.4 25a1.3 1.3 0 1 0 .1 0M36.6 16.4a1 1 0 1 0 .1 0" fill="#e6d8aa" />
        <g fill="#f6ecc9">
          <circle cx="12" cy="13" r=".7" />
          <circle cx="19" cy="21" r=".55" />
          <circle cx="15" cy="30" r=".6" />
          <circle cx="46" cy="11" r=".6" />
        </g>
        <path d="M5 47c9-6 19-7 28-4.500 7 2 12 2.300 18 .6V61H5Z" fill="#12204a" />
        {/* the hare, sitting up */}
        <path d="M20.300 44.500c-.9-3 .3-6.200 2.600-7.900.3-1.500.1-2.700-.9-3.600-1.300-2.600-2.400-6.800-1.500-7.200 1-.4 2.700 3 3.300 6.200.1-3.300 1-7.200 2.100-7 1.100.1.700 4.600-.3 7.800 1.700.7 2.900 2 3.100 3.500.1.900-.6 1.400-1.600 1.500-.5 1.700-.2 3 .6 4.800.5 1 .5 1.700.3 2.600Z" fill="#0a1230" />
        <circle cx="26.700" cy="35" r=".55" fill="#f6ecc9" />
      </g>
    </svg>
  );
}
