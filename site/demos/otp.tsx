"use client";

import { useEffect, useId, useState } from "react";
import { OtpInput } from "@/registry/moonlit/otp-input";
import { Button } from "@/registry/moonlit/button";
import { cn } from "@/lib/utils";
import type { Demo } from "./types";
import { part } from "@/site/parts/otp";

type Status = "idle" | "checking" | "wrong" | "ok";

function CodeCard({
  title,
  body,
  answer,
  mode,
  hint,
  success,
}: {
  title: string;
  body: React.ReactNode;
  answer: string;
  mode: "digits" | "alphanumeric";
  hint: string;
  success: string;
}) {
  const [status, setStatus] = useState<Status>("idle");
  const [value, setValue] = useState("");
  const msg = useId();
  const heading = useId();
  const message =
    status === "checking" ? "Checking…" : status === "wrong" ? "That code didn’t match. Check it and try again." : status === "ok" ? success : hint;
  return (
    <div className="mx-auto w-full max-w-[400px] rounded-[16px] bg-card p-6 shadow-(--moon-elevation-sheet) max-[400px]:px-4">
      <h3 id={heading} className="text-[19px] leading-6 font-medium tracking-[-0.01em] text-foreground">
        {title}
      </h3>
      <p className="mt-1.5 text-sm text-muted-foreground text-pretty">{body}</p>
      <OtpInput
        className="mt-5"
        mode={mode}
        value={value}
        onValueChange={(v) => {
          setValue(v);
          if (v && status !== "checking") setStatus("idle");
        }}
        aria-labelledby={heading}
        aria-describedby={msg}
        onComplete={(code) => {
          setStatus("checking");
          return new Promise<boolean>((resolve) =>
            setTimeout(() => {
              const ok = code === answer;
              setStatus(ok ? "ok" : "wrong");
              resolve(ok);
            }, 420),
          );
        }}
      />
      <p
        id={msg}
        aria-live="polite"
        className={cn(
          "mt-3 min-h-5 text-[13px]/[18px] transition-[color] duration-(--moon-tempo-hover) ease-(--moon-ease-quiet)",
          status === "wrong" ? "text-destructive" : status === "ok" ? "text-(--moon-success)" : "text-muted-foreground",
        )}
      >
        {message}
      </p>
      <div className="mt-5 flex items-center justify-between border-t pt-4">
        <span className="text-[13px]/[18px] text-muted-foreground">Didn’t get it?</span>
        <Button
          variant="ghost"
          size="sm"
          className="-mr-3"
          onClick={() => {
            setValue("");
            setStatus("idle");
          }}
        >
          Send a new code
        </Button>
      </div>
    </div>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "invite")
    return (
      <CodeCard
        key="invite"
        title="Enter your invite code"
        body="Six letters or numbers, from the email your editor sent."
        mode="alphanumeric"
        answer="PRF8K2"
        hint="Try PRF 8K2. Paste works too."
        success="Invite accepted. Welcome to the studio."
      />
    );
  return (
    <CodeCard
      key="verify"
      title="Check your email"
      body={
        <>
          We sent a 6-digit code to <span className="text-foreground">m•••@proof.studio</span>.
        </>
      }
      mode="digits"
      answer="428913"
      hint="Try 428 913; any other code is turned away."
      success="Signed in. Taking you to your proofs."
    />
  );
}

const codes = ["428913", "570264", "319508"];

/** Tile: a code is pasted and ripples in, each digit inking into its cell. */
function Tile({ run }: { run: number }) {
  const [value, setValue] = useState(codes[0]);
  useEffect(() => {
    if (!run) return;
    setValue("");
    const raf = requestAnimationFrame(() => setValue(codes[run % codes.length]));
    return () => cancelAnimationFrame(raf);
  }, [run]);
  return <OtpInput inert value={value} aria-label="Sign-in code" className="[--otp-cell-w:30px] [--otp-cell-h:38px] [--otp-gap:5px] [&_.moon-otp-cell]:text-[18px]" />;
}

function Default({ state }: { state: string }) {
  const n = 6;
  return (
    <div className="mx-auto w-full max-w-[360px]">
      <p className="text-sm font-medium text-gray-900 dark:text-gray-100">{state === "invite" ? "Invite code" : "Verification code"}</p>
      <div className="mt-2 flex gap-2">
        {Array.from({ length: n }, (_, i) => (
          <input
            key={i}
            maxLength={1}
            inputMode={state === "invite" ? "text" : "numeric"}
            aria-label={`Character ${i + 1}`}
            className="size-11 rounded-md border border-gray-300 bg-white text-center text-lg text-gray-900 focus:border-gray-500 focus:ring-2 focus:ring-gray-400 focus:outline-none dark:border-gray-600 dark:bg-gray-800 dark:text-gray-100"
          />
        ))}
      </div>
      <button className="mt-4 rounded-md bg-gray-900 px-4 py-2 text-sm font-medium text-white hover:bg-gray-800 dark:bg-gray-100 dark:text-gray-900">Verify</button>
    </div>
  );
}

export const demo: Demo = {
  part,
  Proof,
  Tile,
  Default,
};
