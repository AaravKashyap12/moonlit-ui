import { cn } from "@/lib/utils";
import "./moonlit.css";
import "./pencil.css";

/*
 * Pencil: something not decided yet.
 *
 * While `on`, the words are in pencil. When it is turned off they are inked,
 * from the first letter to the last, the way a hand goes over a pencilled line.
 * Select, Combobox and Date picker use it: pencil while you decide, ink when you choose.
 */
export function Pencil({ on, className, ...props }: React.ComponentProps<"span"> & { /** Still in pencil. */ on: boolean }) {
  return <span data-slot="moon-pencil" data-on={on || undefined} className={cn("moon-pencil", className)} {...props} />;
}

/** A ring drawn round something, such as a day on a calendar. It draws itself once, when it appears. Fills its parent. */
export function PencilRing({ className }: { className?: string }) {
  return (
    <svg data-slot="moon-pencil-ring" className={cn("moon-pencil-ring", className)} viewBox="0 0 40 40" preserveAspectRatio="none" aria-hidden focusable="false">
      {/* begun at the top left, a little wider than it is tall, and carried past where it started */}
      <path pathLength="1" d="M12.6 4.9C22 1.4 33.6 4.6 37 14.2 40.2 23.6 34 34.4 23 36.6 12.2 38.8 2.9 31.6 3 20.4 3.1 10.6 11.4 3.2 22.4 3.4 25.6 3.5 28.4 4.2 30.8 5.6" />
    </svg>
  );
}
