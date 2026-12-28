import { useSyncExternalStore } from "react";
import { SITE_URL } from "@/site/config";

const still = () => () => {};

/**
 * The origin the visitor is actually on, so a copied URL works where they
 * found it. The server render uses the site's own address, and hydration swaps
 * in the real one (a preview, this machine) without a mismatch.
 */
export function useSiteOrigin() {
  return useSyncExternalStore(still, () => window.location.origin, () => SITE_URL);
}

/** True for an origin only this machine can open: a copied URL there means nothing to a remote agent. */
export function isLocalOrigin(origin: string) {
  if (!origin) return false;
  const host = new URL(origin).hostname;
  return host === "localhost" || host === "[::1]" || host.endsWith(".local") || /^127\.|^10\.|^192\.168\.|^172\.(1[6-9]|2\d|3[01])\./.test(host);
}
