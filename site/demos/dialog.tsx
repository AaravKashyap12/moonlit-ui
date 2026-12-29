"use client";

import { useEffect, useState } from "react";
import { Form } from "@base-ui/react/form";
import { Button } from "@/registry/moonlit/button";
import { Dialog, DialogBody, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/registry/moonlit/dialog";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/registry/moonlit/field";
import { Input } from "@/registry/moonlit/input";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/dialog";

function AddClient() {
  const [open, setOpen] = useState(false);
  const [clients, setClients] = useState(["Harbour & Lane", "Northfield Studio", "Okafor Studio"]);
  const [added, setAdded] = useState("");
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-[14px] bg-card text-card-foreground shadow-(--moon-elevation-sheet)">
      <div className="flex items-center justify-between gap-4 border-b py-3.5 pr-4 pl-5">
        <p className="text-[15px] font-medium tracking-[-0.01em]">Clients</p>
        <Dialog open={open} onOpenChange={setOpen}>
          <DialogTrigger render={<Button size="sm" />}>Add client</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Add a client</DialogTitle>
              <DialogDescription>You can invoice them straight away.</DialogDescription>
            </DialogHeader>
            <Form
              className="contents"
              onFormSubmit={(v) => {
                const name = String(v.client).trim();
                setClients((c) => [...c.slice(-3), name]);
                setAdded(name);
                setOpen(false);
              }}
            >
              <DialogBody className="flex flex-col gap-4">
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
      <ul className="px-5 py-1.5">
        {clients.map((c) => (
          <li key={c} className="flex h-10 items-center text-sm">
            <span className="min-w-0 truncate">{c}</span>
          </li>
        ))}
      </ul>
      <p role="status" className="sr-only">
        {added && `${added} added.`}
      </p>
    </div>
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

const Proof = ({ state }: { state: string }) => (state === "long" ? <Terms /> : <AddClient />);

/** Tile: the sheet is laid down again: a little crooked, then square. */
function Tile({ run }: { run: number }) {
  const [up, setUp] = useState(true);
  useEffect(() => {
    if (!run) return;
    setUp(false);
    const t = window.setTimeout(() => setUp(true), 260);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="moon-halftone relative grid h-[150px] w-[248px] place-items-center rounded-[12px]">
      <div
        className={cn(
          "w-[204px] rounded-[11px] bg-popover text-popover-foreground shadow-(--moon-elevation-sheet)",
          up
            ? "transition-[translate,rotate,scale,opacity] duration-(--moon-tempo-sheet) ease-(--moon-ease-quiet)"
            : "translate-y-2.5 scale-[0.97] rotate-[-1.2deg] opacity-0 transition-opacity duration-150 motion-reduce:translate-y-0 motion-reduce:scale-100 motion-reduce:rotate-0",
        )}
      >
        <div className="px-3.5 pt-3 pb-3">
          <p className="text-[14px]/[18px] font-medium">Add a client</p>
          <div className="mt-3 h-6 rounded-t-[4px] border-b border-foreground bg-muted/60" />
        </div>
        <div className="flex justify-end gap-1.5 border-t px-3 py-2">
          <Button size="sm" variant="secondary" tabIndex={-1}>
            Cancel
          </Button>
          <Button size="sm" tabIndex={-1}>
            Add
          </Button>
        </div>
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
