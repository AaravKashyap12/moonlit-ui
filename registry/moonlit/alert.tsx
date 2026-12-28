"use client";

import { CircleCheck, Info, OctagonAlert, TriangleAlert, X } from "lucide-react";
import { useRef, useState } from "react";
import type { ComponentProps, ReactNode } from "react";
import { Button } from "./button";
import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./alert.css";

/*
 * Alert, set against a rule in the margin.
 *
 * Adapted from Arc UI Alert (MIT, uiarc.dev; licence at the foot of this file): tones with their own icons,
 * status by default and alert only when urgent, and a dismiss that closes the
 * gap instead of leaving a hole. Restyled to Proof's paper and ink.
 *
 * A persistent message in the flow of the page, not a box. Its mark (an icon)
 * hangs in the margin beside a short printed rule, a small label names the
 * kind ("Warning"), and the next thing to do sits beside the message. Colour
 * is only ever a second cue: every kind has its own icon and its own word.
 *
 * Dismissing fades the message (220 ms) while its space closes on the soft
 * spring (560 ms), so the text below comes up to meet the line above rather than
 * jumping. Focus moves on to the next control at once, not after the animation.
 * Reduced motion: a 120 ms fade, then it is gone.
 */

const QUIET = "cubic-bezier(0.2, 0.8, 0.12, 1)"; // --moon-ease-quiet
/** The theme's soft spring (a linear() curve), or a plain settle where it isn't defined. */
const glide = () => getComputedStyle(document.documentElement).getPropertyValue("--moon-ease-glide").trim() || "cubic-bezier(0.32, 0.72, 0, 1)";

export type AlertVariant = "info" | "success" | "warning" | "error";

const kinds: Record<AlertVariant, { icon: typeof Info; label: string }> = {
  info: { icon: Info, label: "Note" },
  success: { icon: CircleCheck, label: "Success" },
  warning: { icon: TriangleAlert, label: "Warning" },
  error: { icon: OctagonAlert, label: "Error" },
};

const TABBABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/** After the alert goes, focus the next control on the page, or the one before it. */
function moveFocusPast(el: HTMLElement) {
  const all = Array.from(document.querySelectorAll<HTMLElement>(TABBABLE)).filter((n) => !el.contains(n) && n.offsetParent !== null);
  const next = all.find((n) => el.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING);
  const prev = all.reverse().find((n) => el.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_PRECEDING);
  (next ?? prev)?.focus({ preventScroll: true });
}

export type AlertProps = Omit<ComponentProps<"div">, "title" | "role"> & {
  /** info, success, warning or error. Each has its own icon and label. */
  variant?: AlertVariant;
  /** The message, in one line. */
  title: ReactNode;
  /** Optional detail under the title. */
  children?: ReactNode;
  /** The next thing to do, e.g. a small Button. Sits beside the message. */
  action?: ReactNode;
  /** Announce at once with role="alert". Only for problems that need attention now; the default is a polite role="status". */
  urgent?: boolean;
  /** Shows a dismiss button. The alert collapses, then this is called. */
  onDismiss?: () => void;
  /** The visible word for the kind. Defaults to Note, Success, Warning or Error. */
  label?: string;
  /** The dismiss button's accessible name. */
  dismissLabel?: string;
};

/**
 * An inline, persistent message with a labelled icon, a short rule and an
 * optional next action. Polite by default; `urgent` for role="alert".
 */
export function Alert({
  variant = "info",
  title,
  children,
  action,
  urgent = false,
  onDismiss,
  label,
  dismissLabel = "Dismiss",
  className,
  ...props
}: AlertProps) {
  const ref = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<"open" | "leaving" | "gone">("open");
  const { icon: Icon, label: kindLabel } = kinds[variant];

  function dismiss() {
    const el = ref.current;
    if (!el || state !== "open") return;
    setState("leaving");
    if (el.contains(document.activeElement)) moveFocusPast(el);
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const cs = getComputedStyle(el);
    const from = { height: `${el.offsetHeight}px`, marginTop: cs.marginTop, marginBottom: cs.marginBottom };
    el.style.overflow = "hidden";
    const anim = reduced
      ? el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 120, easing: "linear", fill: "forwards" })
      : el.animate([from, { height: "0px", marginTop: "0px", marginBottom: "0px" }], { duration: 560, easing: glide(), fill: "forwards" });
    if (!reduced) el.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: QUIET, fill: "forwards" });
    anim.onfinish = () => {
      setState("gone");
      onDismiss?.();
    };
  }

  if (state === "gone") return null;

  return (
    <div
      ref={ref}
      role={urgent ? "alert" : "status"}
      data-slot="moon-alert"
      data-variant={variant}
      className={cn("moon-alert", className)}
      inert={state === "leaving" || undefined}
      {...props}
    >
      <div className="moon-alert-grid">
        <span className="moon-alert-mark" aria-hidden>
          <Icon strokeWidth={1.75} />
        </span>
        <div className="moon-alert-body">
          {/* the coloured mark says it to the eye; the word is for anyone who can't see it, or who asks for one of their own */}
          <p className={label ? "moon-alert-label" : "sr-only"}>{label ?? kindLabel}</p>
          <p data-slot="moon-alert-title" className="moon-alert-title">
            {title}
          </p>
          {children && (
            <div data-slot="moon-alert-description" className="moon-alert-description">
              {children}
            </div>
          )}
        </div>
        {(action || onDismiss) && (
          <div data-slot="moon-alert-actions" className="moon-alert-actions">
            {action}
            {onDismiss && (
              <Button variant="ghost" size="icon-sm" aria-label={dismissLabel} className="moon-alert-dismiss" onClick={dismiss}>
                <X strokeWidth={1.75} />
              </Button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

/*
 * Parts of this file are adapted from Arc UI (https://uiarc.dev), under this licence:
 *
 * MIT License
 *
 * Copyright (c) 2026 Elia Kuratli
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
