import type { Metadata } from "next";
import { One } from "@/site/one/one";

export const metadata: Metadata = { robots: { index: false } };

export default function Page() {
  return <One />;
}
