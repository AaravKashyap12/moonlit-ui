"use client";

import { useEffect, useRef, useState } from "react";
import { Form } from "@base-ui/react/form";
import { Badge } from "@/registry/moonlit/badge";
import { Button } from "@/registry/moonlit/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogStep, DialogSteps, DialogTitle, DialogTrigger } from "@/registry/moonlit/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/registry/moonlit/field";
import { Input } from "@/registry/moonlit/input";
import { Radio, RadioGroup } from "@/registry/moonlit/radio-group";
import { cn } from "@/lib/utils";
import { elsewhere, Room, useArrival, useRoom } from "./room";
import type { Demo } from "./types";
import { part } from "@/site/parts/dialog";

type Client = { name: string; email: string; note: string };
const CLIENTS: Client[] = [
  { name: "Ferrow & Co.", email: "accounts@ferrow.co", note: "9 invoices" },
  { name: "Harbour & Lane", email: "ada@harbourlane.com", note: "4 invoices" },
  { name: "Marlow Type Foundry", email: "studio@marlowtype.com", note: "2 invoices" },
  { name: "Okafor Studio", email: "tom@okafor.studio", note: "6 invoices" },
  { name: "Quay Architects", email: "office@quay.archi", note: "1 invoice" },
];

const card = "mx-auto w-full max-w-[600px] rounded-[14px] bg-card text-card-foreground shadow-(--moon-elevation-sheet)";

/** The new client is filed in its place in the alphabet, and the sheet goes there with it. */
function AddClient() {
  const [room, setRoom] = useRoom();
  const [open, setOpen] = useState(false);
  const [clients, setClients] = useState(CLIENTS);
  const [typed, setTyped] = useState(false);
  const [added, setAdded] = useState("");
  const made = useRef<HTMLLIElement>(null);
  const theirs = useArrival(() => setOpen(true));
  return (
    <Room roomRef={setRoom} className="min-h-[470px] px-3 pt-5 sm:px-6 sm:pt-7">
      <div className={card}>
        <div className="flex items-center justify-between gap-4 border-b py-3.5 pr-4 pl-5">
          <p className="text-[15px] font-medium tracking-[-0.01em]">
            Clients <span className="ml-1 font-normal text-muted-foreground tabular-nums">{clients.length}</span>
          </p>
          <Dialog
            open={open}
            modal={false}
            dirty={typed}
            onOpenChange={(next, details) => {
              if (!next && elsewhere(room, details)) return details.cancel();
              if (next) {
                theirs.current = true;
                setAdded("");
              }
              setTyped(false);
              setOpen(next);
            }}
          >
            <DialogTrigger render={<Button size="sm" />}>Add client</DialogTrigger>
            <DialogContent size="sm" container={room} into={() => made.current} initialFocus={() => theirs.current}>
              <DialogHeader>
                <DialogTitle>Add a client</DialogTitle>
                <DialogDescription>You can invoice them straight away.</DialogDescription>
              </DialogHeader>
              <Form
                className="contents"
                onFormSubmit={(v) => {
                  const name = String(v.client).trim();
                  setClients((all) => [...all.filter((c) => c.name !== name).slice(-6), { name, email: String(v.email ?? "").trim(), note: "New" }].sort((x, y) => x.name.localeCompare(y.name)));
                  setAdded(name);
                  setTyped(false);
                  setOpen(false);
                }}
              >
                <DialogBody className="flex flex-col gap-4" onChange={() => setTyped(true)}>
                  <Field name="client" validate={(v) => (String(v ?? "").trim() ? null : "Enter the name that goes on the invoice.")}>
                    <FieldLabel>Name</FieldLabel>
                    <Input autoComplete="off" />
                    <FieldDescription>As it should read on the invoice.</FieldDescription>
                    <FieldError />
                  </Field>
                  <Field name="email" validate={(v) => (!v || /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(v)) ? null : "Finish the address, like accounts@studio.com.")}>
                    <FieldLabel optional>Send invoices to</FieldLabel>
                    <Input type="email" autoComplete="off" spellCheck={false} />
                    <FieldError />
                  </Field>
                </DialogBody>
                <DialogFooter>
                  <DialogClose render={<Button variant="secondary" type="button" />}>Cancel</DialogClose>
                  <Button type="submit">Add client</Button>
                </DialogFooter>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
        <ul className="px-5 py-1">
          {clients.map((c) => (
            <li key={c.name} ref={c.name === added ? made : undefined} className="flex h-12 items-center gap-4 border-b text-sm last:border-b-0">
              <span className="min-w-0 flex-1 truncate font-medium">{c.name}</span>
              <span className="min-w-0 flex-1 truncate text-muted-foreground max-sm:hidden">{c.email}</span>
              <span className="w-20 text-right text-[13px]/[18px] text-muted-foreground tabular-nums">{c.note}</span>
            </li>
          ))}
        </ul>
        <p role="status" className="sr-only">
          {added && `${added} added.`}
        </p>
      </div>
    </Room>
  );
}

/* ---------- three short steps ---------- */

