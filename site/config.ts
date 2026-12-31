export const LIBRARY_NAME = "Moonlit UI";

/** The line under the name: the home page's tab title and the 404's sign-off. */
export const TAGLINE = "Small things, made beautifully";

/** Where the site is served. In the browser the page's own origin wins (see useSiteOrigin in site/origin.ts). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://moonlit-ui.me").replace(/\/$/, "");

/** False asks search engines to stay away. */
export const LAUNCHED: boolean = true;

/**
 * The shadcn registry the install commands point at: this site's own /r. Set
 * REGISTRY_LIVE to false if it ever has to come down. Every command then steps
 * aside for the source and a line saying why (site/prompt.ts, site/install.tsx).
 */
export const REGISTRY_URL = `${SITE_URL}/r`;
export const REGISTRY_LIVE: boolean = true;

/**
 * The project's own links. Empty until each has a real destination; a link is
 * only drawn when its URL is set, so the site never offers an exit to nowhere.
 * Issues default to the source repository's issue tracker.
 */
export const SOURCE_URL: string = "https://github.com/AaravKashyap12/moonlit-ui";
export const SPONSOR_URL: string = "https://github.com/sponsors/AaravKashyap12";

/** Who makes it. */
export const AUTHOR = { name: "Aarav Kashyap Singh", href: "https://aaravkashyapsingh.com", email: "aaravkashyap1203@gmail.com", x: "byaarav" };
export const ISSUES_URL = SOURCE_URL ? `${SOURCE_URL.replace(/\/$/, "")}/issues` : "";

/** A new issue with its first words written. The person who opens it finishes it, and nothing is sent until they do. */
export const tellUs = (title: string, body = "") => `${ISSUES_URL}/new?${new URLSearchParams({ title, ...(body && { body }) })}`;
