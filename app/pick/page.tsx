import type { Metadata } from "next";
import { Pick } from "@/site/pick/pick";

export const metadata: Metadata = { robots: { index: false } };

export default function Page() {
  return <Pick />;
}
