"use client";

import { useEffect, useState } from "react";
import { Form } from "@base-ui/react/form";
import { Search } from "lucide-react";
import { Button } from "@/registry/moonlit/button";
import { Field, FieldDescription, FieldError, FieldLabel } from "@/registry/moonlit/field";
import { Input, InputAddon, InputGroup, Textarea } from "@/registry/moonlit/input";
import { KbdShortcut } from "@/registry/moonlit/kbd";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/field";

const typos: Record<string, string> = {
  "gmial.com": "gmail.com",
  "gmai.com": "gmail.com",
  "gamil.com": "gmail.com",
  "hotmial.com": "hotmail.com",
  "outlok.com": "outlook.com",
  "yaho.com": "yahoo.com",
};

function checkEmail(value: unknown) {
  const s = String(value ?? "").trim();
  if (!s) return "Enter your work email.";
  if (!s.includes("@")) return "Add the @ and your domain, like ana@studio.com.";
  const [user, domain = ""] = s.split("@");
  if (!user) return "Add your name before the @.";
  if (!domain) return "Add your domain after the @, like studio.com.";
  const fix = typos[domain.toLowerCase()];
  if (fix) return `Did you mean ${user}@${fix}?`;
  if (!/^[^\s@]+\.[a-z]{2,}$/i.test(domain)) return "Finish the domain, like studio.com.";
  return null;
}

function checkWorkspace(value: unknown) {
  const s = String(value ?? "");
  if (!s) return "Choose an address for your workspace.";
  if (/[^a-z0-9-]/.test(s)) return "Use lowercase letters, numbers and dashes.";
  if (s.length < 3) return "Use at least 3 characters.";
  return null;
}

function SignUp() {
  const [done, setDone] = useState<string | null>(null);
  return (
    <div className="mx-auto w-full max-w-[360px] rounded-[14px] bg-card p-6 shadow-(--moon-elevation-sheet)">
      <div className="mb-5">
        <h3 className="text-[24px]/[28px] tracking-[-0.02em] text-foreground">Open your workspace</h3>
      </div>
      <Form
        className="flex flex-col gap-4"
        onFormSubmit={(values) => setDone(String(values.email))}
        onChange={() => setDone(null)}
      >
        <Field name="name">
          <FieldLabel>Name</FieldLabel>
          <Input autoComplete="name" defaultValue="Ana Lindqvist" />
        </Field>
        <Field name="email" validate={checkEmail}>
          <FieldLabel>Work email</FieldLabel>
          <Input type="email" autoComplete="email" spellCheck={false} defaultValue="ana@gmial.com" />
          <FieldDescription>Receipts and sign-in links go here.</FieldDescription>
          <FieldError />
        </Field>
        <Field name="workspace" validate={checkWorkspace}>
          <FieldLabel>Workspace address</FieldLabel>
          <InputGroup>
            <InputAddon>proof.studio/</InputAddon>
            <Input autoComplete="off" spellCheck={false} defaultValue="Lindqvist Studio" />
          </InputGroup>
          <FieldDescription>You can change this later.</FieldDescription>
          <FieldError />
        </Field>
        <div className="mt-1 flex flex-col gap-2.5">
          <Button type="submit" className="w-full pointer-coarse:h-11">
            Create workspace
          </Button>
          <p role="status" aria-live="polite" className="text-center text-[13px]/[18px] text-pretty text-muted-foreground empty:hidden">
            {done && `Workspace created. A sign-in link is on its way to ${done}.`}
          </p>
        </div>
      </Form>
    </div>
  );
}

function Message() {
  return (
    <div className="mx-auto w-full max-w-[420px] rounded-[14px] bg-card p-6 shadow-(--moon-elevation-sheet)">
      <Form onFormSubmit={() => {}}>
        <Field name="message" validate={(v) => (String(v ?? "").trim() ? null : "Write a line or two first.")}>
          <FieldLabel>What should the printer know?</FieldLabel>
          <Textarea rows={3} defaultValue="The blue on page four is a little darker than in the proof. Could you match it to the cover?" />
          <FieldDescription>It grows as you write. The person at the press reads it.</FieldDescription>
          <FieldError />
        </Field>
        <Button type="submit" className="mt-4 pointer-coarse:h-11">
          Send it
        </Button>
      </Form>
    </div>
  );
}

