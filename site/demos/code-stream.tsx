"use client";

import { useEffect, useMemo, useState } from "react";
import { CodeStream, type CodeStreamProps } from "@/registry/moonlit/code-stream";
import type { Demo } from "./types";
import { part } from "@/site/parts/code-stream";

/* The studio's late-fee module. An agent is asked to charge by the day, and to leave paid invoices alone. */
const HEAD = `import { differenceInDays } from "date-fns";
import { db } from "./db";
import type { Invoice, Fee } from "./types";

/** What the law allows, a year, over the base rate. */
const STATUTORY = 0.08;
const BASE_RATE = 0.0375;

export async function openInvoices(client?: string): Promise<Invoice[]> {
  const rows = await db.query("select * from invoices where paid_at is null");
  return client ? rows.filter((row) => row.client === client) : rows;
}

export function daysLate(invoice: Invoice, on = new Date()) {
  return Math.max(0, differenceInDays(on, invoice.dueAt));
}
`;
const MIDDLE = `
export function describe(fee: Fee) {
  const pounds = (fee.amount / 100).toFixed(2);
  return \`£\${pounds} for \${fee.days} days\`;
}

export async function record(fee: Fee) {
  await db.query("insert into fees (invoice, amount, days) values ($1, $2, $3)", [
    fee.invoice,
    fee.amount,
    fee.days,
  ]);
}

export async function forgive(invoice: string) {
  await db.query("delete from fees where invoice = $1", [invoice]);
}
`;
const BEFORE = `${HEAD}
export function lateFee(invoice: Invoice): Fee {
  const days = daysLate(invoice);
  // a flat charge after the first week
  const amount = days > 7 ? 4000 : 0;
  return { invoice: invoice.id, days, amount };
}
${MIDDLE}
export async function chargeAll() {
  for (const invoice of await openInvoices()) {
    await record(lateFee(invoice));
  }
}
`;
const AFTER = `${HEAD}
export function lateFee(invoice: Invoice, on = new Date()): Fee {
  const days = daysLate(invoice, on);
  // interest runs from the day after it was due
  const yearly = invoice.total * (STATUTORY + BASE_RATE);
  const amount = Math.round((yearly / 365) * days);
  return { invoice: invoice.id, days, amount };
}
${MIDDLE}
export async function chargeAll() {
  for (const invoice of await openInvoices()) {
    const fee = lateFee(invoice);
    if (fee.amount > 0) await record(fee);
  }
}
`;
const NEW = `import { lateFee } from "./late-fees";

test("a day late costs a day's interest", () => {
  const invoice = { id: "INV-2039", total: 480_000, dueAt: new Date("2026-12-09") };
  const fee = lateFee(invoice, new Date("2026-12-10"));
  expect(fee.days).toBe(1);
  expect(fee.amount).toBe(155);
});
`;
const WIDE = 'export const statement = "Interest at eight per cent a year above the base rate is charged from the day after the invoice was due until the day it is paid in full, together with a fixed sum for the cost of recovering it.";\n';

/** Hands the file over the way a model does: in pieces, faster than anyone reads. */
function useWriting(file: string, run = 1) {
  const [n, setN] = useState(0);
  useEffect(() => setN(0), [run]);
  useEffect(() => {
    if (n >= file.length) return;
    const t = window.setTimeout(() => setN((v) => Math.min(file.length, v + 60)), n ? 30 : 500);
    return () => clearTimeout(t);
  }, [n, file]);
  return { code: file.slice(0, n), state: n >= file.length ? ("done" as const) : ("writing" as const) };
}
function Rewriting(props: Partial<CodeStreamProps>) {
  const stream = useWriting(AFTER);
  const [stopped, setStopped] = useState<string | null>(null);
  return <CodeStream name="late-fees.ts" lang="ts" before={BEFORE} {...stream} {...(stopped === null ? {} : { code: stopped, state: "stopped" as const })} onStop={() => setStopped(stream.code)} {...props} />;
}
const Writing = () => <CodeStream name="late-fees.test.ts" lang="ts" {...useWriting(NEW)} />;

function State({ state }: { state: string }) {
  const half = useMemo(() => AFTER.slice(0, AFTER.indexOf("const amount") - 2), []);
  switch (state) {
    case "done":
      return <CodeStream name="late-fees.ts" lang="ts" before={BEFORE} code={AFTER} />;
    case "new":
      return <Writing />;
    case "stopped":
      return <CodeStream name="late-fees.ts" lang="ts" before={BEFORE} code={half} state="stopped" />;
    case "same":
      return <CodeStream name="late-fees.ts" lang="ts" before={BEFORE} code={BEFORE} />;
    case "long":
      return <CodeStream name="a-file-with-a-very-long-name-that-has-to-be-cut-somewhere/terms.ts" lang="ts" before={WIDE.replace("eight", "ten")} code={WIDE} />;
    default:
      return <Rewriting />;
  }
}
function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <State key={state} state={state} />
    </div>
  );
}

const SMALL_BEFORE = `${Array.from({ length: 40 }, (_, i) => `const line${i} = ${i};`).join("\n")}\nconst fee = days > 7 ? 40 : 0;\nreturn fee;\n`;
const SMALL_AFTER = SMALL_BEFORE.replace("days > 7 ? 40 : 0", "rate * days");
function Again({ run }: { run: number }) {
  return <CodeStream name="late-fees.ts" lang="ts" before={SMALL_BEFORE} {...useWriting(SMALL_AFTER, run)} />;
}
/** Tile: it skims past forty lines and writes the one that's different. */
function Tile({ run }: { run: number }) {
  return (
    <div className="h-[158px] w-[262px]">
      <div className="w-[328px] origin-top-left scale-[0.8]">{run ? <Again key={run} run={run} /> : <CodeStream name="late-fees.ts" lang="ts" before={SMALL_BEFORE} code={SMALL_AFTER} />}</div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
