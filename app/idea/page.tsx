import type { Metadata } from "next";
import { Host_Grotesk } from "next/font/google";
import { Table } from "@/site/idea/table";

const host = Host_Grotesk({ subsets: ["latin"], variable: "--font-host" });
export const metadata: Metadata = { title: "An idea", robots: { index: false } };
export default function Page() {
  return <div className={host.variable}><Table /></div>;
}
