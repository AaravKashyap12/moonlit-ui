import type { Metadata } from "next";
import { Front } from "@/site/front/front";

export const metadata: Metadata = { title: "The front page, in the making", robots: { index: false } };
export default function Page() {
  return <Front />;
}
