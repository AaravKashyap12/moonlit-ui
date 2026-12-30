"use client";

import { ArrowLeft, Building2, Eye, EyeOff, KeyRound } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { Badge } from "./badge";
import { Button } from "./button";
import { Field, FieldDescription, FieldError, FieldLabel } from "./field";
import { Input, InputAddon, InputGroup } from "./input";
import { moonTonight } from "./engrave";
import { Night } from "./night";
import { OtpInput } from "./otp-input";
import "./moonlit.css";
import "./block.css";

/*
 * Sign in, from night to morning.
 *
 * The picture beside the form is the moon as it is tonight, and it is also how far you have got. An address brings
 * first light, every digit of the code brings the sun a little nearer, and it is up when you are in. Get the code
 * wrong and the night comes back. The form itself is as short as it can be: one field at a time, the way you came in
 * last time marked, a slip in the address caught before it is sent.
 */

export type SignInWay = { id: string; label: string; icon?: React.ReactNode };
export type SignInProps = Omit<React.ComponentProps<"section">, "children"> & {
  /** The name of what is being signed in to. */
  name?: string;
  /** Your mark, 24 px or so. */
  mark?: React.ReactNode;
  /** Ways in besides an address, such as a passkey. */
  ways?: SignInWay[];
  /** The way this person came in last time: a way's id, or “email”. */
  lastWay?: string;
  defaultEmail?: string;
  /** Told the address. Say what to ask for next: a code (the default) or a password. */
  onEmail?: (email: string) => "code" | "password" | void | Promise<"code" | "password" | void>;
  /** Each of these can be a promise. Reject with an Error and its message is shown. */
  onCode?: (email: string, code: string) => unknown;
  onPassword?: (email: string, password: string) => unknown;
  onWay?: (id: string) => unknown;
  /** Once the sun is up. Open the app here. */
  onDone?: () => void;
  signUpHref?: string;
  forgotHref?: string;
};

type Step = "email" | "code" | "password" | "in";
const WAYS: SignInWay[] = [
  { id: "passkey", label: "Use a passkey", icon: <KeyRound /> },
  { id: "sso", label: "Use your company’s sign in", icon: <Building2 /> },
];
const VALID = /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/;
const HOMES = ["gmail.com", "outlook.com", "hotmail.com", "icloud.com", "yahoo.com", "proton.me"];
const said = (e: unknown, or: string) => (e instanceof Error && e.message ? e.message : or);

/** One slip away from an address nearly everyone uses: “gmial.com”, “outlok.com”. */
function meant(email: string) {
  const [who, home] = email.toLowerCase().split("@");
  if (!home || HOMES.includes(home)) return null;
  const slip = (a: string, b: string) => {
    if (Math.abs(a.length - b.length) > 1) return false;
    let i = 0;
    while (i < a.length && a[i] === b[i]) i++;
    const [x, y] = [a.slice(i), b.slice(i)];
    return x.slice(1) === y.slice(1) || x.slice(1) === y || x === y.slice(1) || (x[0] === y[1] && x[1] === y[0] && x.slice(2) === y.slice(2));
  };
  const home2 = HOMES.find((h) => slip(home, h));
  return home2 ? `${who}@${home2}` : null;
}

const PHASES = ["New moon", "Waxing crescent", "First quarter", "Waxing gibbous", "Full moon", "Waning gibbous", "Last quarter", "Waning crescent"];

