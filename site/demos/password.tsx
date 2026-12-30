"use client";

import { useEffect, useRef, useState } from "react";
import { PasswordField } from "@/registry/moonlit/password-field";
import type { Demo } from "@/site/demos/types";
import { part } from "@/site/parts/password";

const you = ["Mara Quill", "mara@quill.example"];

function Choose({ start, shown }: { start: string; shown?: boolean }) {
  return (
    <div className="mx-auto grid w-full max-w-[380px] gap-2 text-[13px]/[18px]">
      <label htmlFor="choose" className="pl-1 font-[540] text-foreground">Choose a password</label>
      <PasswordField id="choose" name="password" own={you} defaultValue={start} defaultShown={shown} />
    </div>
  );
}

function SignIn() {
  return (
    <div className="mx-auto grid w-full max-w-[320px] gap-1.5 text-[13px]/[18px]">
      <label htmlFor="password" className="flex justify-between font-[540] text-foreground">
        Password <a href="#forgotten" className="font-[480] text-muted-foreground underline underline-offset-3">Forgotten it?</a>
      </label>
      <PasswordField id="password" name="password" meter={false} defaultValue="walnut-ferry" />
    </div>
  );
}

function Proof({ state }: { state: string }) {
  if (state === "signin") return <SignIn />;
  if (state === "empty") return <Choose start="" />;
  if (state === "strong") return <Choose start="lantern-otter-violin-plum-tide" shown />;
  return <Choose start="Password1987!" shown />;
}

const typed = "sunshine";

/** Tile: eight letters are typed, and turn out to be one word. */
function Tile({ run }: { run: number }) {
  const [n, setN] = useState(7);
  const last = useRef(0);
  useEffect(() => {
    if (run === last.current) return;
    last.current = run;
    setN(2);
    const t = window.setInterval(() => setN((v) => (v >= typed.length ? (clearInterval(t), v) : v + 1)), 130);
    return () => clearInterval(t);
  }, [run]);
  return (
    <div className="w-[256px]">
      <PasswordField aria-label="Password" defaultShown value={typed.slice(0, n)} suggest={false} />
    </div>
  );
}

export const demo: Demo = { part, Proof, Tile };
