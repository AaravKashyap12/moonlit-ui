/*
 * Seven photographs, drawn: a door, a hand, a boat, a table, a chair, a cat, a tree. Each is one thing, seen in one
 * light, so that no two can be taken for each other when they are small.
 */
export const snaps = [
  { id: "door", label: "The green door" },
  { id: "hand", label: "Ada found a pebble" },
  { id: "boat", label: "Up for the winter" },
  { id: "table", label: "Breakfast, Tuesday" },
  { id: "chair", label: "Nobody’s chair" },
  { id: "cat", label: "Somebody’s cat" },
  { id: "tree", label: "The leaning tree" },
] as const;
export type SnapId = (typeof snaps)[number]["id"];

const door = (
  <>
    <path fill="#eceae4" d="M0 0h100v118H0z" />
    <path fill="#cfd2d8" d="M0 0h100v14L0 74z" />
    <path fill="#b4b9c3" d="M0 104h100v14H0z" /><path fill="#9aa1ad" d="M22 98h56v8H22z" /><path fill="#c9cdd5" d="M22 95h56v3.500H22z" />
    <path fill="#f8f7f3" d="M26 26h48v69H26z" />
    <path fill="#1d6a57" d="M30 30h40v65H30z" />
    <path fill="#17594a" d="M30 30h40v9L30 63z" />
    <path fill="none" stroke="#0f4438" strokeWidth="1.300" d="M35 36h12.500v20H35zM52.500 36H65v20H52.500zM35 68h12.500v20H35zM52.500 68H65v20H52.500z" />
    <path fill="#dcae4b" d="M43 60.500h14v3.200H43z" /><circle cx="65.500" cy="65" r="1.700" fill="#dcae4b" />
    <path fill="#2b313c" d="M84 30h1.600v10H84zM80.500 40h8.600l-1.400 9.500h-5.800z" /><path fill="#ffe3a1" d="M82.300 41.500h5l-.8 6.500h-3.400z" />
    <path fill="#c2553b" d="M8 91h13l-2 14h-9z" /><path fill="none" stroke="#2c7a4b" strokeWidth="2.200" strokeLinecap="round" d="M14.500 91c0-9-5-13-9-14M14.500 91c0-12 1-17 3-22M14.500 91c1-8 5-11 9-12" />
  </>
);
const hand = (
  <>
    <path fill="#2f8f93" d="M0 0h100v118H0z" /><path fill="#2a8186" d="M0 0h100L0 92z" />
    <g fill="none" stroke="#c98a63" strokeLinecap="round" strokeWidth="11">
      <path d="M36 66 29 35" /><path d="M47 62 45.500 25" /><path d="M58.500 62 62.500 28" /><path d="M69 67 78 40" /><path d="M34 88 16.500 69" strokeWidth="12.500" />
    </g>
    <path fill="#c98a63" d="M30.500 62c12-6 32-6 44 1 1 14-3 25-9 32l2 23H37l1-22c-6-7-9-20-7.500-34Z" />
    <path fill="none" stroke="#a96c49" strokeWidth="1.300" strokeLinecap="round" d="M35 76c9-1 15 2 19 9M36 70c13-4 25-3 34 2M44 97c0-7-2-12-6-17M28 45l5-1.500M44.500 42h5M59 43l5 .8M71.500 54l4.500 1.800" />
    <ellipse cx="56" cy="82" rx="10" ry="7.200" fill="#8a5438" opacity=".45" /><ellipse cx="55" cy="79.500" rx="9.500" ry="7" fill="#f1efe9" transform="rotate(-12 55 79.500)" />
    <path fill="none" stroke="#c4c2bb" strokeWidth="1.400" d="M46.500 80c5-3 12-4.500 18-3" />
  </>
);
const boat = (
  <>
    <path fill="#c4d2da" d="M0 0h100v118H0z" /><path fill="#dbe4e9" d="M0 24c30-6 60 6 100-3v18H0Z" /><path fill="#6f93a3" d="M0 52h100v14H0z" /><path fill="#8caab6" d="M0 57h100v1.600H0zM20 61.500h80V63H20z" />
    <path fill="#b9b2a2" d="M0 64c30 3 66-2 100 1v53H0Z" />
    {Array.from({ length: 46 }, (_, i) => <ellipse key={i} cx={(i * 37) % 101} cy={72 + ((i * 23) % 45)} rx={1.4 + (i % 3) * 0.5} ry="1" fill={i % 3 ? "#9c9484" : "#d9d3c6"} />)}
    <path fill="#7d7565" d="M12 96c22 5 60 5 78-1l-6 5c-20 4-46 4-66 0Z" />
    <path fill="#c43c2c" d="M8 68c26 8 56 7 85-2-2 14-10 27-19 31-16 3-34 3-49 0C16 91 10 80 8 68Z" />
    <path fill="#a42e21" d="M14 82c22 6 48 6 74-1-3 7-8 13-14 16-16 3-34 3-49 0-5-3-9-8-11-15Z" />
    <path fill="none" stroke="#fbf8f0" strokeWidth="2.600" d="M8 69c26 8 56 7 85-2" /><path fill="#5b3a26" d="M22 71.500h16v3H22zM56 72h18v2.500H56z" />
    <path stroke="#e3c48e" strokeWidth="2.300" strokeLinecap="round" d="M44 72 74 28" /><path fill="#e3c48e" d="m72 32 6-13c2-2 5 0 4 3l-7 12z" />
    <path fill="none" stroke="#3b3d42" strokeWidth="1.100" d="M8 69c-5 8-5 18-1 27" />
  </>
);
const table = (
  <>
    <path fill="#f4f3ef" d="M0 0h100v118H0z" />
    {[6, 26, 46, 66, 86].map((x) => <path key={x} fill="#4a78c9" fillOpacity=".3" d={`M${x} 0h10v118H${x}z`} />)}
    {[4, 24, 44, 64, 84, 104].map((y) => <path key={y} fill="#4a78c9" fillOpacity=".3" d={`M0 ${y}h100v10H0z`} />)}
    <circle cx="44" cy="68" r="32" fill="#1b2a4a" opacity=".2" /><circle cx="42" cy="65" r="32" fill="#fff" /><circle cx="42" cy="65" r="23" fill="none" stroke="#d6dbe4" strokeWidth="1.300" />
    <path fill="#b8702f" d="M24 56c0-7 6-8 10-7 4-2 12-1 12 6l-1 22-20 2z" /><path fill="#eabf77" d="M26.500 57c0-5 5-6 8-5 4-1 9 0 9 4l-1 19-15.500 1.500z" /><path fill="#ffd84f" d="M31 60h8v7h-8z" transform="rotate(-9 35 63)" />
    <path fill="#fff" stroke="#e2e4e8" strokeWidth=".6" d="M48 62c5-6 13-4 13 3 1 8-6 11-11 8-5-2-6-7-2-11Z" /><circle cx="54.500" cy="67" r="3.900" fill="#f4a91f" />
    <circle cx="79" cy="27" r="16" fill="#1b2a4a" opacity=".2" /><circle cx="78" cy="25" r="16" fill="#c43c2c" /><path fill="none" stroke="#c43c2c" strokeWidth="4.500" d="M89 36c7 6 12-1 6-7" /><circle cx="78" cy="25" r="12" fill="#8a4a22" /><path fill="none" stroke="#c98551" strokeWidth="1.500" strokeLinecap="round" d="M71 21c2-3 5-4.500 8-4.500" />
    <path fill="#a9b2bf" d="M81 58h4v26h-4z" /><path fill="#dfe4ea" d="M81 58c0-9 1-16 4-19v19z" /><path fill="#2b313c" d="M80.600 82h4.800v22a2.400 2.400 0 0 1-4.800 0z" />
  </>
);
const chair = (
  <>
    <path fill="#3e4a63" d="M0 0h100v84H0z" /><path fill="#27304a" d="M0 84h100v34H0z" /><path fill="#1f273c" d="M0 82.500h100V85H0z" />
    <path fill="#f4d9a0" d="m44 8 30 8v41l-30-6z" /><path stroke="#3e4a63" strokeWidth="2.400" d="M59 11v44M44 29l30 6" />
    <path fill="#d9b373" d="m30 92 40 6 22 20H46z" opacity=".85" /><path stroke="#27304a" strokeWidth="2.600" d="m50 95 19 23M37 101l44 7" />
    <path fill="#10172a" opacity=".55" d="m30 104 24 4 16 10H40z" />
    <g fill="none" stroke="#c98a4b" strokeLinecap="round" strokeWidth="3.600"><path d="M24 44v66M48 48v66M24 78l24 4M60 78v28M39 74v4" /></g>
    <path fill="#dca05c" d="m22 74 25 4.500 15-4.500-22-4z" /><path fill="#b4763b" d="m22 74 25 4.500V82l-25-4.500zM47 78.500 62 74v3.500L47 82z" />
    <path fill="none" stroke="#dca05c" strokeWidth="4.600" strokeLinecap="round" d="M24 47c8-3 17-2 24 3M24 57c8-2 17-1 24 3" />
  </>
);
const cat = (
  <>
    <path fill="#f2b84b" d="M0 0h100v118H0z" /><path fill="#eda83a" d="M0 0h100L0 60z" /><path fill="#3d6f8c" d="M0 66h100v18H0z" /><path stroke="#6f9ab2" strokeWidth="1.500" strokeLinecap="round" d="M8 71h20M52 70h34M20 77h36M70 78h22" />
    <path fill="#e7dcc3" d="M0 82c30-3 70 3 100 0v36H0Z" /><path fill="#b9a985" d="M22 110c16-5 46-5 64 0-14 5-46 6-64 0Z" />
    <path fill="#22242b" d="M37 110c-7-14-2-34 6-44l3-13c-3-5-3-11 0-16l1-9c1-2 3-2 4 0l4 7c3-1 5-1 8 0l4-7c1-2 3-2 4 0l1 10c2 5 2 10-1 15 1 6 3 10 5 14 7 12 9 29 3 43-9 4-32 5-42 0Z" />
    <path fill="none" stroke="#22242b" strokeWidth="5" strokeLinecap="round" d="M74 106c9 3 16-1 17-9" /><path fill="none" stroke="#c43c2c" strokeWidth="3.200" d="M46.500 55c7 4 18 4 24.500 0" /><circle cx="59" cy="60.500" r="2.300" fill="#ffe08a" />
    <path fill="none" stroke="#3a3d47" strokeWidth="1.500" strokeLinecap="round" d="M58.500 70v28M50 110c-1-5 0-9 2-12M68 110c1-5 0-9-2-12" />
  </>
);
const tree = (
  <>
    <path fill="#8cc3e6" d="M0 0h100v118H0z" /><path fill="#fff" opacity=".85" d="M8 26c4-7 13-7 16-1 6-3 12 1 12 6H5c-1-2 1-4 3-5Z" />
    <path fill="#e4c33f" d="M0 84c30-9 66-10 100-2v36H0Z" /><path fill="#cda92f" d="M0 98c34-9 68-7 100 0v20H0Z" /><path stroke="#b28f22" strokeWidth="1.200" d="M10 118c2-8 5-14 9-19M38 118c0-8 1-15 3-21M66 118c-1-8-2-14-5-20M92 118c-3-9-7-15-12-19" />
    <path fill="#4b3524" d="M40 90c-1-15 4-26 15-37l4 3c-9 11-12 22-10 35Z" /><path fill="none" stroke="#4b3524" strokeWidth="3" strokeLinecap="round" d="M48 66c-3-5-4-10-3-16M55 56c6-3 11-4 17-3" />
    <path fill="#2b6b43" d="M34 40c-4-9 4-17 12-15 5-9 18-9 23-1 10-3 19 5 16 14 8 4 8 15-1 17-6 6-16 5-20 0-7 5-17 4-20-2-9 1-14-6-10-13Z" /><path fill="#3a8553" d="M40 37c-1-6 5-10 10-7 5-7 15-6 18 0 7-2 13 3 11 9-8-3-13 0-17 3-7-5-14-4-22-5Z" />
    <path fill="#9b7f1e" opacity=".6" d="M42 90c14 1 32 4 48 9-18 1-38-2-50-7Z" />
  </>
);
const all: Record<SnapId, React.ReactNode> = { door, hand, boat, table, chair, cat, tree };

