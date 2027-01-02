import type { Metadata } from "next";
import { pageMeta } from "@/site/seo";
import { InstallationGuide } from "@/site/guides";
import { SiteFooter } from "@/site/footer";
import { SiteHeader } from "@/site/shell";

export const metadata: Metadata = pageMeta({ title: "Install with the shadcn CLI", description: "Add Moonlit UI parts to a shadcn project: the command, installing by name, fonts, updating, and what to do if something looks wrong.", path: "/installation" });

export default function Page() {
  return (
    <>
      <SiteHeader />
      <main>
        <InstallationGuide />
      </main>
      <SiteFooter />
    </>
  );
}
