"use client";

import { useCallback, useSyncExternalStore } from "react";
import { reink, type ReinkOptions } from "./reink";

export type Theme = "light" | "dark" | "system";
type Resolved = "light" | "dark";

const STORAGE_KEY = "theme";
const listeners = new Set<() => void>();

function readTheme(): Theme {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    if (value === "light" || value === "dark" || value === "system") return value;
  } catch {}
  return fallback();
}

/** What it is before anybody has chosen: the system's, or what `<html data-default-theme="light">` says. */
function fallback(): Theme {
  const said = document.documentElement.dataset.defaultTheme;
  return said === "light" || said === "dark" ? said : "system";
}

function systemTheme(): Resolved {
  return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
}

function paint(resolved: Resolved) {
  const root = document.documentElement;
  root.classList.toggle("dark", resolved === "dark");
  root.classList.toggle("light", resolved === "light");
}

/*
 * While the light is moving, further choices are not stacked up: only the latest is kept, and it
 * is applied once the page has settled (and only if it differs from what is now painted). So a
 * burst of presses ends in at most one more change, on the last theme chosen.
 */
let rolling = false;
let latest: { theme: Theme; options?: ReinkOptions } | null = null;

function apply(theme: Theme, animate: boolean, options?: ReinkOptions) {
  if (rolling) {
    latest = { theme, options };
    return;
  }
  const resolved = theme === "system" ? systemTheme() : theme;
  const current: Resolved = document.documentElement.classList.contains("dark") ? "dark" : "light";
  if (!animate || resolved === current) {
    paint(resolved);
    return;
  }
  rolling = true;
  reink(() => paint(resolved), options).finally(() => {
    rolling = false;
    const next = latest;
    latest = null;
    if (next) apply(next.theme, true, next.options);
  });
}

let reinkDefaults: ReinkOptions = {};
/** Site-wide re-ink options, such as how long the light takes. */
export function setReinkDefaults(options: ReinkOptions) {
  reinkDefaults = options;
}

function subscribe(callback: () => void) {
  listeners.add(callback);
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const onSystem = () => {
    if (readTheme() === "system") apply("system", true, reinkDefaults);
    callback();
  };
  media.addEventListener("change", onSystem);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    media.removeEventListener("change", onSystem);
    window.removeEventListener("storage", callback);
  };
}

/**
 * Reads and sets the colour theme. Put `themeScript` in <head>
 * so the right theme is applied before first paint.
 */
export function useTheme() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => "system" as Theme);
  const resolvedTheme = useSyncExternalStore(
    subscribe,
    () => (theme === "system" ? systemTheme() : theme),
    () => "light" as Resolved,
  );

  const setTheme = useCallback((next: Theme, options?: ReinkOptions) => {
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {}
    apply(next, true, { ...reinkDefaults, ...options });
    listeners.forEach((listener) => listener());
  }, []);

  return { theme, resolvedTheme, setTheme };
}

/** Inline script for <head>. Runs before paint, so the page never flashes the wrong theme. */
export const themeScript = `(function(){try{var t=localStorage.getItem("${STORAGE_KEY}")||document.documentElement.dataset.defaultTheme;var d=t==="dark"||((!t||t==="system")&&matchMedia("(prefers-color-scheme: dark)").matches);var c=document.documentElement.classList;c.add(d?"dark":"light");c.remove(d?"light":"dark")}catch(e){}})()`;