function States() {
  return (
    <div className="mx-auto grid w-full max-w-[560px] gap-x-8 gap-y-6 sm:grid-cols-2">
      <Field>
        <FieldLabel>Rest</FieldLabel>
        <Input placeholder="ana@studio.com" />
        <FieldDescription>Receipts go here.</FieldDescription>
      </Field>
      <div data-proof-focus style={{ ["--rule-origin" as string]: "38%" }}>
        <Field>
          <FieldLabel>Focused</FieldLabel>
          <Input defaultValue="ana@studio.com" />
          <FieldDescription>We only use it for receipts.</FieldDescription>
        </Field>
      </div>
      <Field invalid>
        <FieldLabel>Invalid</FieldLabel>
        <Input defaultValue="ana@studio" />
        <FieldDescription>Receipts go here.</FieldDescription>
        <FieldError match>Finish the domain, like studio.com.</FieldError>
      </Field>
      <Field invalid>
        <FieldLabel>Invalid, with addon</FieldLabel>
        <InputGroup>
          <InputAddon>proof.studio/</InputAddon>
          <Input defaultValue="Lindqvist Studio" />
        </InputGroup>
        <FieldError match>Use lowercase letters, numbers and dashes.</FieldError>
      </Field>
      <Field>
        <FieldLabel>Search</FieldLabel>
        <InputGroup>
          <InputAddon>
            <Search />
          </InputAddon>
          <Input placeholder="Client or invoice" />
          <InputAddon>
            <KbdShortcut static size="sm" keys={["mod", "K"]} className="pointer-coarse:hidden" />
          </InputAddon>
        </InputGroup>
      </Field>
      <Field disabled>
        <FieldLabel optional>Tax number</FieldLabel>
        <Input placeholder="Set by your accountant" />
        <FieldDescription>Only owners can change this.</FieldDescription>
      </Field>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  return state === "states" ? <States /> : state === "message" ? <Message /> : <SignUp />;
}

/** Tile: the rule inks out from the centre, then the red pencil draws under the typo. */
function Tile({ run }: { run: number }) {
  const [phase, setPhase] = useState<"rest" | "blank" | "focus">("rest");
  useEffect(() => {
    if (!run) return;
    setPhase("blank");
    const a = setTimeout(() => setPhase("focus"), 260);
    const b = setTimeout(() => setPhase("rest"), 660);
    return () => [a, b].forEach(clearTimeout);
  }, [run]);
  const invalid = phase === "rest";
  return (
    <div
      className="w-[230px]"
      data-proof-focus={phase === "blank" ? undefined : ""}
      style={{ ["--rule-origin" as string]: "50%" }}
    >
      <Field invalid={invalid}>
        <FieldLabel>Work email</FieldLabel>
        <Input defaultValue="ana@gmial.com" tabIndex={-1} />
        <FieldDescription>Receipts go here.</FieldDescription>
        {invalid && <FieldError match>Did you mean ana@gmail.com?</FieldError>}
      </Field>
    </div>
  );
}

function Default({ state }: { state: string }) {
  const input =
    "h-9 w-full rounded-md border border-gray-300 bg-white px-3 text-sm text-gray-900 placeholder:text-gray-400 focus:border-blue-500 focus:outline-none focus:ring-2 focus:ring-blue-500/30 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100";
  const label = "text-sm font-medium text-gray-700 dark:text-gray-300";
  return (
    <div className={cn("mx-auto flex w-full max-w-[320px] flex-col gap-4", state === "states" && "max-w-[560px]")}>
      <label className="flex flex-col gap-1.5">
        <span className={label}>Name</span>
        <input className={input} defaultValue="Ana Lindqvist" />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className={label}>Work email</span>
        <input className={cn(input, "border-red-500 focus:border-red-500 focus:ring-red-500/30")} defaultValue="ana@gmial.com" />
        <span className="text-xs text-red-600">Please enter a valid email address.</span>
      </label>
      <button className="h-9 rounded-md bg-gray-900 text-sm font-medium text-white dark:bg-white dark:text-gray-900">Create workspace</button>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
