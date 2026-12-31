import type { Metadata } from "next";
import { SiteHeader } from "@/site/shell";
import { HomeFooter } from "@/site/home/footer";
import { Lost } from "@/site/lost";
import { LIBRARY_NAME } from "@/site/config";

// Next sends it with a 404 and asks search engines not to keep it
export const metadata: Metadata = { title: `Page not found · ${LIBRARY_NAME}`, description: "There is no page at this address." };

/** Every address that leads nowhere. */
export default function NotFound() {
  return (
    <>
      <SiteHeader />
      <main id="main" className="px-4 pt-24 pb-24 sm:px-8 sm:pt-28">
        <Lost />
      </main>
      <HomeFooter dusk={false} picture={false} />
    </>
  );
}
