import { cn } from "@/lib/utils";

/**
 * A registration target that turns while work runs, with a faint second
 * impression of its ring. Under reduced motion it holds still.
 */
export function Spinner({ className, label = "Loading", ...props }: React.ComponentProps<"span"> & { label?: string }) {
  return (
    <span role="status" aria-label={label} data-slot="moon-spinner" className={cn("relative inline-flex size-4 shrink-0", className)} {...props}>
      <svg viewBox="0 0 16 16" className="size-full motion-safe:animate-[spin_900ms_linear_infinite]" aria-hidden>
        <circle cx="9" cy="9" r="5" fill="none" strokeWidth="1.5" stroke="currentColor" strokeOpacity="0.25" strokeDasharray="18 14" />
        <circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" strokeDasharray="18 14" strokeLinecap="round" />
        <path d="M8 1v3.2M8 11.8V15M1 8h3.2M11.8 8H15" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
      </svg>
    </span>
  );
}
