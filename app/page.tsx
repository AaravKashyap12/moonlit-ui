import type { Metadata } from "next";
import { Host_Grotesk } from "next/font/google";
import { Front } from "@/site/front/front";
import { LIBRARY_NAME, SITE_URL } from "@/site/config";
import { sheet } from "@/site/moon";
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

/** The drawings on the first screen (site/table/first.module.css). Only a stylesheet names them, where a browser finds them late. */
const DRAWN = ["weather", "globe", "turntable", "trip", "model-picker"];
const early = { rel: "preload", as: "image", type: "image/avif", crossOrigin: "anonymous" } as const;

export default function Home() {
  return (
    <>
      <Facts of={siteFacts} />
      <link rel="stylesheet" href={sheet("home")} precedence="moon" />
      {DRAWN.map((id) => <link key={id} {...early} media="(min-width: 1101px)" imageSrcSet={`/art/drawn-${id}-plain.avif 1x, /art/drawn-${id}.avif 2x`} />)}
      <link {...early} media="(max-width: 1100px)" imageSrcSet="/art/drawn-globe-small.avif 1x" />
      <link {...early} media="(max-width: 420px)" imageSrcSet="/art/drawn-weather-small.avif 1x" />
      <div className={`${host.variable} contents`}>
        <Front />
      </div>
    </>
  );
}