/** A sign in screen: an address, then a code or a password, or another way in, beside tonight’s moon. */
export function SignIn({ name = "Fieldnotes", mark, ways = WAYS, lastWay, defaultEmail = "", onEmail, onCode, onPassword, onWay, onDone, signUpHref = "#", forgotHref = "#", className, ...props }: SignInProps) {
  const id = useId();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState(defaultEmail);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [seen, setSeen] = useState(false);
  const [caps, setCaps] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [wrong, setWrong] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const [tonight, setTonight] = useState("");
  const moved = useRef(false);
  const done = useRef(onDone);
  done.current = onDone;

  useEffect(() => setTonight(PHASES[Math.round(moonTonight() * 8) % 8]), []);
  useEffect(() => {
    if (!wait) return;
    const t = setTimeout(() => setWait(wait - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);
  useEffect(() => {
    if (step !== "in") return;
    const t = setTimeout(() => done.current?.(), 2000);
    return () => clearTimeout(t);
  }, [step]);

  const go = (next: Step) => {
    moved.current = true;
    setWrong(null);
    setBusy(null);
    setCode("");
    setPassword("");
    setSeen(false);
    setCaps(false);
    setStep(next);
  };
  const sendEmail = async (to = email.trim()) => {
    if (busy) return;
    setWrong(null);
    if (!VALID.test(to)) return setWrong("Write it in full, like name@company.com.");
    setBusy("email");
    try {
      const next = (await onEmail?.(to)) ?? "code";
      go(next);
      if (next === "code") setWait(30);
    } catch (e) {
      setWrong(said(e, "That didn’t go through. Try again."));
      setBusy(null);
    }
  };
  /** Runs one of the last steps: true if it let you in. */
  const enter = async (what: string, run: () => unknown, or: string) => {
    if (busy) return false;
    setBusy(what);
    setWrong(null);
    try {
      await run();
      go("in");
      return true;
    } catch (e) {
      setWrong(said(e, or));
      setBusy(null);
      return false;
    }
  };

  const instead = step === "email" ? meant(email.trim()) : null;
  const near = 0.36;
  const time = step === "in" ? 1 : step === "code" ? near + (code.length / 6) * 0.36 : step === "password" ? near + (Math.min(8, password.length) / 8) * 0.36 : VALID.test(email.trim()) ? 0.16 : 0;

  return (
    <section data-slot="moon-sign-in" aria-label={`Sign in to ${name}`} className={cn("moon-tray @container min-w-0 [overflow-wrap:anywhere] text-[13px]/[19px] tracking-[-0.006em] text-foreground", className)} {...props}>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-[5px] @[800px]:min-h-[640px] @[800px]:grid-cols-[minmax(360px,0.82fr)_minmax(0,1fr)]">
        <div className="relative h-[190px] overflow-clip rounded-[13px] @[800px]:order-2 @[800px]:h-auto">
          <Night time={time} sorry={!!wrong && step !== "email"} duration={step === "in" ? 1900 : 900} className="absolute inset-0" />
          <span className={cn("absolute start-3 bottom-3 rounded-full bg-[#070d1f] px-2.5 py-1 text-[11.5px]/[16px] font-[520] text-[#ecf1ff] transition-opacity duration-(--moon-tempo-swap)", !tonight && "opacity-0")}>{step === "in" ? "Morning" : `Tonight: ${tonight.toLowerCase()}`}</span>
        </div>

        <div className="moon-panel flex flex-col px-5 pt-5 pb-5 @[480px]:px-8 @[800px]:px-10 @[800px]:pt-7">
          <p className="mx-auto flex h-7 w-full max-w-[360px] items-center gap-2 text-[14px] font-[600]">
            {mark ?? (
              <span aria-hidden className="grid size-6 place-items-center rounded-[7px] bg-foreground text-[12px] font-[650] text-background">
                {name[0]}
              </span>
            )}
            {name}
          </p>

          <div key={step} className={cn("mx-auto mb-auto w-full max-w-[360px] py-8 @[800px]:pt-[84px]", moved.current && "moon-arrive")}>
            {step === "email" && (
              <>
                <h2 className="text-[24px]/[30px] font-[580] tracking-[-0.028em]">Sign in</h2>
                <p className="mt-1 text-[14px]/[21px] text-muted-foreground">We’ll send you a code. No password needed.</p>
                <form
                  noValidate
                  className="mt-6"
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendEmail();
                  }}
                >
                  <Field invalid={!!wrong}>
                    <FieldLabel className="w-full">
                      Email
                      {lastWay === "email" && <Last />}
                    </FieldLabel>
                    <Input type="email" name="email" autoComplete="username webauthn" inputMode="email" autoCapitalize="none" spellCheck={false} placeholder="name@company.com" autoFocus={moved.current} value={email} onChange={(e) => (setEmail(e.target.value), setWrong(null))} className="h-10" />
                    <FieldError match={!!wrong}>{wrong}</FieldError>
                    {instead && !wrong && (
                      <FieldDescription render={<p />}>
                        Did you mean{" "}
                        <button type="button" className="font-[560] text-(--moon-brand-text) underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring" onClick={() => setEmail(instead)}>
                          {instead}
                        </button>
                        ?
                      </FieldDescription>
                    )}
                  </Field>
                  <Button type="submit" className="mt-4 h-10 w-full" loading={busy === "email"} disabled={!!busy && busy !== "email"}>
                    Send me a code
                  </Button>
                </form>
                {ways.length > 0 && (
                  <>
                    <p className="my-5 flex items-center gap-3 text-[12px] text-(--moon-subtle-foreground) before:h-px before:flex-1 before:bg-border after:h-px after:flex-1 after:bg-border">or</p>
                    <div className="grid gap-2">
                      {ways.map((w) => (
                        <Button key={w.id} variant="secondary" register={false} className="h-10 w-full [&_svg]:text-muted-foreground" loading={busy === w.id} disabled={!!busy && busy !== w.id} onClick={() => void enter(w.id, () => onWay?.(w.id), "That didn’t work. Try another way.")}>
                          {w.icon}
                          {w.label}
                          {lastWay === w.id && <Last className="absolute end-2.5" />}
                        </Button>
                      ))}
                    </div>
                  </>
                )}
              </>
            )}

            {step === "code" && (
              <>
                <h2 id={`${id}-code`} className="text-[24px]/[30px] font-[580] tracking-[-0.028em]">
                  Enter your code
                </h2>
                <p className="mt-1 text-[14px]/[21px] text-muted-foreground">
                  We sent six digits to <span className="font-[540] [overflow-wrap:anywhere] text-foreground">{email.trim()}</span>.
                </p>
                <OtpInput
                  autoFocus
                  groupSize={3}
                  className="mt-6"
                  aria-labelledby={`${id}-code`}
                  aria-describedby={`${id}-say`}
                  value={code}
                  onValueChange={(v) => {
                    setCode(v);
                    if (v) setWrong(null);
                  }}
                  onComplete={(c) => enter("code", () => onCode?.(email.trim(), c), "That code didn’t match. Try it again.")}
                />
                <p id={`${id}-say`} role="status" className={cn("mt-3 min-h-[18px] text-[13px]/[18px]", wrong ? "font-[520] text-destructive" : "text-muted-foreground")}>
                  {busy ? "Checking" : (wrong ?? "It lasts ten minutes.")}
                </p>
                <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t pt-4">
                  <Button variant="ghost" size="sm" aria-label="Another address" className="-ms-3 text-muted-foreground" onClick={() => go("email")}>
                    <ArrowLeft className="size-3.5! rtl:-scale-x-100" />
                    Back
                  </Button>
                  <Button variant="ghost" size="sm" className="-me-3 tabular-nums" disabled={!!wait || !!busy} onClick={() => (setCode(""), setWrong(null), setWait(30), void onEmail?.(email.trim()))}>
                    {wait ? `Send again in ${wait} s` : "Send it again"}
                  </Button>
                </div>
              </>
            )}

            {step === "password" && (
              <>
                <h2 className="text-[24px]/[30px] font-[580] tracking-[-0.028em]">Enter your password</h2>
                <p className="mt-1 truncate text-[14px]/[21px] text-muted-foreground">{email.trim()}</p>
                <form
                  className="mt-6"
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!password) return setWrong("Your password goes here.");
                    void enter("password", () => onPassword?.(email.trim(), password), "That password didn’t match. Try it again.");
                  }}
                >
                  {/* so a password manager knows whose it is */}
                  <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
                  <Field invalid={!!wrong}>
                    <FieldLabel>Password</FieldLabel>
                    <InputGroup className="h-10">
                      <Input autoFocus type={seen ? "text" : "password"} name="password" autoComplete="current-password" value={password} onChange={(e) => (setPassword(e.target.value), setWrong(null))} onKeyUp={(e) => setCaps(e.getModifierState("CapsLock"))} />
                      <InputAddon className="pe-1">
                        <Button type="button" variant="ghost" size="icon-sm" aria-label={seen ? "Hide the password" : "Show the password"} aria-pressed={seen} className="text-muted-foreground" onClick={() => setSeen(!seen)}>
                          {seen ? <EyeOff /> : <Eye />}
                        </Button>
                      </InputAddon>
                    </InputGroup>
                    <FieldDescription>{caps ? "Caps Lock is on." : "\u00a0"}</FieldDescription>
                    <FieldError match={!!wrong}>{wrong}</FieldError>
                  </Field>
                  <Button type="submit" className="mt-2 h-10 w-full" loading={busy === "password"}>
                    Sign in
                  </Button>
                </form>
                <div className="mt-5 flex items-center justify-between gap-2 border-t pt-4">
                  <Button variant="ghost" size="sm" aria-label="Another address" className="-ms-3 text-muted-foreground" onClick={() => go("email")}>
                    <ArrowLeft className="size-3.5! rtl:-scale-x-100" />
                    Back
                  </Button>
                  <a href={forgotHref} className="rounded-sm font-[520] underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                    Forgotten it?
                  </a>
                </div>
              </>
            )}

            {step === "in" && (
              <div role="status">
                <h2 className="text-[24px]/[30px] font-[580] tracking-[-0.028em]">You’re in</h2>
                <p className="mt-1 text-[14px]/[21px] text-muted-foreground">Good morning. Opening {name}.</p>
              </div>
            )}
          </div>

          <p className={cn("mx-auto w-full max-w-[360px] text-[12.5px] text-muted-foreground transition-opacity duration-(--moon-tempo-swap)", step === "in" && "pointer-events-none opacity-0")}>
            New here?{" "}
            <a href={signUpHref} tabIndex={step === "in" ? -1 : undefined} className="rounded-sm font-[540] text-foreground underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
              Create an account
            </a>
          </p>
        </div>
      </div>
    </section>
  );
}

const Last = ({ className = "ms-auto" }: { className?: string }) => (
  <Badge size="sm" className={cn("bg-(--moon-brand-soft) text-(--moon-brand-text)", className)}>
    Last time
  </Badge>
);
