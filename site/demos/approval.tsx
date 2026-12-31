"use client";

import { DirectionProvider } from "@base-ui/react/direction-provider";
import { Database, GitBranch, Mail } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Approval, commandReaches, type ApprovalReach, type ApprovalValue } from "@/registry/moonlit/approval";
import { wait } from "./agent";
import type { Demo } from "./types";
import { part } from "@/site/parts/approval";

/* A studio's bookkeeping agent, on the morning it finds three late invoices. */
const mail = <Mail />;
const email = (to: string, subject: string, message: string): ApprovalValue[] => [
  { id: "to", label: "To", value: to, check: (v) => !/^\S+@\S+\.\S+$/.test(v) && "That isn’t an email address." },
  { id: "subject", label: "Subject", value: subject },
  { id: "message", label: "Message", lines: true, value: message },
];
const LETTER = "Hello Ines,\n\nInvoice 2039 for £4,800 was due on 9 December. Could you tell me when it will be paid?\n\nThank you,\nNorthfield Studio";
const EMAIL = email("accounts@halden.example", "Invoice 2039 is 21 days late", LETTER);
const reachesFor = (to: string, company: string): ApprovalReach[] => {
  const at = to.slice(to.indexOf("@"));
  return [
    { id: "person", label: "This address", words: `Any email to ${to}`, frees: { subject: true, message: true } },
    { id: "company", label: company, words: `Any email to someone at ${company}`, frees: { to: at, subject: true, message: true } },
    { id: "all", label: "Anyone", words: "Any email, to anyone at all", frees: { to: true, subject: true, message: true }, wide: true },
  ];
};
const REACHES = reachesFor("accounts@halden.example", "Halden Press");
const PAST = ["accounts@halden", "ines@halden", "hello@ferrow", "accounts@halden", "print@halden", "studio@oakes", "accounts@halden", "hello@ferrow", "accounts@halden"].map((who) => ({ to: `${who}.example`, subject: "", message: "" }));
const WORDS = { once: "Send once", always: "Always send", no: "Don’t send", holding: "Sending to Halden Press", running: "Sending", done: "Sent to Halden Press", denied: "Not sent", failed: "It wasn’t sent", undone: "Called back" };
const letter = { title: "Send this email?", from: "Bookkeeper, using Mail", icon: mail, words: WORDS };

function One() {
  return <Approval {...letter} values={EMAIL} reaches={REACHES} past={PAST} onAllow={() => wait(1200)} onDeny={() => {}} onUndo={() => {}} onRevoke={() => {}} />;
}

/* Five in the queue: what's in front, and what one position of the fader settles with it. */
type Ask = { id: string; to: string; who: string; subject: string; message: string };
const QUEUE: Ask[] = [
  { id: "2039", to: "accounts@halden.example", who: "Halden Press", subject: "Invoice 2039 is 21 days late", message: "Hello Ines,\n\nInvoice 2039 for £4,800 was due on 9 December. When will it be paid?" },
  { id: "2044", to: "hello@ferrow.example", who: "Ferrow & Oakes", subject: "Invoice 2044 is 5 days late", message: "Hello,\n\nInvoice 2044 for £2,135 was due on Friday." },
  { id: "2051", to: "ines@halden.example", who: "Halden Press", subject: "The proofs for the spring list", message: "Hello Ines,\n\nThe proofs are ready to look at." },
  { id: "2052", to: "accounts@halden.example", who: "Halden Press", subject: "A copy of invoice 1988", message: "Hello,\n\nHere is the copy you asked for." },
];
function Several() {
  const [queue, setQueue] = useState(QUEUE);
  const [record, setRecord] = useState<{ front: Ask; reach: string | null; also: number } | null>(null);
  const front = queue[0];
  const values = (a: Ask) => ({ to: a.to, subject: a.subject, message: a.message });
  return (
    <div className="grid gap-3">
      {record && (
        <Approval
          key={`record-${record.front.id}`}
          {...letter}
          values={email(record.front.to, record.front.subject, record.front.message)}
          reaches={reachesFor(record.front.to, record.front.who)}
          reach={record.reach}
          state="done"
          at="14:06"
          words={{ ...WORDS, done: record.also ? `${record.also + 1} emails sent` : `Sent to ${record.front.who}` }}
        />
      )}
      {front ? (
        <Approval
          key={front.id}
          {...letter}
          values={email(front.to, front.subject, front.message)}
          reaches={reachesFor(front.to, front.who)}
          past={PAST}
          waiting={queue.slice(1).map((a) => ({ id: a.id, values: values(a), words: `${a.who} · ${a.subject}` }))}
          onLook={(id) => setQueue((q) => [q.find((a) => a.id === id)!, ...q.filter((a) => a.id !== id)])}
          words={{ ...WORDS, holding: `Sending to ${front.who}` }}
          grace={2500}
          onAllow={async ({ always, also }) => {
            await wait(700);
            setRecord({ front, reach: always?.id ?? null, also: also.length });
            setQueue((q) => q.filter((a) => a.id !== front.id && !also.includes(a.id)));
          }}
          onDeny={() => setQueue((q) => q.slice(1))}
        />
      ) : (
        <p className="text-center text-[13px]/[18px] text-muted-foreground">Nothing is waiting.</p>
      )}
    </div>
  );
}

const PUSH = "git push origin main";
const PUSHES = ["git push origin main", "git push origin fix/late-fees", "git push origin main", "git push origin main", "git push --force origin main", "git push origin fix/totals", "git push upstream main"].map((command) => ({ command }));

