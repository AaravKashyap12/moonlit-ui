import type { Metadata } from "next";
import { Big_Shoulders, Geist_Mono, Inter, Newsreader, Bricolage_Grotesque, Funnel_Display, Mona_Sans } from "next/font/google";
import { themeScript } from "@/registry/moonlit/use-theme";
import { Toaster } from "@/registry/moonlit/toast";
import { LAUNCHED, LIBRARY_NAME, SITE_URL, TAGLINE } from "@/site/config";
import { CommandMenu } from "@/site/command-menu";
import { SkipLink } from "@/site/skip-link";
import "./globals.css";

// Inter with optical sizes: text cut at small sizes, display cut at headline sizes.
// the first line of the home page, being chosen between
const lineA = Bricolage_Grotesque({ subsets: ["latin"], variable: "--font-line-a", axes: ["opsz", "wdth"] });
const lineB = Mona_Sans({ subsets: ["latin"], variable: "--font-line-b", axes: ["wdth"] });
const lineC = Funnel_Display({ subsets: ["latin"], variable: "--font-line-c" });
const inter = Inter({ subsets: ["latin"], variable: "--font-inter", axes: ["opsz"], style: ["normal", "italic"] });
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-geist-mono" });
// Big Shoulders, SIL OFL 1.1: the face on rubber stamps, fetched where there is one.
const bigShoulders = Big_Shoulders({ subsets: ["latin"], variable: "--font-big-shoulders", preload: false });
// Newsreader by Production Type, SIL OFL 1.1: every headline, and anything written rather than operated.
// Set from its display optical size where it is large.
const newsreader = Newsreader({ subsets: ["latin"], style: ["normal", "italic"], axes: ["opsz"], variable: "--font-newsreader" });
export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: `${LIBRARY_NAME} · ${TAGLINE}`,
  description: "Free, open-source React components, and whole screens made from them. Use one, then copy it into your shadcn and Tailwind project.",
  openGraph: { siteName: LIBRARY_NAME, type: "website", locale: "en_GB" },
  twitter: { card: "summary_large_image" },
  ...(!LAUNCHED && { robots: { index: false, follow: false } }),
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
      suppressHydrationWarning
      className={`${inter.variable} ${lineA.variable} ${lineB.variable} ${lineC.variable} ${geistMono.variable} ${bigShoulders.variable} ${newsreader.variable}`}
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
