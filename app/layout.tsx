import type { Metadata } from "next";
import { Big_Shoulders, Geist_Mono, Inter, Newsreader, Host_Grotesk } from "next/font/google";
import { themeScript } from "@/registry/moonlit/use-theme";
import { Toaster } from "@/registry/moonlit/toast";
import { LAUNCHED, LIBRARY_NAME, SITE_URL, TAGLINE } from "@/site/config";
import { CommandMenu } from "@/site/command-menu";
import { SkipLink } from "@/site/skip-link";
import "./globals.css";

// Only Inter is fetched ahead: the others come when something on the page is set in them.
// Inter with optical sizes: text cut at small sizes, display cut at headline sizes.
// Host Grotesk by Element Type, SIL OFL 1.1: the headlines of the home page.
const host = Host_Grotesk({ subsets: ["latin"], variable: "--font-host", preload: false });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", axes: ["opsz"], style: ["normal", "italic"] });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono", preload: false });
// Big Shoulders, SIL OFL 1.1: the face on rubber stamps, fetched where there is one.
const bigShoulders = Big_Shoulders({ subsets: ["latin"], variable: "--font-big-shoulders", preload: false });
// Newsreader by Production Type, SIL OFL 1.1: every headline, and anything written rather than operated.
// Set from its display optical size where it is large.
const newsreader = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-newsreader", preload: false });
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: `${LIBRARY_NAME} · ${TAGLINE}`,
  description: "Free, open-source React components, and whole screens made from them. Use one, then copy it into your shadcn and Tailwind project.",
  openGraph: { siteName: LIBRARY_NAME, type: "website", locale: "en_GB" },
  twitter: { card: "summary_large_image" },
  robots: LAUNCHED ? { googleBot: { "max-image-preview": "large" } } : { index: false, follow: false },
};

/**
 * The browser chrome takes the paper the page is printed on: set before first
 * paint from the class the theme script just chose, and again whenever the
 * page is re-inked (including a manual choice over the system's). Values are
 * --background in each stock.
 */
const themeColorScript = `(function(){var h=document.documentElement,m=document.querySelector('meta[name="theme-color"]');if(!m)return;function s(){m.setAttribute("content",h.classList.contains("dark")?"#0a0b0e":"#fafafb")}s();new MutationObserver(s).observe(h,{attributes:true,attributeFilter:["class"]})})()`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      data-default-theme="light"
      suppressHydrationWarning
      className={`${inter.variable} ${host.variable} ${geistMono.variable} ${bigShoulders.variable} ${newsreader.variable}`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <meta name="theme-color" content="#fafafb" />
        <script dangerouslySetInnerHTML={{ __html: themeColorScript }} />
      </head>
      <body>
        <SkipLink />
        <Toaster>
          <CommandMenu />
          {children}
        </Toaster>
      </body>
    </html>
  );
}
