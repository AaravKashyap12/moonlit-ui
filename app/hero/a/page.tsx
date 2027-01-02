import type { Metadata } from "next";
import { Host_Grotesk } from "next/font/google";
import { sheet } from "@/site/moon";
import { Screen } from "@/site/hero/a";

export const metadata: Metadata = { title: "First screen a", robots: { index: false } };
const host = Host_Grotesk({ subsets: ["latin"], variable: "--font-host" });

export default function Page() {
  return (
    <>
      <link rel="stylesheet" href={sheet("hero-a")} precedence="moon" />
      <div className={`${host.variable} contents`}><Screen /></div>
    </>
  );
}
