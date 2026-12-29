import { useId } from "react";
import { cn } from "@/lib/utils";
import { LIBRARY_NAME } from "@/site/config";

/*
 * The moon with the hare sitting in front of it: the last scene of the home page,
 * from the same outline (tools/art/night.html). Units are the hare's own height.
 */
const HARE = {
  far: "M.085 -.915C.07 -1.02 .055 -1.17 .075 -1.31C.09 -1.41 .125 -1.485 .165 -1.48C.205 -1.465 .21 -1.36 .2 -1.24C.19 -1.12 .175 -1 .16 -.915Z",
  near: "M.045 -.9C-.02 -.98 -.105 -1.12 -.15 -1.27C-.175 -1.37 -.165 -1.455 -.125 -1.47C-.075 -1.475 -.015 -1.38 .03 -1.27C.075 -1.15 .115 -1.02 .125 -.915Z",
  body: "M-.46 .02C-.55 -.02 -.565 -.15 -.5 -.27C-.44 -.4 -.33 -.5 -.2 -.585C-.12 -.64 -.075 -.7 -.055 -.77C-.04 -.85 .01 -.905 .085 -.925C.16 -.945 .235 -.915 .29 -.87C.335 -.835 .375 -.795 .385 -.755C.39 -.72 .355 -.7 .31 -.69C.25 -.675 .2 -.655 .185 -.61C.17 -.56 .2 -.5 .2 -.42C.2 -.33 .175 -.24 .165 -.16C.16 -.1 .17 -.06 .2 -.04C.235 -.02 .24 .02 .21 .025L.07 .03C.06 -.02 .06 -.09 .045 -.15C.02 -.08 .03 -.035 .08 -.015C.12 .005 .11 .03 .07 .03L-.3 .035C-.37 .035 -.42 .03 -.46 .02Z",
};

/**
 * `small` is the cut for 20 px and under: a larger hare with her ears further apart, so she still reads.
 * On hover of the link around it, one ear flicks.
 */
export function Mark({ className = "size-6", small = false }: { className?: string; small?: boolean }) {
  const id = useId();
  return (
    <svg viewBox="0 0 24 24" className={cn("overflow-visible", className)} aria-hidden>
      <mask id={id} maskUnits="userSpaceOnUse" x="0" y="0" width="24" height="24">
        <rect width="24" height="24" fill="#fff" />
        <g
          transform={small ? "translate(12 25.6) scale(14.2)" : "translate(12.7 23.4) scale(12.4)"}
          stroke="#000"
          strokeWidth={small ? 0.02 : 0}
          strokeLinejoin="round"
        >
          <g transform={small ? "rotate(12 .12 -.92)" : undefined}>
            <path className="mark-ear" d={HARE.far} />
          </g>
          <path d={HARE.near} />
          <path d={HARE.body} />
          <path d="M-.3 -.42H.2C.2 -.28 .202 -.14 .21 .3H-.6Z" />
        </g>
      </mask>
      <circle cx="12" cy="12" r={small ? 11.4 : 10.6} fill="currentColor" mask={`url(#${id})`} />
    </svg>
  );
}

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <a
      href={href}
      className="mark-host flex items-center gap-2 rounded-md text-foreground outline-none focus-visible:outline-solid focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-ring"
      aria-label={`${LIBRARY_NAME} home`}
    >
      <Mark className="size-6" />
      <span className="font-display text-[19px] font-semibold tracking-[-0.03em]">{LIBRARY_NAME}</span>
    </a>
  );
}
