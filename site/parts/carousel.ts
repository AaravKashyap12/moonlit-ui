import type { PartMeta } from "./types";

export const part: PartMeta = {
  id: "carousel",
  name: "Carousel",
  kind: "Component",
  purpose: "Pages through a short, finite set of frames: images, specimens, pages.",
  behaviour:
    "The strip follows the pointer 1:1, keeps its speed when thrown, snaps to a frame on a spring and gives way at the ends, while a hairline fills with position.",
  file: "registry/moonlit/carousel.tsx",
  deps: ["@base-ui/react", "class-variance-authority", "lucide-react", "motion"],
  states: [
    { id: "peek", label: "Peek" },
    { id: "single", label: "Single" },
  ],
  checklist: [
    "role=region with aria-roledescription=carousel and a required aria-label",
    "Each frame is a group labelled “2 of 5”; frames out of view are inert",
    "← → Home End anywhere inside; buttons stay focusable at the ends",
    "Polite announcement of the frame the user brought into view",
    "Touch: horizontal pans only, so the page still scrolls vertically",
    "Catch it mid-coast and it stops under the pointer",
    "Tapping the next frame brings it forward; taps on links inside still work",
    "Reduced motion: dragging still tracks, but no fling or bounce; buttons cut",
  ],
  keys: [
    ["← →", "Previous or next frame"],
    ["Home End", "First or last frame"],
  ],
  props: [
    ["aria-label", "string", "Required: what the frames are"],
    ["index / defaultIndex", "number", "onIndexChange(index)"],
    ["slideSize", "number = 1", "Share of the view per frame; 0.86 leaves the next in sight"],
    ["gap", "number = 12", "px between frames"],
    ["controls", "boolean = true", "Previous and next buttons"],
    ["CarouselSlide", "div props + label?", "One frame; label is announced with its position"],
  ],
  motion: [
    ["Drag", "1:1 with the pointer, no smoothing · iOS rubber band past the ends (0.55)"],
    ["Release", "throw projected 200 ms ahead to pick a frame; a flick over 0.11 px/ms or 30% of a frame turns one · spring visualDuration .42 s, bounce .1, seeded with release velocity"],
    ["Pulled past an end", "spring .42 s, bounce 0"],
    ["Buttons and keys", "spring .52 s, bounce 0; repeated presses retarget with the speed already there"],
    ["Hairline", "1.5 px ink rule, scaleX tracks position every frame"],
    ["Frames", "receding frames to 58% opacity with distance, live with the strip"],
    ["Trackpad", "horizontal swipe moves up to one frame, settles 90 ms after it ends"],
  ],
  rules: [
    "Use for a handful of frames people browse in order; for a set to compare, use a grid.",
    "Never autoplay. The person sets the pace.",
    "Give every frame a short label if its content has no heading.",
  ],
  usage: {
    imports: `import { Carousel, CarouselSlide } from "@/components/moonlit/carousel";`,
    code: `<Carousel aria-label="Type specimens" slideSize={0.86}>
  <CarouselSlide label="Regular">…</CarouselSlide>
  <CarouselSlide label="Ampersand">…</CarouselSlide>
  <CarouselSlide label="Ligatures">…</CarouselSlide>
</Carousel>`,
  },
};
