import { CataloguePage, catalogueMeta } from "@/site/catalogue-page";

export const metadata = catalogueMeta();

/** Every part, made when the site is built. Asked for with a word, a group or a list, it is app/found that answers (next.config.ts). */
export default function Components() {
  return <CataloguePage />;
}
