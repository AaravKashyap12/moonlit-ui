export const LIBRARY_NAME = "Moonlit UI";

/** The line under the name: what the registry says the library is, and the title of a page that has none of its own. */
export const TAGLINE = "Small things, made beautifully";

/** Where the site is served. In the browser the page's own origin wins (see useSiteOrigin in site/origin.ts). */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "https://moonlit-ui.me").replace(/\/$/, "");

/** The shadcn registry the parts are installed from: this site's own /r. */
export const REGISTRY_URL = `${SITE_URL}/r`;
/** What shadcn's directory calls it, so that a part can be asked for by name. */
export const REGISTRY_NAME = "@moonlit-ui";

export const SOURCE_URL = "https://github.com/AaravKashyap12/moonlit-ui";
export const ISSUES_URL = `${SOURCE_URL}/issues`;
export const SPONSOR_URL = "https://github.com/sponsors/AaravKashyap12";

/** Who makes it. */
export const AUTHOR = { name: "Aarav Kashyap Singh", href: "https://aaravkashyapsingh.com", email: "aaravkashyap1203@gmail.com", x: "byaarav" };

/** A new issue with its first words written. The person who opens it finishes it, and nothing is sent until they do. */
export const tellUs = (title: string, body: string) => `${ISSUES_URL}/new?${new URLSearchParams({ title, body })}`;