export function Snap({ of, className }: { of: SnapId; className?: string }) {
  return (
    <svg viewBox="0 0 100 118" preserveAspectRatio="xMidYMid slice" aria-hidden className={className}>
      {all[of]}
    </svg>
  );
}

/** Three prints a small shop might sell. */
export const wares = [
  { id: "pears", name: "Two pears", price: "24.00" },
  { id: "swifts", name: "Swifts, in May", price: "18.00" },
  { id: "fern", name: "Fern", price: "12.50" },
] as const;
const swift = "M0 0c-7-6-16-8-26-6 8 1 15 4 20 9l-3 7 5-4 6 3-2-5c5-5 13-9 22-10-9-2-16 1-22 6Z";
const goods = {
  pears: (
    <>
      <path fill="#f0c33c" d="M0 0h120v100H0z" /><path fill="#dba91f" d="M0 72h120v28H0z" /><path fill="#a97c10" opacity=".55" d="M34 84c20-5 62-5 82 0-16 6-66 6-82 0Z" />
      <path fill="#7da33a" d="M44 24c7 0 9 7 10 15 2 9 12 14 12 26 0 13-9 20-22 20s-22-7-22-20c0-12 10-17 12-26 1-8 3-15 10-15Z" /><path fill="#98bb4e" d="M41 30c4-1 6 3 4 10-2 8-12 14-13 25-1 6-6 1-5-5 2-9 8-12 10-20 1-5 2-9 4-10Z" />
      <path fill="#c56a2c" d="M80 34c6 1 7 7 7 14 1 8 9 12 8 22-1 11-9 16-20 15s-18-8-17-18c1-10 10-13 12-21 2-7 4-13 10-12Z" /><path fill="#dc8543" d="M77 40c3 0 4 4 2 9-2 7-11 11-12 20-1 5-5 1-4-4 2-8 8-10 10-16 1-5 2-9 4-9Z" />
      <path fill="none" stroke="#4b3524" strokeWidth="2.600" strokeLinecap="round" d="M44 25c0-5 1-8 4-11M80 35c1-4 3-7 6-8" /><path fill="#2b6b43" d="M47 18c6-8 15-8 20-4-6 6-14 8-20 4Z" />
    </>
  ),
  swifts: (
    <>
      <path fill="#cfe0ea" d="M0 0h120v100H0z" />
      <g fill="#1d2533"><path d={swift} transform="translate(40 34) rotate(-18)" /><path d={swift} transform="translate(86 24) rotate(14) scale(.7)" /><path d={swift} transform="translate(80 66) rotate(-32) scale(.9)" /><path d={swift} transform="translate(30 76) rotate(8) scale(.55)" /><path d={swift} transform="translate(104 48) rotate(-6) scale(.4)" /></g>
    </>
  ),
  fern: (
    <>
      <path fill="#123b30" d="M0 0h120v100H0z" /><path fill="none" stroke="#a9d3a0" strokeWidth="1.700" strokeLinecap="round" d="M22 94c22-14 48-38 78-82" />
      {Array.from({ length: 13 }, (_, i) => {
        const t = i / 12, x = 28 + 68 * t, y = 90 - 34 * t - 42 * t * t, l = 26 * Math.sin(Math.PI * (0.18 + 0.74 * t));
        return <g key={i} fill="#a9d3a0"><path d={`M${x} ${y}q${-l * 0.25} ${-l * 0.62} ${-l * 0.06} ${-l}q${l * 0.32} ${l * 0.48} ${l * 0.06} ${l}Z`} /><path d={`M${x} ${y}q${l * 0.62} ${-l * 0.02} ${l} ${l * 0.22}q${-l * 0.55} ${l * 0.12} ${-l} ${-l * 0.22}Z`} /></g>;
      })}
    </>
  ),
};
export function Ware({ of, className }: { of: (typeof wares)[number]["id"]; className?: string }) {
  return (
    <svg viewBox="0 0 120 100" preserveAspectRatio="xMidYMid slice" aria-hidden className={className}>
      {goods[of]}
    </svg>
  );
}