const STEPS = ["who", "what", "check"] as const;
const SAY = { who: "Who is it for?", what: "What is it for, and how much?", check: "It goes out as soon as you send it." };
type Sent = { no: string; to: string; amount: number; sent?: boolean };
const SENT: Sent[] = [
  { no: "INV-2041", to: "Harbour & Lane", amount: 4800 },
  { no: "INV-2040", to: "Ferrow & Co.", amount: 12650 },
  { no: "INV-2039", to: "Okafor Studio", amount: 2340.5 },
  { no: "INV-2038", to: "Marlow Type Foundry", amount: 860 },
];
const money = new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" });
const number = (v: string) => Number(v.replace(/[£,\s]/g, ""));

function NewInvoice() {
  const [room, setRoom] = useRoom();
  const [open, setOpen] = useState(false);
  const [at, setAt] = useState(0);
  const [to, setTo] = useState("Harbour & Lane");
  const [what, setWhat] = useState("Winter catalogue, 400 copies");
  const [amount, setAmount] = useState("3200");
  const [sent, setSent] = useState(SENT);
  const [made, setMade] = useState("");
  const row = useRef<HTMLLIElement>(null);
  const theirs = useArrival(() => setOpen(true));
  const step = STEPS[at];
  return (
    <Room roomRef={setRoom} className="min-h-[500px] px-3 pt-5 sm:px-6 sm:pt-7">
      <div className={card}>
        <div className="flex items-center justify-between gap-4 border-b py-3.5 pr-4 pl-5">
          <p className="text-[15px] font-medium tracking-[-0.01em]">Invoices</p>
          <Dialog
            open={open}
            modal={false}
            dirty={at > 0}
            onOpenChange={(next, details) => {
              if (!next && elsewhere(room, details)) return details.cancel();
              if (next) {
                theirs.current = true;
                setMade("");
                setAt(0);
              }
              setOpen(next);
            }}
          >
            <DialogTrigger render={<Button size="sm" />}>New invoice</DialogTrigger>
            <DialogContent size="sm" container={room} into={() => row.current} initialFocus={() => theirs.current}>
              <DialogHeader>
                <DialogTitle>New invoice</DialogTitle>
                <DialogDescription>{SAY[step]}</DialogDescription>
              </DialogHeader>
              <Form
                className="contents"
                onFormSubmit={() => {
                  if (at < 2) return setAt(at + 1);
                  const no = `INV-${2042 + sent.filter((s) => s.sent).length}`;
                  setSent([{ no, to, amount: number(amount), sent: true }, ...sent].slice(0, 6));
                  setMade(no);
                  setOpen(false);
                }}
              >
                <DialogSteps value={step} order={STEPS}>
                  <DialogStep value="who">
                    <RadioGroup aria-label="Client" value={to} onValueChange={(v) => setTo(String(v))} className="gap-0">
                      {CLIENTS.slice(0, 3).map((c) => (
                        <label key={c.name} className="flex h-12 items-center gap-3 border-b text-sm last:border-b-0">
                          <Radio value={c.name} />
                          <span className="flex-1 font-medium">{c.name}</span>
                          <span className="text-[13px]/[18px] text-muted-foreground">{c.note}</span>
                        </label>
                      ))}
                    </RadioGroup>
                  </DialogStep>
                  <DialogStep value="what" className="flex flex-col gap-4">
                    <Field name="what" validate={(v) => (step !== "what" || String(v ?? "").trim() ? null : "Say what the work was.")}>
                      <FieldLabel>Work</FieldLabel>
                      <Input value={what} onValueChange={setWhat} autoComplete="off" />
                      <FieldDescription>It’s the first line of the invoice.</FieldDescription>
                      <FieldError />
                    </Field>
                    <Field name="amount" validate={(v) => (step !== "what" || number(String(v ?? "")) > 0 ? null : "Enter an amount, like 3200.")}>
                      <FieldLabel>Amount, in pounds</FieldLabel>
                      <Input value={amount} onValueChange={setAmount} inputMode="decimal" autoComplete="off" />
                      <FieldDescription>Without VAT.</FieldDescription>
                      <FieldError />
                    </Field>
                  </DialogStep>
                  <DialogStep value="check">
                    <dl className="text-sm">
                      <div className="flex justify-between gap-6 pb-3">
                        <dt className="text-muted-foreground">To</dt>
                        <dd className="font-medium">{to}</dd>
                      </div>
                      <div className="flex justify-between gap-6 border-t py-3">
                        <dt className="min-w-0">{what}</dt>
                        <dd className="tabular-nums">{money.format(number(amount) || 0)}</dd>
                      </div>
                      <div className="flex items-baseline justify-between gap-6 border-t-4 border-double border-t-foreground/60 pt-3">
                        <dt className="font-medium">Due in 14 days</dt>
                        <dd className="text-[19px]/[24px] font-medium tabular-nums">{money.format(number(amount) || 0)}</dd>
                      </div>
                    </dl>
                  </DialogStep>
                </DialogSteps>
                <DialogFooter>
                  <Badge appearance="plain" phase={at / 2} className="mr-auto font-normal text-muted-foreground max-sm:hidden" aria-live="polite">
                    {`${at + 1} of 3`}
                  </Badge>
                  {at === 0 ? (
                    <DialogClose render={<Button variant="secondary" type="button" />}>Cancel</DialogClose>
                  ) : (
                    <Button variant="secondary" type="button" onClick={() => setAt(at - 1)}>
                      Back
                    </Button>
                  )}
                  <Button type="submit" className="sm:min-w-[116px]">
                    {at < 2 ? "Next" : "Send invoice"}
                  </Button>
                </DialogFooter>
              </Form>
            </DialogContent>
          </Dialog>
        </div>
        <ul className="px-5 py-1">
          {sent.map((s) => (
            <li key={s.no} ref={s.no === made ? row : undefined} className="flex h-12 items-center gap-4 border-b text-sm last:border-b-0">
              <span className="w-20 text-muted-foreground tabular-nums max-sm:hidden">{s.no}</span>
              <span className="min-w-0 flex-1 truncate font-medium">{s.to}</span>
              <Badge appearance="plain" phase={s.sent ? 0.25 : 1} tone={s.sent ? "neutral" : "success"} className="w-14">
                {s.sent ? "Sent" : "Paid"}
              </Badge>
              <span className="w-24 text-right tabular-nums">{money.format(s.amount)}</span>
            </li>
          ))}
        </ul>
        <p role="status" className="sr-only">
          {made && `${made} sent to ${to}.`}
        </p>
      </div>
    </Room>
  );
}

