import { SPONSOR_URL } from "@/site/config";
import { SPONSORS } from "@/site/home/home-data";
import { LogoImage } from "@/site/home/logo-image";

/**
 * Who pays for it. Not on the page until somebody does: an empty frame asking
 * for money says less than nothing. One sponsor has the width to itself, which
 * is the point of being first; the rest share a line under it.
 */
export function Sponsors() {
  if (!SPONSORS.length) return null;
  const lead = SPONSORS.filter((s) => s.tier === "lead");
  const friends = SPONSORS.filter((s) => s.tier === "friend");
  const mark = "quiet grid place-items-center rounded-[14px] outline-none hover:bg-foreground/[0.03] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-solid focus-visible:outline-ring";
  return (
    <section aria-labelledby="sponsors-title" className="border-t-[0.5px] border-foreground/15">
      <div className="mx-auto flex w-full max-w-[1320px] flex-col items-center px-6 py-20 text-center sm:px-10 lg:py-28">
        <h2 id="sponsors-title" className="font-editorial text-[27px] leading-9 text-muted-foreground italic">
          Free for everyone, thanks to
        </h2>
        <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-16 gap-y-6">
          {lead.map((s) => (
            <li key={s.name}>
              <a href={s.href} className={`${mark} px-10 py-8`}>
                {s.logo ? <LogoImage logo={s.logo} name={s.name} scale={2.6} /> : <span className="text-[56px] leading-none font-semibold tracking-[-0.045em] sm:text-[88px]">{s.name}</span>}
              </a>
            </li>
          ))}
        </ul>
        {friends.length > 0 && (
          <ul className="mt-6 flex flex-wrap items-center justify-center gap-x-8 gap-y-3">
            {friends.map((s) => (
              <li key={s.name}>
                <a href={s.href} className={`${mark} px-5 py-4`}>
                  {s.logo ? <LogoImage logo={s.logo} name={s.name} /> : <span className="text-[22px] font-medium tracking-[-0.02em]">{s.name}</span>}
                </a>
              </li>
            ))}
          </ul>
        )}
        {SPONSOR_URL && (
          <a href={SPONSOR_URL} className="link-ink mt-8 text-[15px] text-muted-foreground">
            Sponsor it too
          </a>
        )}
      </div>
    </section>
  );
}
