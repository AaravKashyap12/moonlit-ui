import { cn } from "@/lib/utils";

/*
 * Small whole pages for the examples, laid out at 860 px and shown at about a third. Each has its own shape, so
 * that they can be told apart at a glance. Plain words, no real company.
 */
const H = ({ children }: { children: React.ReactNode }) => <p className="text-[46px]/[50px] font-[580] tracking-[-0.035em]">{children}</p>;
const P = ({ children, className }: { children: React.ReactNode; className?: string }) => <p className={cn("text-[20px]/[31px] text-muted-foreground", className)}>{children}</p>;
const Dot = ({ c }: { c: string }) => <span className="size-3.5 shrink-0 rounded-full" style={{ background: c }} />;
const green = "#12935c", blue = "#2f5bff", amber = "#d98200", pink = "#e0407f";
const Frame = ({ children, className }: { children: React.ReactNode; className?: string }) => <div className={cn("h-[640px] w-full bg-card p-14 text-foreground", className)}>{children}</div>;

export const NotesPage = () => (
  <Frame>
    <p className="text-[18px] font-medium text-(--moon-brand)">Wednesday</p>
    <H>Things to ask the printer</H>
    <div className="mt-8 grid gap-4 text-[22px]/[34px]">
      {["How long does the dark ink need to dry?", "Can the cover be folded with the grain?", "Is there a proof on the real paper?"].map((t, i) => (
        <span key={t} className="flex items-center gap-4"><span className={cn("size-6 rounded-[7px]", i ? "shadow-[inset_0_0_0_2px_var(--moon-border-strong)]" : "bg-foreground")} /><span className={i ? "" : "text-muted-foreground line-through"}>{t}</span></span>
      ))}
    </div>
    <P className="mt-8">The room is cold until ten. Bring the blue swatch, and ask about the green door: the bell does not work.</P>
  </Frame>
);
export const BoardPage = () => (
  <Frame className="bg-muted p-9">
    <div className="grid h-full grid-cols-3 gap-6">
      {([["To write", amber, 4], ["In review", blue, 2], ["Ready", green, 3]] as const).map(([name, c, n]) => (
        <div key={name}>
          <p className="flex items-center gap-3 px-2 text-[21px] font-medium"><Dot c={c} />{name}<span className="ms-auto text-muted-foreground">{n}</span></p>
          <div className="mt-4 grid gap-3">
            {Array.from({ length: n }, (_, i) => <div key={i} className="rounded-[16px] bg-card p-5 shadow-(--moon-elevation-sheet)"><p className="text-[20px]/[27px] font-medium">{["Faster search", "Quiet hours", "Long exports", "Shared drafts", "Dark covers"][(i + n) % 5]}</p><span className="mt-4 block h-3 w-2/3 rounded-full bg-muted" /></div>)}
          </div>
        </div>
      ))}
    </div>
  </Frame>
);
export const ReleasesPage = () => (
  <Frame>
    <H>What changed</H>
    <div className="mt-9 grid grid-cols-[130px_1fr] gap-x-6">
      {([["4.2", "Search got a lot quicker", "Results arrive as you type, in every workspace."], ["4.1", "Quiet hours", "Nothing is sent between the times you choose."], ["4.0", "Shared drafts", "Two people can write the same note at once."]] as const).map(([v, t, d], i) => (
        <div key={v} className="contents">
          <span className="text-[24px]/[34px] font-medium text-muted-foreground tabular-nums">{v}</span>
          <div className="relative border-s-[3px] pb-9 ps-9"><span className="absolute -start-[10px] top-2 size-[17px] rounded-full" style={{ background: i ? "var(--moon-border-strong)" : blue }} /><p className="text-[26px]/[34px] font-[560]">{t}</p><P className="mt-1">{d}</P></div>
        </div>
      ))}
    </div>
  </Frame>
);
export const ReadersPage = () => (
  <Frame>
    <div className="flex items-end justify-between"><div><P>Opened within a day</P><p className="mt-1 text-[72px]/[76px] font-[560] tracking-[-0.04em] tabular-nums">61.4%</p></div><p className="pb-2 text-[24px] font-medium text-(--moon-success)">up 8.2</p></div>
    <svg viewBox="0 0 750 330" className="mt-7 w-full" aria-hidden>
      {[60, 150, 240].map((y) => <path key={y} d={`M0 ${y}h750`} stroke="currentColor" strokeOpacity=".1" strokeWidth="2" />)}
      <path d="M0 262c60-10 90-52 150-44s80 30 140-20 90-20 150-52 90 10 150-46 100-30 160-66V330H0Z" fill={blue} fillOpacity=".12" />
      <path d="M0 262c60-10 90-52 150-44s80 30 140-20 90-20 150-52 90 10 150-46 100-30 160-66" fill="none" stroke={blue} strokeWidth="6" strokeLinecap="round" />
    </svg>
  </Frame>
);
export const GuidePage = () => (
  <Frame>
    <div className="h-[210px] overflow-clip rounded-[18px] bg-[#16203f]"><svg viewBox="0 0 750 210" className="w-full" aria-hidden><circle cx="560" cy="88" r="58" fill="#f1ecdd" />{Array.from({ length: 12 }, (_, i) => <path key={i} d={`M${120 + ((i * 53) % 130)} ${24 + i * 12}h${380 + ((i * 71) % 160)}`} stroke="#2c3d72" strokeWidth="2.500" />)}<circle cx="560" cy="88" r="58" fill="#f1ecdd" /><path d="M0 160c110-40 190-30 290-4 110 26 180 18 260-6 80-22 140-18 200 2v60H0Z" fill="#0a1024" /></svg></div>
    <p className="mt-8 text-[38px]/[44px] font-[580] tracking-[-0.03em]">How to print a page, slowly</p>
    <P className="mt-4">Everything after this depends on the paper. A smooth sheet holds a fine line and shows every fingerprint. A rough one drinks the ink and forgives you.</P>
  </Frame>
);
export const KeysPage = () => (
  <Frame>
    <H>Keys worth knowing</H>
    <div className="mt-9 grid gap-0 text-[22px]">
      {([["Find anything", "⌘ K"], ["New note", "N"], ["Put it off", "L"], ["Open the sidebar", "⌘ B"], ["Undo", "⌘ Z"]] as const).map(([a, k]) => <p key={a} className="flex items-center justify-between border-t py-[17px]"><span className="font-medium">{a}</span><span className="rounded-[10px] bg-muted px-4 py-1 text-[20px]">{k}</span></p>)}
    </div>
  </Frame>
);
export const StatusPage = () => (
  <Frame>
    <p className="flex items-center gap-5 rounded-[18px] bg-(--moon-success-soft) px-7 py-6 text-[27px] font-[560] text-(--moon-success)"><Dot c={green} />Everything is working</p>
    <div className="mt-9 grid gap-8">
      {["Writing", "Search", "Email"].map((n, r) => <div key={n}><p className="flex justify-between text-[21px] font-medium">{n}<span className="text-muted-foreground tabular-nums">{["100%", "99.98%", "99.91%"][r]}</span></p><div className="mt-3 flex gap-[6px]">{Array.from({ length: 44 }, (_, i) => <span key={i} className="h-11 flex-1 rounded-[3px]" style={{ background: (i * 7 + r * 13) % 41 === r + 2 && r ? amber : green, opacity: 0.85 }} />)}</div></div>)}
    </div>
  </Frame>
);
export const PeoplePage = () => (
  <Frame>
    <H>Who can help</H>
    <div className="mt-10 grid grid-cols-2 gap-6">
      {([["PN", "Priya", "Search and speed", pink], ["TL", "Tom", "Email", green], ["AO", "Ada", "Accounts", blue], ["KM", "Kofi", "Printing", amber]] as const).map(([i, n, w, c]) => <div key={n} className="flex items-center gap-6 rounded-[20px] p-6 shadow-(--moon-elevation-sheet)"><span className="grid size-[74px] place-items-center rounded-full text-[25px] font-semibold text-white" style={{ background: c }}>{i}</span><span><span className="block text-[25px] font-[560]">{n}</span><span className="text-[20px] text-muted-foreground">{w}</span></span></div>)}
    </div>
  </Frame>
);
