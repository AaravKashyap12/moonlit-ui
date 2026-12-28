import { clsx, type ClassValue } from "clsx";
import { extendTailwindMerge } from "tailwind-merge";

/*
 * The site's own cn. It teaches tailwind-merge the site's type sizes and shadows from globals.css; without
 * this it reads `text-meta` as a colour and drops it beside a real one such as `text-foreground`.
 * The parts need none of it: in your project they use the plain cn that shadcn gives you.
 */
const twMerge = extendTailwindMerge({
  extend: {
    classGroups: {
      "font-size": [{ text: ["meta", "display-sm", "display-md", "display-lg", "display-xl", "display-2xl", "display-3xl"] }],
      shadow: [{ shadow: ["control", "float", "overlay", "sheet", "highlight"] }],
    },
  },
});

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}
