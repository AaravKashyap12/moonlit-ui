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
      {/* they are named in a stylesheet, where a browser would find them late */}
      {["plate-weather", "plate-globe", "plate-turntable", "plate-seats", "plate-quay"].map((art) => <link key={art} rel="preload" as="image" type="image/avif" crossOrigin="anonymous" href={`/art/${art}.avif`} />)}
      <div className={`${host.variable} contents`}><Screen /></div>
    </>
  );
}