function Flaky() {
  const tries = useRef(0);
  return (
    <Approval
      {...letter}
      values={EMAIL}
      reaches={REACHES}
      past={PAST}
      grace={1500}
      onAllow={async () => {
        await wait(1200);
        if (!tries.current++) throw new Error("The mail server didn’t answer, so nothing was sent.");
      }}
    />
  );
}

const LONG_TO = "accounts-payable-and-supplier-onboarding@international-division.halden-press.example";

function State({ state }: { state: string }) {
  switch (state) {
    case "waiting":
      return <Several />;
    case "command":
      return (
        <Approval
          title="Push to main?"
          from="Coder, in northfield/invoices"
          icon={<GitBranch />}
          values={[{ id: "command", label: "Command", value: PUSH, code: true }]}
          reaches={commandReaches("command", PUSH)}
          past={PUSHES}
          words={{ once: "Run once", always: "Always run", holding: "Running git push", running: "Running", done: "Pushed to main", denied: "Not run" }}
          onAllow={() => wait(1600)}
          onRevoke={() => {}}
        />
      );
    case "danger":
      return (
        <Approval
          title="Delete 214 rows?"
          from="Coder, using the database"
          icon={<Database />}
          values={[
            { id: "query", label: "Query", value: "delete from invoices where status = 'draft' and updated_at < '2026-01-01'", code: true },
            { id: "database", label: "Database", value: "northfield-live", editable: false },
          ]}
          risk="destructive"
          warning="This is the live database. The rows can’t be brought back."
          words={{ once: "Delete 214 rows", no: "Don’t delete", holding: "Deleting 214 rows", running: "Deleting", done: "214 rows deleted", denied: "Nothing deleted" }}
          grace={8000}
          onAllow={() => wait(1200)}
        />
      );
    case "failed":
      return <Flaky />;
    case "record":
      return (
        <div className="grid gap-3">
          <Approval {...letter} values={EMAIL} reaches={REACHES} state="done" at="14:06" onUndo={() => {}} />
          <Approval {...letter} values={EMAIL} reaches={REACHES} defaultReach="person" state="done" at="14:09" onRevoke={() => {}} />
          <Approval {...letter} values={EMAIL} state="denied" at="14:11" />
          <Approval {...letter} values={EMAIL} state="expired" words={{ expired: "No longer needed" }} from="Halden Press paid at 14:20" />
        </div>
      );
    case "long":
      return (
        <Approval
          title="Send this email to everybody who has not yet returned a signed copy of the framework agreement for 2027?"
          from="Contracts and Renewals Assistant for the Northfield Studio Shared Services Team, using Mail"
          icon={mail}
          values={[
            { id: "to", label: "Recipients", value: LONG_TO },
            { id: "message", label: "Message", lines: true, value: Array.from({ length: 3 }, () => "We have not yet had your signed copy of the framework agreement. It covers every job from 1 January, and without it we can’t open new orders for your team.").join("\n\n") },
          ]}
          reaches={[
            { id: "one", label: "Accounts payable and onboarding", words: `Any email to ${LONG_TO}`, frees: { message: true } },
            { id: "all", label: "Anyone", words: "Any email, to anyone at all", frees: { to: true, message: true }, wide: true },
          ]}
          past={Array.from({ length: 14 }, (_, i) => ({ to: i % 3 ? "a@b.example" : LONG_TO, message: "" }))}
          onAllow={() => wait(900)}
        />
      );
    case "rtl":
      return (
        <DirectionProvider direction="rtl">
          <div dir="rtl" lang="ar">
            <Approval
              title="هل أرسل هذه الرسالة؟"
              from="المحاسب، عبر البريد"
              icon={mail}
              values={[
                { id: "to", label: "إلى", value: "accounts@halden.example" },
                { id: "subject", label: "الموضوع", value: "الفاتورة 2039 متأخرة 21 يومًا" },
                { id: "message", label: "الرسالة", lines: true, value: "مرحبًا،\n\nكان موعد سداد الفاتورة 2039 في 9 ديسمبر. متى ستُدفع؟" },
              ]}
              reaches={[
                { id: "person", label: "هذا العنوان", words: "أي رسالة إلى هذا العنوان", frees: { subject: true, message: true } },
                { id: "all", label: "أي شخص", words: "أي رسالة إلى أي شخص", frees: { to: true, subject: true, message: true }, wide: true },
              ]}
              words={{ once: "إرسال مرة", always: "إرسال دائمًا", no: "لا ترسل", holding: "جارٍ الإرسال", running: "يرسل", done: "أُرسلت", denied: "لم تُرسل", thisOnce: "هذه المرة فقط", asksAgain: "سيسأل مرة أخرى", onceLabel: "مرة" }}
              onAllow={() => wait(1200)}
            />
          </div>
        </DirectionProvider>
      );
    default:
      return <One />;
  }
}

function Proof({ state }: { state: string }) {
  return (
    <div className="mx-auto w-full max-w-[480px]">
      <State key={state} state={state} />
    </div>
  );
}

const ADDRESS_ONLY = REACHES.map((r): ApprovalReach => ({ ...r, frees: r.frees.to ? { to: r.frees.to } : {} }));
const STOPS = [null, "person", "company", "all"];
/** Tile: the fader goes one stop further, and the words it frees light up. */
function Tile({ run }: { run: number }) {
  const [at, setAt] = useState(2);
  useEffect(() => {
    if (run) setAt((n) => (n + 1) % STOPS.length);
  }, [run]);
  return (
    <div className="h-[186px] w-[262px]">
      <div className="w-[350px] origin-top-left scale-[0.75]">
        <Approval title="Send this email?" from="Bookkeeper, using Mail" icon={mail} values={[{ id: "to", label: "To", value: "accounts@halden.example" }]} reaches={ADDRESS_ONLY} reach={STOPS[at]} words={WORDS} />
      </div>
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
