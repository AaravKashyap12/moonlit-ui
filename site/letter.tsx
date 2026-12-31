import { cn } from "@/lib/utils";

/* The pages that are mostly words: one measure, one size, and links that look like links. */

export const letterLink = "rounded-[4px] text-foreground underline decoration-foreground/40 underline-offset-[3px] quiet outline-none hover:decoration-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring";
export const A = ({ href, children }: { href: string; children: React.ReactNode }) => (
  <a href={href} className={letterLink}>
    {children}
  </a>
);
export const Title = ({ children }: { children: React.ReactNode }) => <h1 className="text-[40px] leading-[1.05] font-semibold tracking-[-0.035em] text-balance sm:text-[48px]">{children}</h1>;
export const Words = ({ children, className }: { children: React.ReactNode; className?: string }) => <p className={cn("text-[16px] leading-[26px] text-pretty text-muted-foreground", className)}>{children}</p>;
export const Part = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <section className="mt-10">
    <h2 className="text-[20px] leading-7 font-semibold tracking-[-0.02em]">{title}</h2>
    <div className="mt-2 flex flex-col gap-3">{children}</div>
  </section>
);
