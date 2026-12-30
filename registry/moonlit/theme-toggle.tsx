"use client";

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
 * Theme toggle that re-inks the page.
 *
 * The button is a small ink roller. Its drum carries the next theme's inks;
 * on hover the drum turns. Choosing a theme sends a roller across the page
 * (see `reink`): the drum lays the new ink and the page follows behind it.
 */

/** A half-inked disc. On hover the ink turns a quarter, hinting at the roll to come. */
function RollerIcon() {
  return (
    <svg viewBox="0 0 20 20" className="size-[18px]" aria-hidden>
      <circle cx="10" cy="10" r="7.25" fill="none" stroke="currentColor" strokeWidth="1.5" />
      <g className="origin-center transition-transform duration-(--moon-tempo-drift) ease-(--moon-ease-quiet) group-hover/roller:rotate-90 motion-reduce:transition-none">
        <path d="M10 2.75a7.25 7.25 0 0 1 0 14.5Z" className="fill-current" />
      </g>
    </svg>
  );
}

const options: { value: Theme; label: string; icon: typeof Sun }[] = [
  { value: "light", label: "Paper", icon: Sun },
  { value: "system", label: "System", icon: Monitor },
  { value: "dark", label: "Ink", icon: Moon },
];

type ThemeToggleProps = {
  /** `roller` and `sky` go between light and dark; `segmented` and `dropdown` add System. */
  variant?: "roller" | "sky" | "segmented" | "dropdown";
  className?: string;
};

export function ThemeToggle({ variant = "roller", className }: ThemeToggleProps) {
  const { theme, resolvedTheme, setTheme } = useTheme();

  if (variant === "segmented") {
    return (
      <BaseRadioGroup
        data-slot="moon-theme-toggle"
        aria-label="Theme"
        value={theme}
        onValueChange={(value) => setTheme(value as Theme)}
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
          aria-label="Theme"
          className={cn(
            "group/roller moon-target inline-flex size-9 items-center justify-center rounded-[10px] text-foreground outline-none focus-visible:outline-solid transition-colors duration-(--moon-tempo-leave) ease-(--moon-ease-quiet) hover:bg-accent hover:duration-(--moon-tempo-hover) data-popup-open:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [--roller-ink:var(--foreground)]",
            className,
          )}
        >
          <RollerIcon />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="min-w-36">
          <DropdownMenuGroup>
            <DropdownMenuLabel>Theme</DropdownMenuLabel>
            <DropdownMenuRadioGroup value={theme} onValueChange={(value) => setTheme(value as Theme)}>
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
        type="button"
        role="switch"
        aria-checked={resolvedTheme === "dark"}
        aria-label="Dark theme"
        data-slot="moon-theme-toggle"
        onClick={() => setTheme(next)}
        className={cn("moon-sky moon-target outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring", className)}
      >
        <Sun aria-hidden />
        <Moon aria-hidden />
        {/* the sun, and by night the moon */}
        <span aria-hidden className="moon-sky-disc"><i /><i /><i /></span>
      </button>
    );
  return (
    <button
      type="button"
      data-slot="moon-theme-toggle"
      aria-label={next === "dark" ? "Switch to the dark theme" : "Switch to the light theme"}
      title={next === "dark" ? "Ink" : "Paper"}
      onClick={() => setTheme(next)}
      className={cn(
        "group/roller moon-target inline-flex size-9 items-center justify-center rounded-[10px] text-foreground outline-none focus-visible:outline-solid",
        "[transition:scale_var(--moon-tempo-release)_var(--moon-ease-quiet),background-color_var(--moon-tempo-leave)_var(--moon-ease-quiet)] hover:bg-accent hover:[transition-duration:var(--moon-tempo-release),var(--moon-tempo-hover)] active:scale-[0.97] active:[transition:scale_160ms_var(--moon-ease-out),background-color_var(--moon-tempo-hover)_var(--moon-ease-quiet)] motion-reduce:active:scale-100",
        "focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
        // the drum shows the ink it is about to lay down
        "[--roller-ink:#1c1917] [.dark_&]:[--roller-ink:#ecebe8]",
        className,
      )}
    >
      <RollerIcon />
    </button>
  );
}
