import type { Metadata } from "next";
import { LIBRARY_NAME } from "@/site/config";
import { InstallationGuide } from "@/site/guides";
import { HomeFooter } from "@/site/home/footer";
import { SiteHeader } from "@/site/shell";

export const metadata: Metadata = { title: `Installation · ${LIBRARY_NAME}`, description: "Add Moonlit UI parts to a shadcn project: the command, installing by name, fonts, updating, and what to do if something looks wrong." };

export default function Page() {
  return (
    <>
      <SiteHeader current="components" />
      <main>
        <InstallationGuide />
      </main>
      <HomeFooter />
    </>
  );
}
