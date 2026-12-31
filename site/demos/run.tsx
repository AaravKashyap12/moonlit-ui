"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { CalendarDays, CreditCard, Database, Mail, MessageSquare } from "lucide-react";
import { useEffect, useState } from "react";
import { Approval } from "@/registry/moonlit/approval";
import { Run, type RunStep } from "@/registry/moonlit/run";
import type { Plan } from "./agent";
import type { Demo } from "./types";
import { useAgent } from "./use-agent";
import { part } from "@/site/parts/run";

const books = <Database />;
const payments = <CreditCard />;
const mail = <Mail />;
const calendar = <CalendarDays />;

const read: Plan = { id: "read", doing: "Reading 12 invoices", did: "Read 12 invoices", icon: books, ms: 1300, note: "£21,480 in all", detail: <pre>{"select number, client, total, due\nfrom invoices\nwhere paid_at is null\n\n12 rows"}</pre> };
const match: Plan = { id: "match", doing: "Checking them against payments", did: "Checked them against payments", icon: payments, ms: 3800, note: "9 are paid", detail: "Nine payments match by amount and reference. INV-2039, INV-2044 and INV-2047 have none." };
const history: Plan = { id: "history", doing: "Looking at who pays late", did: "Looked at who pays late", icon: calendar, ms: 1900, beside: true, note: "Halden Press, twice", detail: "Halden Press paid late in March and in August, both times within two days of a call." };
const write: Plan = { id: "write", doing: "Writing three reminders", did: "Wrote three reminders", icon: mail, ms: 2600, note: "Saved as drafts", detail: "To Halden Press, Ferrow & Oakes and Marlow Print. The first is firmer, as it’s 21 days late." };
const DONE = "3 invoices are late, £8,185 in all";

const PLAN = [read, match, history, write];
const RETRY = [read, { ...match, fails: 2, rest: 2000, error: "Payments didn’t answer" }, write];
const BREAKS = [read, { ...match, ms: 2200, fails: 1, error: "Payments turned it away", reason: "The key it was given can’t read payments. The 12 invoices it has read are kept, so it will go on from here." }, write];
const ASKS: Plan[] = [read, match, write, { id: "send", doing: "Sending the reminders", did: "Sent the reminders", icon: mail, ms: 1500, note: "3 sent", asks: true }];

function Playing({ plan, given }: { plan: Plan[]; given?: RunStep[] }) {
  const { agent } = useAgent(plan, given);
  return <Run summary={DONE} {...agent} />;
}

function Asking() {
  const { agent, answer } = useAgent(ASKS);
  return (
    <Run {...agent} summary="Three reminders sent">
      <Approval
        title="Send three reminders?"
        from="Bookkeeper, using Mail"
        icon={mail}
        values={[
          { id: "to", label: "To", value: "Halden Press, Ferrow & Oakes, Marlow Print", editable: false },
          { id: "from", label: "From", value: "studio@northfield.example" },
        ]}
        reaches={[
          { id: "late", label: "Late invoices", words: "Reminders for any late invoice", frees: { to: true } },
          { id: "any", label: "Any reminder", words: "Any reminder, from any address", frees: { to: true, from: true }, wide: true },
        ]}
        words={{ once: "Send once", always: "Always send", no: "Don’t send", holding: "Sending three reminders", done: "Sent", denied: "Not sent" }}
        grace={2500}
        onAllow={() => answer(true)}
        onDeny={() => answer(false)}
      />
    </Run>
  );
}

