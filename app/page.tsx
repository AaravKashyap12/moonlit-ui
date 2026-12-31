import type { Metadata } from "next";
import { Front } from "@/site/front/front";
import { LIBRARY_NAME, SITE_URL } from "@/site/config";
import { Facts, pageMeta, siteFacts } from "@/site/seo";

const about = pageMeta({
  title: LIBRARY_NAME,
  description: "Free, open-source React components for shadcn and Tailwind, and whole screens made from them. Try each one on the page, then copy it into your project.",
  path: "/",
});
const title = `${LIBRARY_NAME} · Free React components for shadcn and Tailwind`;
export const metadata: Metadata = { ...about, title, alternates: { canonical: SITE_URL }, openGraph: { ...about.openGraph, title }, twitter: { ...about.twitter, title } };

export default function Home() {
  return (
    <>
      <Facts of={siteFacts} />
      <Front />
    </>
  );
}
