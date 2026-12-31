"use client";

import { useId, useRef } from "react";
import { Monitor, Moon, Sun } from "lucide-react";
import { RadioGroup as BaseRadioGroup } from "@base-ui/react/radio-group";
import { Radio } from "@base-ui/react/radio";
import { useTheme, type Theme } from "./use-theme";
import { cn } from "@/lib/utils";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import "./moonlit.css";
import "./theme-toggle.css";

/**
 * Theme toggle. The light on the page belongs to it: going dark, the day draws
 * back into the button that was pressed, and going light it spreads out from
 * there (see `reink`). The button is live the whole time, so its own change is
 * seen: a sun that draws in its rays and wanes to a moon, or, as a sky, a sun
 * that sets on one side while the moon rises on the other.
 */

/** The sun, and by night the moon. It reads the page's own class, so it is right in the first paint. */
function SunMoon() {
  const id = useId();
  return (
    <svg viewBox="0 0 20 20" className="moon-dayside" aria-hidden>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="20" height="20">
        <rect width="20" height="20" fill="#fff" />
        <circle className="moon-dayside-bite" cx="10" cy="10" r="5.9" fill="#000" />
      </mask>
      <circle className="moon-dayside-disc" cx="10" cy="10" r="3.9" fill="currentColor" mask={`url(#${id})`} />
      <g className="moon-dayside-rays" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round">
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <path key={a} d="M10 3.4V2" transform={`rotate(${a} 10 10)`} />
        ))}
      </g>
    </svg>
  );
}

const options: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Light", icon: Sun },
  { value: "system", label: "System", icon: Monitor },
  { value: "dark", label: "Dark", icon: Moon },
];

type ThemeToggleProps = {
  /** `button` and `sky` go between light and dark; `segmented` and `dropdown` add System. */
  variant?: "button" | "sky" | "segmented" | "dropdown";
  className?: string;
};

export function ThemeToggle({ variant = "button", className }: ThemeToggleProps) {
  const { theme, resolvedTheme, setTheme } = useTheme();
  /** The light goes to, or comes from, whatever was pressed. */
  const self = useRef<HTMLElement>(null);
  const choose = (next: Theme) => setTheme(next, { from: self.current });

  if (variant === "segmented") {
    return (
      <BaseRadioGroup
        ref={self as React.Ref<HTMLDivElement>}
        data-slot="moon-theme-toggle"
        aria-label="Theme"
        value={theme}
        onValueChange={(value) => choose(value as Theme)}
        className={cn("inline-flex items-center gap-0.5 rounded-lg bg-muted p-0.5 shadow-[inset_0_0_0_1px_var(--border)]", className)}
      >
        {options.map(({ value, label, icon: Icon }) => (
          <Radio.Root
            key={value}
            value={value}
            className={cn(
              "moon-target flex h-7 items-center gap-1.5 rounded-md px-2.5 text-[13px]/[18px] font-medium text-muted-foreground outline-none focus-visible:outline-solid",
              "transition-[color,background-color,box-shadow] duration-(--moon-tempo-mark) ease-(--moon-ease-quiet) hover:text-foreground",
              "focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-ring",
              "data-checked:bg-card data-checked:text-foreground data-checked:shadow-[0_0_0_1px_var(--border),0_1px_2px_rgb(0_0_0/0.06)]",
            )}
          >
            <Icon className="size-3.5" aria-hidden />
            {label}
          </Radio.Root>
        ))}
      </BaseRadioGroup>
    );
  }

  if (variant === "dropdown") {
    return (
      <DropdownMenu>
        <DropdownMenuTrigger
          ref={self as React.Ref<HTMLButtonElement>}
          aria-label="Theme"
          className={cn(
            "moon-target inline-flex size-9 items-center justify-center rounded-[10px] text-foreground outline-none focus-visible:outline-solid transition-colors duration-(--moon-tempo-leave) ease-(--moon-ease-quiet) hover:bg-accent hover:duration-(--moon-tempo-hover) data-popup-open:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
            className,
          )}
        >
          <SunMoon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-36">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Theme</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={theme} onValueChange={(value) => choose(value as Theme)}>
              {options.map(({ value, label, icon: Icon }) => (
                <DropdownMenuRadioItem key={value} value={value}>
                  <Icon aria-hidden />
                  {label}
                </DropdownMenuRadioItem>
              ))}
            </DropdownMenuRadioGroup>
          </DropdownMenuGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    );
  }

  const next = resolvedTheme === "dark" ? "light" : "dark";
  if (variant === "sky")
    return (
      <button
        ref={self as React.Ref<HTMLButtonElement>}
        type="button"
        role="switch"
        aria-checked={resolvedTheme === "dark"}
        aria-label="Dark theme"
        data-slot="moon-theme-toggle"
        onClick={() => choose(next)}
        className={cn("moon-sky moon-target outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring", className)}
      >
        <span aria-hidden className="moon-sky-view">
          <span className="moon-sky-cloud" />
          <span className="moon-sky-stars" />
          <span className="moon-sky-sun" />
          <span className="moon-sky-moon"><i /><i /><i /></span>
        </span>
      </button>
    );
  return (
    <button
      ref={self as React.Ref<HTMLButtonElement>}
      type="button"
      data-slot="moon-theme-toggle"
      aria-label={next === "dark" ? "Switch to the dark theme" : "Switch to the light theme"}
      onClick={() => choose(next)}
      className={cn(
        "moon-target inline-flex size-9 items-center justify-center rounded-[10px] text-foreground outline-none focus-visible:outline-solid",
        "[transition:scale_var(--moon-tempo-release)_var(--moon-ease-quiet),background-color_var(--moon-tempo-leave)_var(--moon-ease-quiet)] hover:bg-accent hover:[transition-duration:var(--moon-tempo-release),var(--moon-tempo-hover)] active:scale-[0.97] active:[transition:scale_160ms_var(--moon-ease-out),background-color_var(--moon-tempo-hover)_var(--moon-ease-quiet)] motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        className,
      )}
    >
      <SunMoon />
    </button>
  );
}