const TERMS = [
  ["What you’re buying", "A print run of 400 copies, folded and stitched, on the paper named in the estimate. If that paper runs out we’ll ask you before we use another."],
  ["Proofs", "You’ll see one set of proofs. Changes to them are included; a second set is charged at cost."],
  ["When it’s ready", "Two weeks from the day you approve the proofs. We’ll write if anything holds it up, on the day we know."],
  ["Paying", "Half when you approve the proofs and half on delivery. Invoices are due in 14 days."],
  ["If something is wrong", "Tell us within a week and we’ll print it again or give your money back, whichever you’d rather."],
  ["Your files", "They stay yours. We keep them for a year in case you want more, then delete them."],
];

function Terms() {
  const [agreed, setAgreed] = useState(false);
  return (
    <div className="flex flex-col items-center gap-3">
      <Dialog>
        <DialogTrigger render={<Button variant="secondary" />}>Read the print terms</DialogTrigger>
        <DialogContent className="sm:max-h-[min(560px,calc(100dvh-2rem))]">
          <DialogHeader>
            <DialogTitle>Print terms</DialogTitle>
            <DialogDescription>For the Ferrow winter catalogue</DialogDescription>
          </DialogHeader>
          <DialogBody tabIndex={0} role="region" aria-label="The terms" className="flex flex-col gap-5">
            {TERMS.map(([title, text]) => (
              <div key={title}>
                <p className="text-sm font-medium">{title}</p>
                <p className="mt-1 text-sm leading-[22px] text-pretty text-muted-foreground">{text}</p>
              </div>
            ))}
          </DialogBody>
          <DialogFooter>
            <DialogClose render={<Button variant="secondary" />}>Not now</DialogClose>
            <DialogClose render={<Button />} onClick={() => setAgreed(true)}>
              Agree
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
      <p role="status" className="h-5 text-[13px]/[20px] text-muted-foreground">
        {agreed ? "Agreed." : ""}
      </p>
    </div>
  );
}

const Proof = ({ state }: { state: string }) => (state === "long" ? <Terms /> : state === "steps" ? <NewInvoice /> : <AddClient />);

/** Tile: the sheet goes back into its button and is drawn out again. */
function Tile({ run }: { run: number }) {
  const [out, setOut] = useState(true);
  useEffect(() => {
    if (!run) return;
    setOut(false);
    const t = window.setTimeout(() => setOut(true), 380);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="moon-halftone relative h-[154px] w-[252px] rounded-[12px]">
      <Button size="sm" tabIndex={-1} className="absolute top-3 right-3">
        Add client
      </Button>
      <div className="absolute top-[34px] left-5 drop-shadow-[0_6px_14px_rgb(28_25_23/0.14)]">
        <div
          className={cn(
            "w-[184px] rounded-[11px] bg-popover text-popover-foreground transition-[transform,clip-path] ease-(--moon-ease-quiet) motion-reduce:transition-none",
            out ? "duration-(--moon-tempo-sheet) [clip-path:inset(0_0_0_0_round_11px)]" : "translate-x-[142px] translate-y-[10px] duration-340 [clip-path:inset(0_100px_100%_0_round_4px)]",
          )}
        >
          <div className="px-3.5 pt-3 pb-3">
            <p className="text-[14px]/[18px] font-medium">Add a client</p>
            <div className="mt-3 h-6 rounded-t-[4px] border-b border-foreground bg-muted/60" />
          </div>
          <div className="flex justify-end gap-1.5 border-t px-3 py-2">
            <span className="rounded-[7px] bg-foreground px-3 py-1 text-[12px]/[16px] font-medium text-background">Add</span>
          </div>
        </div>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
