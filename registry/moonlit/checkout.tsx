"use client";

import NumberFlow from "@number-flow/react";
import { Check, X } from "lucide-react";
import { motion, useReducedMotion } from "motion/react";
import { useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Button } from "./button";
import { Field, FieldError, FieldLabel } from "./field";
import { Input } from "./input";
import { NumberStepper } from "./number-stepper";
import { RadioCard, RadioGroup } from "./radio-group";
import "./moonlit.css";
import "./block.css";
import "./checkout.css";

/*
 * A checkout that says what the button will do.
 *
 * “Pay £58” is the last thing anybody reads before their money goes, and it says nothing about what follows. So the
 * days that follow are drawn above it: when the money leaves and what your bank will call it, when it is posted, when
 * it is at your door, and the last day you can change your mind. Choose another way to have it sent and they move.
 */

export type CheckoutItem = { id: string; name: string; detail?: string; price: number; quantity: number; max?: number; picture?: React.ReactNode };
export type CheckoutDelivery = {
  id: string;
  label: string;
  detail?: string;
  price: number;
  /** Working days until it is posted, and from then until it arrives. */
  posted: number;
  arrives: number;
  /** When in the day, such as “between 8 and 1”. */
  time?: string;
  /** What it does on the day: “At your door”, “Ready in the shop”. */
  verb?: string;
  /** Works on Saturdays too. */
  saturdays?: boolean;
};
export type CheckoutDetails = { email: string; name: string; address: string; town: string; postcode: string; number: string; expiry: string; cvc: string };
export type CheckoutProps = Omit<React.ComponentProps<"section">, "children"> & {
  shop?: string;
  /** The name that will be on their bank statement. */
  statement?: string;
  items?: CheckoutItem[];
  onItemsChange?: (items: CheckoutItem[]) => void;
  delivery?: CheckoutDelivery[];
  defaultDetails?: Partial<CheckoutDetails>;
  /** Your payment company’s own card fields, in place of the ones here. Then say what the card ends in, once you know. */
  cardFields?: React.ReactNode;
  cardEnds?: string;
  /** How many days they have to send it back, and how. */
  returns?: number;
  returnsNote?: string;
  /** The day it is. Pass it from your server, so that both agree. */
  now?: Date;
  onPay?: (order: { details: CheckoutDetails; items: CheckoutItem[]; delivery: string; total: number }) => unknown;
  currency?: string;
  locale?: string;
};

const DAY = 864e5;
const later = (from: Date, days: number) => new Date(from.getFullYear(), from.getMonth(), from.getDate() + days);
const apart = (a: Date, b: Date) => Math.round((later(b, 0).getTime() - later(a, 0).getTime()) / DAY);
/** So many working days on. Sundays never count, and Saturdays only if you say so. */
function working(from: Date, days: number, saturdays = false) {
  let d = later(from, 0);
  const rest = (x: Date) => x.getDay() === 0 || (x.getDay() === 6 && !saturdays);
  for (let left = days; left > 0; ) {
    d = later(d, 1);
    if (!rest(d)) left--;
  }
  while (rest(d)) d = later(d, 1);
  return d;
}

const digits = (s: string) => s.replace(/\D/g, "");
/** The sum every card number has to pass, which catches one wrong digit or two that have changed places. */
function adds(number: string) {
  let sum = 0;
  [...number].reverse().forEach((c, i) => {
    const n = Number(c) * (i % 2 ? 2 : 1);
    sum += n > 9 ? n - 9 : n;
  });
  return number.length >= 13 && sum % 10 === 0;
}
const NOTHING: CheckoutDetails = { email: "", name: "", address: "", town: "", postcode: "", number: "", expiry: "", cvc: "" };

