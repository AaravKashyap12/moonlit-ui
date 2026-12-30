import { cn } from "@/lib/utils";

/** The setting for this lane's specimens: a white panel in a thin grey tray, with a title and one figure over it. */
export function Tray({ title, note, figure, aside, wide, className, children }: { title: string; note?: React.ReactNode; figure?: React.ReactNode; aside?: React.ReactNode; wide?: boolean; className?: string; children: React.ReactNode }) {
  return (
    <section className={cn("mx-auto w-full rounded-[18px] bg-muted p-1.5", wide ? "max-w-[860px]" : "max-w-[640px]")}>
      <div className={cn("rounded-[13px] bg-card p-5 shadow-(--moon-elevation-sheet) max-[420px]:p-4", className)}>
        <header className="mb-4 flex flex-wrap items-start justify-between gap-x-6 gap-y-2">
          <div className="min-w-0">
            <h2 className="text-sm font-[560] text-foreground">{title}</h2>
            {note && <p className="mt-0.5 text-[13px]/[18px] text-muted-foreground">{note}</p>}
          </div>
          {figure && <p className="text-[22px]/[28px] font-[560] tracking-[-0.02em] tabular-nums text-foreground">{figure}</p>}
          {aside}
        </header>
        {children}
      </div>
    </section>
  );
}