/* Runs that are over, with the times they happened at. */
const T = 1_798_600_000_000;
const past = (id: string, did: string, icon: React.ReactNode, from: number, to: number, more: Partial<RunStep> = {}): RunStep => ({ id, doing: did, did, icon, state: "done", spans: [{ from: T + from, to: T + to }], ...more });
const FINISHED: RunStep[] = [
  past("a", "Read 12 invoices", books, 0, 2100, { note: "£21,480 in all", detail: read.detail }),
  past("b", "Checked them against payments", payments, 0, 0, { note: "9 are paid", detail: match.detail, spans: [{ from: T + 2100, to: T + 4600, kind: "failed" }, { from: T + 4600, to: T + 8600, kind: "pause" }, { from: T + 8600, to: T + 21400 }] }),
  past("c", "Looked at who pays late", calendar, 8600, 14200, { note: "Halden Press, twice", detail: history.detail }),
  past("d", "Wrote three reminders", mail, 21400, 30900, { note: "Saved as drafts", detail: write.detail }),
  past("e", "Sent the reminders", mail, 0, 0, { note: "3 sent", spans: [{ from: T + 30900, to: T + 160900, kind: "asking" }, { from: T + 160900, to: T + 163600 }] }),
  past("f", "Told the studio", <MessageSquare />, 163600, 164700, { note: "In #accounts" }),
];
/** Three are done and it was stopped. Carried on, it does the last two. */
const HALFWAY = FINISHED.slice(0, 3);
const REST: Plan[] = [
  { ...read, id: "a" },
  { ...match, id: "b" },
  { ...history, id: "c" },
  { ...write, id: "d", doing: "Write three reminders" },
  { id: "e", doing: "Send the reminders", did: "Sent the reminders", icon: mail, ms: 1500, note: "3 sent" },
];
const MANY = Array.from({ length: 34 }, (_, i) => past(`m${i}`, `Read ${["ledger", "receipts", "statement", "contract"][i % 4]}-${2010 + i}.pdf`, books, i * 1700, i * 1700 + 400 + ((i * 7919) % 1300)));
const LONG = [
  past("l1", "Read every invoice, credit note, statement and receipt that has been filed since the studio opened", books, 0, 4000, { note: "1,284 documents in four languages and seven currencies" }),
  past("l2", "Checked_against_the_international_payments_reconciliation_export_2026_12_30.csv", payments, 4000, 9000),
];
const ARABIC = [past("r1", "قرأ 12 فاتورة", books, 0, 2100, { note: "21,480 £" }), past("r2", "قارنها بالمدفوعات", payments, 2100, 14400), past("r3", "كتب ثلاثة تذكيرات", mail, 14400, 20900)];

function State({ state }: { state: string }) {
  switch (state) {
    case "done":
      return <Run steps={FINISHED} state="done" summary={DONE} />;
    case "open":
      return <Run steps={FINISHED} state="done" summary={DONE} defaultOpen />;
    case "asking":
      return <Asking />;
    case "retry":
      return <Playing plan={RETRY} />;
    case "failed":
      return <Playing plan={BREAKS} />;
    case "stopped":
      return <Playing plan={REST} given={HALFWAY} />;
    case "many":
      return <Run steps={MANY} state="done" summary="Read 34 documents and found nothing missing" defaultOpen />;
    case "long":
      return <Run steps={LONG} state="done" summary="Every invoice, credit note, statement and receipt filed since the studio opened agrees with the bank, except for three that were entered twice in 2024" defaultOpen />;
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <Run steps={ARABIC} state="done" summary="ثلاث فواتير متأخرة، والتذكيرات مكتوبة" defaultOpen words={{ time: (ms) => `${Math.round(ms / 1000)} ث`, mark: (ms) => `${ms / 1000} ث` }} />
          </div>
        </DirectionProvider>
      );
    default:
      return <Playing plan={PLAN} />;
  }
}

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[680px]">
      <State key={state} state={state} />
    </div>
  );
}

const SMALL = [past("a", "Read 12 invoices", books, 0, 2100), past("b", "Checked payments", payments, 2100, 9400), past("c", "Wrote reminders", mail, 9400, 13800)];
/** Tile: it folds up into one line, and then each piece drops back into its row. */
function Tile({ run }: { run: number }) {
  const [open, setOpen] = useState(true);
  useEffect(() => {
    if (!run) return;
    setOpen(false);
    const t = window.setTimeout(() => setOpen(true), 1000);
    return () => clearTimeout(t);
  }, [run]);
  return (
    <div className="h-[142px] w-[262px]">
      <div className="w-[328px] origin-top-left scale-[0.8] [&_.moon-run]:[container-type:normal] [&_.moon-run]:[--run-strip:104px]">
        <Run steps={SMALL} state="done" summary="3 are late" open={open} />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
