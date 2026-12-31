"use client";

import { useCallback, useRef, type RefObject } from "react";

/*
 * Whoever goes by keyboard is never left nowhere.
 *
 * When the control that has the focus goes away or is switched off, the browser forgets the place, and the next Tab
 * starts from the top of the page. This watches for that inside one part and goes on to what took its place. If the
 * whole part goes, it goes back to where they came in from.
 *
 * Only for keys and screen readers. A mouse or a finger has its own place, and a field that took the focus would
 * bring up a phone's keyboard.
 */

const CAN = 'a[href], button, input, select, textarea, [tabindex]:not([tabindex="-1"])';
const able = (e: HTMLElement | null): e is HTMLElement => !!e && e.isConnected && !e.matches(":disabled") && !e.closest("[inert]") && e.getClientRects().length > 0;

/**
 * The ref for the outermost element of a part. `to` names the control to go to; without it, the one that took the
 * place. A part that needs its element for something else gives its own ref as well.
 */
export function useKeepFocus<T extends HTMLElement>(to?: (root: T) => HTMLElement | null | undefined, own?: RefObject<T | null>) {
  const choose = useRef(to);
  choose.current = to;
  return useCallback((root: T | null) => {
    if (own) own.current = root;
    if (!root) return;
    /** By keys, or by a screen reader, whose press is a click that no pointer made. */
    let keys = false;
    /** What has the focus in here, which one of them it is, and where they were before. */
    let at: HTMLElement | null = null;
    let stop = false;
    let place = 0;
    let from: HTMLElement | null = null;
    const all = () => [...root.querySelectorAll<HTMLElement>(CAN)].filter((e) => able(e) && e.tabIndex >= 0 && !e.closest('[aria-hidden="true"]'));
    const key = () => void (keys = true);
    const pointer = () => void (keys = false);
    const click = (e: MouseEvent) => e.detail === 0 && (keys = true);
    const came = (e: FocusEvent) => {
      at = e.target as HTMLElement;
      stop = at.tabIndex >= 0;
      place = Math.max(0, [...root.querySelectorAll<HTMLElement>(CAN)].filter((c) => able(c) && (c === at || (c.tabIndex >= 0 && !c.closest('[aria-hidden="true"]')))).indexOf(at));
      const before = e.relatedTarget as HTMLElement | null;
      if (before && !root.contains(before)) from = before;
    };
    const went = (e: FocusEvent) => {
      if (e.relatedTarget && !root.contains(e.relatedTarget as Node)) at = null;
    };
    /** Gone, or on its way out: what fades is still to be seen when it can no longer be used. */
    const gone = (e: HTMLElement) => !able(e) || (stop && e.tabIndex < 0) || !!e.closest('[aria-hidden="true"]');
    let frame = 0;
    const look = (tries = 24) => {
      cancelAnimationFrame(frame);
      if (!keys || !at || !gone(at)) return;
      const now = document.activeElement;
      if (now && now !== document.body && now !== at) return;
      const left = all();
      const next = choose.current?.(root) ?? left[Math.min(place, left.length - 1)];
      if (able(next ?? null)) {
        next!.focus({ preventScroll: true });
        // what is only just being shown can't take it in its first frame
        if (document.activeElement !== next && tries) frame = requestAnimationFrame(() => look(tries - 1));
        return;
      }
      // nothing in it can be used any more: the part itself holds the place
      if (!root.hasAttribute("tabindex")) root.tabIndex = -1;
      root.focus({ preventScroll: true });
    };
    const watch = new MutationObserver(() => look());
    watch.observe(root, { subtree: true, childList: true, attributes: true, attributeFilter: ["disabled", "inert", "hidden", "tabindex", "aria-hidden"] });
    document.addEventListener("keydown", key, true);
    document.addEventListener("pointerdown", pointer, true);
    root.addEventListener("click", click, true);
    root.addEventListener("focusin", came);
    root.addEventListener("focusout", went);
    return () => {
      if (own) own.current = null;
      cancelAnimationFrame(frame);
      watch.disconnect();
      document.removeEventListener("keydown", key, true);
      document.removeEventListener("pointerdown", pointer, true);
      root.removeEventListener("click", click, true);
      root.removeEventListener("focusin", came);
      root.removeEventListener("focusout", went);
      if (!keys || !root.contains(document.activeElement)) return;
      // it is still on the page here; what stands before it and after it is looked up while its place is known
      const page = [...document.querySelectorAll<HTMLElement>(CAN)];
      const here = page.findIndex((e) => root.contains(e));
      const others = [from, ...page.slice(0, here).reverse(), ...page.slice(here).filter((e) => !root.contains(e))];
      queueMicrotask(() => {
        if (!root.isConnected && (document.activeElement === document.body || !document.activeElement)) others.find(able)?.focus({ preventScroll: true });
      });
    };
  }, [own]);
}
