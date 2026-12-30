import type { Metadata } from "next";
import { Sheet } from "@/site/sheet/sheet";

export const metadata: Metadata = { robots: { index: false } };

export default function Page() {
  return <Sheet />;
}
