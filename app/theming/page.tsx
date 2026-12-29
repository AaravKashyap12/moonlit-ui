import type { Metadata } from "next";
import { LIBRARY_NAME } from "@/site/config";
import { ThemingGuide } from "@/site/guides";
import { HomeFooter } from "@/site/home/footer";
import { SiteHeader } from "@/site/shell";

export const metadata: Metadata = { title: `Theming · ${LIBRARY_NAME}`, description: "The variables every Moonlit UI part reads, four themes to try and copy, dark mode and motion." };

export default function Page() {
  return (
    <>
      <SiteHeader current="components" />
      <main>
        <ThemingGuide />
      </main>
      <HomeFooter />
    </>
  );
}
