import type { Metadata } from "next";
import { Host_Grotesk } from "next/font/google";
import { Front } from "@/site/front/front";
import { LIBRARY_NAME, SITE_URL } from "@/site/config";
import { Dress } from "@/site/dress";
import { HOME_PARTS, sheet } from "@/site/moon";
import { Facts, pageMeta, siteFacts } from "@/site/seo";

const about = pageMeta({
  title: LIBRARY_NAME,
  description: "Free, open-source React components for shadcn and Tailwind, and whole screens made from them. Try each one on the page, then copy it into your project.",
  path: "/",
});
const title = `${LIBRARY_NAME} · Free React components for shadcn and Tailwind`;
export const metadata: Metadata = { ...about, title, alternates: { canonical: SITE_URL }, openGraph: { ...about.openGraph, title }, twitter: { ...about.twitter, title } };

// the headline of this page is set in it, so here it is fetched ahead; the layout names it for every other page
const host = Host_Grotesk({ subsets: ["latin"], variable: "--font-host" });

export default function Home() {
  return (
    <>
      <Facts of={siteFacts} />
      <link rel="stylesheet" href={sheet("home")} precedence="moon" />
      <Dress parts={HOME_PARTS}>
        <div className={`${host.variable} contents`}>
          <Front />
        </div>
      </Dress>
    </>
  );
}