function wrongs(d: CheckoutDetails, now: Date, card: boolean): Partial<CheckoutDetails> {
  const out: Partial<CheckoutDetails> = {};
  if (!/^\S+@\S+\.\S{2,}$/.test(d.email.trim())) out.email = "Write it in full, like name@example.com.";
  if (!d.name.trim()) out.name = "Who is it for?";
  if (!d.address.trim()) out.address = "Which house, and which street?";
  if (!d.town.trim()) out.town = "Which town?";
  if (!d.postcode.trim()) out.postcode = "The post needs this.";
  if (card) {
    if (!d.number) out.number = "The long number on the front.";
    else if (!adds(digits(d.number))) out.number = "One of these digits is wrong, or two have changed places.";
    const [m, y] = d.expiry.split("/").map((x) => Number(x));
    if (!m || m > 12 || !y) out.expiry = "Such as 04/29.";
    else if (new Date(2000 + y, m, 1) <= now) out.expiry = "This card has run out.";
    if (digits(d.cvc).length < 3) out.cvc = "Three digits.";
  }
  return out;
}

/** A checkout: who and where, how it is sent, the card, the basket, and the days that follow. */
export function Checkout({
  shop = "Small Hours",
  statement = "SMALLHOURS BRISTOL",
  items: given,
  onItemsChange,
  delivery = WAYS,
  defaultDetails,
  cardFields,
  cardEnds,
  returns = 28,
  returnsNote = "It’s free, and the money is back within five days.",
  now: nowProp,
  onPay,
  currency = "GBP",
  locale = "en-GB",
  className,
  ...props
}: CheckoutProps) {
  const reduced = useReducedMotion();
  const form = useRef<HTMLFormElement>(null);
  const [now] = useState(() => nowProp ?? (given ? new Date() : SAMPLE_DAY));
  const [items, setItems] = useState(given ?? BASKET);
  const [d, setD] = useState<CheckoutDetails>({ ...NOTHING, ...defaultDetails });
  const [wrong, setWrong] = useState<Partial<CheckoutDetails>>({});
  const [way, setWay] = useState(delivery[0].id);
  const [state, setState] = useState<"open" | "paying" | "paid">("open");
  const [failed, setFailed] = useState<string | null>(null);

  const sent = delivery.find((w) => w.id === way) ?? delivery[0];
  const goods = items.reduce((n, i) => n + i.price * i.quantity, 0);
  const total = Math.round((goods + sent.price) * 100) / 100;
  const money = new Intl.NumberFormat(locale, { style: "currency", currency });
  const pounds = (n: number) => (n ? money.format(n) : "Free");
  const long = new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" });
  const ends = cardEnds ?? (digits(d.number).length >= 13 ? digits(d.number).slice(-4) : null);

  const posted = working(now, sent.posted, sent.saturdays);
  const door = working(posted, sent.arrives, sent.saturdays);
  const back = later(door, returns);
  const day = (to: Date) => apart(now, to);
  const span = Math.max(35, Math.ceil((day(back) + 1) / 7) * 7);
  const paid = state === "paid";
  const named = (x: Date) => (day(x) === 0 ? "Today" : day(x) === 1 ? "Tomorrow" : long.format(x));
  const steps = [
    { kind: "pay", at: 0, when: "Today", title: `${money.format(total)} ${paid ? "has left" : "leaves"} ${ends ? `the card ending ${ends}` : "your card"}`, text: `Your bank will call it ${statement}`, mark: paid ? "var(--moon-success)" : "var(--foreground)", on: paid ? "var(--moon-success-foreground)" : "var(--background)" },
    { kind: "posted", at: day(posted), when: named(posted), title: sent.arrives ? "We post it" : "We put it by", text: "Until then you can change anything, or stop it", mark: "var(--foreground)", on: "var(--foreground)" },
    { kind: "door", at: day(door), when: named(door), title: sent.verb ?? "At your door", text: sent.time ?? "During the day", mark: "var(--moon-brand)", on: "var(--moon-brand-foreground)" },
    { kind: "back", at: day(back), when: long.format(back), title: "Last day to send it back", text: returnsNote, mark: "var(--moon-amber)", on: "var(--moon-amber-ink)" },
  ];

  const change = (next: CheckoutItem[]) => {
    setItems(next);
    onItemsChange?.(next);
  };
  const set = (key: keyof CheckoutDetails, value: string) => {
    setD((o) => ({ ...o, [key]: value }));
    setWrong((w) => ({ ...w, [key]: undefined }));
  };
  const pay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (state !== "open" || !items.length) return;
    const w = wrongs(d, now, !cardFields);
    setWrong(w);
    setFailed(null);
    const first = Object.keys(NOTHING).find((k) => w[k as keyof CheckoutDetails]);
    if (first) return form.current?.querySelector<HTMLInputElement>(`[name="${first}"]`)?.focus();
    setState("paying");
    try {
      await (onPay ? onPay({ details: d, items, delivery: sent.id, total }) : new Promise((r) => setTimeout(r, 900)));
      setState("paid");
    } catch (err) {
      setFailed(err instanceof Error && err.message ? err.message : "Your bank said no, and nothing was taken. Try again, or use another card.");
      setState("open");
    }
  };
  const field = (key: keyof CheckoutDetails, label: string, input: React.ComponentProps<typeof Input>, className?: string) => (
    <Field invalid={!!wrong[key]} className={cn("min-w-0", className)}>
      <FieldLabel>{label}</FieldLabel>
      <Input name={key} value={d[key]} onChange={(e) => set(key, e.target.value)} className="h-10" {...input} />
      <FieldError match={!!wrong[key]}>{wrong[key]}</FieldError>
    </Field>
  );

  return (
    <section data-slot="moon-checkout" aria-label={`Checkout, ${shop}`} className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <form ref={form} noValidate onSubmit={pay} className="grid grid-cols-[minmax(0,1fr)] gap-[5px] @[820px]:grid-cols-[minmax(0,1fr)_minmax(0,0.72fr)]">
        <div className="moon-panel px-4 pt-4 pb-5 @[560px]:px-6 @[560px]:pt-5 @[560px]:pb-6">
          {paid ? (
            <div className="moon-arrive grid h-full content-center py-6" role="status">
              <span aria-hidden className="grid size-9 place-items-center rounded-full bg-(--moon-success-soft) text-(--moon-success)">
                <Check className="size-[18px]" strokeWidth={2.4} />
              </span>
              <h2 className="mt-4 text-[26px]/[32px] font-[580] tracking-[-0.03em]">It’s yours, {d.name.trim().split(" ")[0]}</h2>
              <p className="mt-1.5 max-w-[34em] text-[14px]/[22px] text-muted-foreground">
                It’s going to {[d.address, d.town, d.postcode].filter(Boolean).join(", ")}. We’ve written to {d.email} with everything below, so you needn’t remember it.
              </p>
            </div>
          ) : (
            <>
              <h2 className="text-[19px]/[26px] font-[580] tracking-[-0.022em]">Where is it going?</h2>
              <div className="mt-3.5 grid grid-cols-[minmax(0,1fr)] gap-x-3 gap-y-3.5 @[480px]:grid-cols-2">
                {field("email", "Email", { type: "email", autoComplete: "email", inputMode: "email", spellCheck: false })}
                {field("name", "Name", { autoComplete: "name" })}
                {field("address", "House and street", { autoComplete: "street-address" }, "@[480px]:col-span-2")}
                {field("town", "Town", { autoComplete: "address-level2" })}
                {field("postcode", "Postcode", { autoComplete: "postal-code", autoCapitalize: "characters" })}
              </div>

              <h3 className="mt-6 text-[14px]/[20px] font-[570]">Card</h3>
              <div className="mt-2.5">
                {cardFields ?? (
                  <div className="grid grid-cols-2 gap-x-3 gap-y-3.5 @[480px]:grid-cols-[minmax(0,1fr)_104px_84px]">
                    {field("number", "Number", { inputMode: "numeric", autoComplete: "cc-number", className: "h-10 tabular-nums", onChange: (e) => set("number", digits(e.target.value).slice(0, 19).replace(/(.{4})(?=.)/g, "$1 ")) }, "col-span-2 @[480px]:col-span-1")}
                    {field("expiry", "Expires", { inputMode: "numeric", autoComplete: "cc-exp", placeholder: "MM/YY", className: "h-10 tabular-nums", onChange: (e) => set("expiry", tidy(e.target.value, d.expiry)) })}
                    {field("cvc", "On the back", { inputMode: "numeric", autoComplete: "cc-csc", maxLength: 4, className: "h-10 tabular-nums", onChange: (e) => set("cvc", digits(e.target.value).slice(0, 4)) })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>

        <div className="moon-panel flex flex-col px-4 pt-4 pb-4 @[560px]:px-5 @[560px]:pt-5">
          <h2 className="text-[14px]/[20px] font-[570]">{shop}</h2>
          <ul className="mt-2">
            {items.map((i) => (
              <li key={i.id} className="flex items-center gap-3 border-b border-border/70 py-3">
                {i.picture && (
                  <span aria-hidden className="size-[58px] shrink-0 overflow-hidden rounded-[9px] bg-(--moon-well) @max-[340px]:size-11">
                    {i.picture}
                  </span>
                )}
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px]/[19px] font-[560]">{i.name}</span>
                  {i.detail && <span className="block text-[13px]/[18px] text-muted-foreground">{i.detail}</span>}
                  {paid ? (
                    <span className="mt-1 block text-[13px]/[18px] text-muted-foreground">{i.quantity} × {money.format(i.price)}</span>
                  ) : (
                    <span className="mt-1.5 flex items-center gap-1">
                      <NumberStepper aria-label={`How many: ${i.name}`} inputClassName="w-11 @max-[340px]:w-8" min={1} max={i.max ?? 20} value={i.quantity} onValueChange={(n) => change(items.map((x) => (x.id === i.id ? { ...x, quantity: n ?? 1 } : x)))} />
                      <Button type="button" variant="ghost" size="icon-sm" register={false} aria-label={`Take out ${i.name}`} onClick={() => change(items.filter((x) => x.id !== i.id))}>
                        <X />
                      </Button>
                    </span>
                  )}
                </span>
                <span className="self-start pt-0.5 text-[14px]/[19px] font-[540] tabular-nums">{money.format(i.price * i.quantity)}</span>
              </li>
            ))}
            {!items.length && <li className="py-6 text-muted-foreground">There’s nothing in here now, and nothing to pay.</li>}
          </ul>
          <dl className="mt-3 grid grid-cols-[1fr_auto] gap-y-1 tabular-nums">
            <dt className="text-muted-foreground">Things</dt>
            <dd className="text-end">{money.format(goods)}</dd>
            <dt className="text-muted-foreground">{sent.label}</dt>
            <dd className="text-end">{pounds(sent.price)}</dd>
            <dt className="mt-1.5 self-center text-[14px] font-[570]">
              In all <span className="font-[450] text-muted-foreground">with tax</span>
            </dt>
            <dd className="mt-1.5 text-end text-[21px]/[28px] font-[580] tracking-[-0.03em]">
              <NumberFlow value={items.length ? total : 0} locales={locale} format={{ style: "currency", currency }} />
            </dd>
          </dl>
        </div>

        <div className="moon-panel px-4 pt-4 pb-4 @[560px]:px-6 @[560px]:pt-5 @[560px]:pb-5 @[820px]:col-span-2">
          <h2 className="text-[19px]/[26px] font-[580] tracking-[-0.022em]">{paid ? "What happens now" : "What happens if you press Pay"}</h2>
          {!paid && delivery.length > 1 && (
            <RadioGroup aria-label="How should it come?" value={way} onValueChange={(v) => setWay(v as string)} className="mt-3.5 grid-cols-[minmax(0,1fr)] gap-2 @[600px]:auto-cols-fr @[600px]:grid-flow-col @[600px]:grid-cols-none">
              {delivery.map((w) => (
                <RadioCard key={w.id} value={w.id} className="h-full gap-2.5 px-3 py-2.5">
                  <span className="flex flex-wrap justify-between gap-x-2 text-[14px]/[20px] font-[560]">
                    {w.label}
                    <span className="tabular-nums">{pounds(w.price)}</span>
                  </span>
                  {w.detail && <span className="text-[13px]/[18px] text-muted-foreground">{w.detail}</span>}
                </RadioCard>
              ))}
            </RadioGroup>
          )}

          <div aria-hidden className={cn("mt-4", !items.length && "opacity-40")}>
            <div className="relative h-5 text-[12px]/[16px] text-(--moon-subtle-foreground)">
              {Array.from({ length: span }, (_, i) => later(now, i)).map((x, i) => (i === 0 || x.getDate() === 1) && (i > 0 || x.getDate() < 27) && (
                <span key={i} className="absolute top-0 ps-1" style={{ insetInlineStart: `${(i / span) * 100}%` }}>
                  {x.toLocaleDateString(locale, { month: "long" })}
                </span>
              ))}
            </div>
            <div className="moon-checkout-days" style={{ "--days": span } as React.CSSProperties}>
              {Array.from({ length: span }, (_, i) => {
                const x = later(now, i);
                const on = steps.find((s) => s.at === i);
                return (
                  <span key={i} className="moon-checkout-day" data-rest={x.getDay() === 0 || x.getDay() === 6 ? "" : undefined} data-on={on ? "" : undefined} style={on && ({ "--on": on.on } as React.CSSProperties)}>
                    <span>{x.getDate()}</span>
                  </span>
                );
              })}
              <span className="moon-checkout-mind" style={{ "--from": day(door), "--to": day(back) + 1 } as React.CSSProperties} />
              {steps.map((s, i) => (
                <span key={s.kind} className="moon-checkout-mark" data-kind={s.kind} data-shared={steps.findIndex((x) => x.at === s.at) < i ? "" : undefined} style={{ "--at": s.at, "--mark": s.mark } as React.CSSProperties} />
              ))}
            </div>
            <svg viewBox="0 0 100 34" preserveAspectRatio="none" className="moon-checkout-lines hidden @[720px]:block">
              {steps.map((s, i) => {
                const [a, b, y] = [((s.at + 0.5) / span) * 100, i * 25 + 0.45, i === 1 ? 23 : 12];
                return <motion.path key={s.kind} initial={false} animate={{ d: i ? `M${a} 3L${a} ${y}L${b} ${y}L${b} 34` : `M${b} 3L${b} ${y}L${b} ${y}L${b} 34` }} transition={reduced ? { duration: 0 } : { duration: 0.62, ease: [0.2, 0.8, 0.12, 1] }} />;
              })}
            </svg>
          </div>

          <ol className={cn("mt-4 grid grid-cols-[minmax(0,1fr)] gap-y-3.5 @[720px]:mt-1.5 @[720px]:grid-cols-4", !items.length && "opacity-40")}>
            {steps.map((s) => (
              <li key={s.kind} className="grid grid-cols-[10px_minmax(0,1fr)] gap-x-2.5 @[720px]:block @[720px]:pe-6">
                <span aria-hidden className="mt-[5px] size-2.5 rounded-[3px] @[720px]:hidden" style={s.kind === "posted" ? { boxShadow: `inset 0 0 0 1.5px ${s.mark}` } : { background: s.mark }} />
                <span className="block">
                  <span className="block text-[13px]/[18px] text-muted-foreground">{s.when}</span>
                  <span className="block text-[14px]/[20px] font-[570] tracking-[-0.012em] text-pretty">{s.title}</span>
                  <span className="mt-0.5 block text-[13px]/[18px] text-pretty text-muted-foreground">{s.text}</span>
                </span>
              </li>
            ))}
          </ol>
          {!paid && (
            <div className="mt-5 flex flex-wrap items-center justify-end gap-x-4 gap-y-3">
              {failed && (
                <p role="alert" className="moon-arrive min-w-0 flex-1 basis-[240px] text-[13px]/[19px] text-(--moon-destructive-text)">
                  {failed}
                </p>
              )}
              <Button type="submit" size="lg" loading={state === "paying"} disabled={!items.length} className="h-auto min-h-11 w-full max-w-full min-w-[168px] shrink @[480px]:w-auto [&>span]:py-1">
                Pay {money.format(total)}
              </Button>
            </div>
          )}
        </div>
      </form>
    </section>
  );
}

/** “4” becomes “04/”, and rubbing out the stroke rubs out the digit before it. */
function tidy(next: string, before: string) {
  let n = digits(next).slice(0, 4);
  if (before.endsWith("/") && next === before.slice(0, -1)) n = n.slice(0, -1);
  if (n.length === 1 && Number(n) > 1) n = `0${n}`;
  return n.length < 2 ? n : `${n.slice(0, 2)}/${n.slice(2)}`;
}

/* ---- a sample shop, for people who are awake ---- */
const SAMPLE_DAY = new Date(2027, 0, 12, 14);
const edge = { stroke: "rgb(12 13 16 / 0.3)", strokeWidth: 0.8, strokeLinejoin: "round" as const };
const Notebook = () => (
  <svg viewBox="0 0 64 64" className="size-full">
    <path d="M19 55H51L54 52V13" fill="none" stroke="rgb(12 13 16 / 0.12)" strokeWidth="3" />
    <rect x="14" y="10" width="37" height="43" rx="2.5" fill="#24365e" {...edge} />
    <path d="M20 10V53" stroke="rgb(255 255 255 / 0.18)" />
    <path d="M36 23A9 9 0 1 0 42.5 36A7.4 7.4 0 0 1 36 23Z" fill="#f3e7bd" />
    <path d="M46 10V58L43.4 55.6L40.8 58V53" fill="#c8402f" />
  </svg>
);
const Pencils = () => (
  <svg viewBox="0 0 64 64" className="size-full">
    <g transform="rotate(38 32 32)">
      {[["#e0a92e", 23], ["#2f7d5b", 34]].map(([c, x]) => (
        <g key={c} transform={`translate(${x} 0)`}>
          <path d="M0 8H7V46L3.5 56L0 46Z" fill="#ecd3a8" {...edge} />
          <path d="M0 8H7V46L5.2 44.6L3.5 46L1.8 44.6L0 46Z" fill={c as string} />
          <path d="M2.4 53L3.5 56L4.6 53Z" fill="#26282e" />
          <rect x="0" y="8" width="7" height="4" fill="#b9bdc6" />
          <rect x="0.4" y="4" width="6.2" height="4.6" rx="1.4" fill="#d9776a" />
        </g>
      ))}
    </g>
  </svg>
);
const BASKET: CheckoutItem[] = [
  { id: "1", name: "Bedside notebook", detail: "Plain paper, lies flat", price: 14, quantity: 1, picture: <Notebook /> },
  { id: "2", name: "Two soft pencils", detail: "They make no noise", price: 4.5, quantity: 2, picture: <Pencils /> },
];
const WAYS: CheckoutDelivery[] = [
  { id: "post", label: "By post", detail: "No need to be in", price: 0, posted: 1, arrives: 2, saturdays: true, time: "Through the letterbox, before 1" },
  { id: "tomorrow", label: "Tomorrow", detail: "Somebody has to be in", price: 5.95, posted: 0, arrives: 1, time: "Between 8 and 1" },
  { id: "shop", label: "Fetch it", detail: "From the shop, by the bridge", price: 0, posted: 0, arrives: 0, verb: "Ready to fetch", time: "From 5 today, and until 7 every day" },
];
