"use client";

import { useId } from "react";

/*
 * App icons for the examples, drawn for this library: a tile lit from above, and one plain picture on it.
 * They are pictures, so their colours are their own and stay the same in the dark.
 */
function TileArt({ top, bottom, edge = "rgb(0 0 0 / 0.14)", shine = 0.35, children }: { top: string; bottom: string; edge?: string; shine?: number; children: React.ReactNode }) {
  const id = useId();
  return (
    <svg viewBox="0 0 64 64" aria-hidden className="block size-full">
      <defs>
        <linearGradient id={`${id}f`} x1="0" y1="0" x2="0" y2="1"><stop stopColor={top} /><stop offset="1" stopColor={bottom} /></linearGradient>
        <linearGradient id={`${id}s`} x1="0" y1="0" x2="0" y2="1"><stop stopColor="#fff" stopOpacity={shine} /><stop offset=".45" stopColor="#fff" stopOpacity="0" /></linearGradient>
        <clipPath id={`${id}c`}><rect width="64" height="64" rx="15.4" /></clipPath>
      </defs>
      <g clipPath={`url(#${id}c)`}>
        <rect width="64" height="64" fill={`url(#${id}f)`} />
        {children}
      </g>
      <rect x=".5" y=".5" width="63" height="63" rx="14.9" fill="none" stroke={edge} />
      <rect x="1.5" y="1.5" width="61" height="61" rx="13.9" fill="none" stroke={`url(#${id}s)`} />
    </svg>
  );
}

export function NotesArt() {
  return (
    <TileArt top="#ffffff" bottom="#f1f2f5" shine={0}>
      <rect width="64" height="15" fill="#ffc93d" />
      <path d="M0 15.5h64" stroke="#d99b06" strokeOpacity=".5" />
      <path d="M13 27h38M13 36.5h38M13 46h22" stroke="#c9ccd6" strokeWidth="2.6" strokeLinecap="round" />
      <path d="M50.8 38.6 39.2 50.2l-1.7 5.6 5.6-1.7L54.7 42.5a2.75 2.75 0 0 0-3.9-3.9Z" fill="#191b21" />
      <path d="m48.4 41 3.9 3.9" stroke="#f1f2f5" strokeWidth="1.3" />
    </TileArt>
  );
}
export function MailArt() {
  return (
    <TileArt top="#5b86ff" bottom="#2450f2">
      <rect x="11" y="18" width="42" height="29" rx="5.5" fill="#fff" />
      <path d="m13.4 22 15.7 13.1a4.6 4.6 0 0 0 5.8 0L50.6 22" fill="none" stroke="#2f5bff" strokeWidth="2.7" strokeLinecap="round" strokeLinejoin="round" />
    </TileArt>
  );
}
/** Today's date, as the tile itself. */
export function CalendarArt({ day = 30, name = "Wed" }: { day?: number; name?: string }) {
  return (
    <TileArt top="#ffffff" bottom="#f3f4f7" shine={0}>
      <text x="32" y="19.5" textAnchor="middle" fontSize="11.5" fontWeight="640" fill="#e0356f" fontFamily="var(--font-sans)">{name}</text>
      <text x="32" y="49.5" textAnchor="middle" fontSize="33" fontWeight="460" letterSpacing="-1.6" fill="#0c0d10" fontFamily="var(--font-sans)">{day}</text>
    </TileArt>
  );
}
export function PhotosArt() {
  return (
    <TileArt top="#16203f" bottom="#2f4a86" shine={0.25}>
      <circle cx="40" cy="23" r="10.5" fill="#f3efe2" />
      <circle cx="43.4" cy="20.2" r="1.7" fill="#d8d2be" /><circle cx="37" cy="26.4" r="2.2" fill="#d8d2be" /><circle cx="41.6" cy="28.4" r="1.1" fill="#d8d2be" />
      <path d="M0 45c9-9 16-11 25-4 7 5.400 13 5.400 20 1 6-3.700 12-4 19-1v23H0Z" fill="#0f1730" />
      <path d="M0 53c12-6 21-5 32-1 11 4 21 3 32-2v14H0Z" fill="#090e1f" />
      <path d="M12 15h.01M22 9h.01M18 24h.01M56 11h.01M52 35h.01" stroke="#fff" strokeOpacity=".8" strokeWidth="1.8" strokeLinecap="round" />
    </TileArt>
  );
}
export function VoiceArt() {
  return (
    <TileArt top="#2b2e37" bottom="#0c0d11" shine={0.3}>
      <path d="M12 29v6M18.700 24v16M25.300 17v30M32 25v14M38.700 13v38M45.300 22v20M52 28v8" stroke="#fff" strokeWidth="3.200" strokeLinecap="round" />
      <path d="M38.700 13v38" stroke="#ff4d5e" strokeWidth="3.200" strokeLinecap="round" />
    </TileArt>
  );
}
export function PressArt() {
  return (
    <TileArt top="#2fc083" bottom="#0f8f5a">
      <path d="M20 25V13.500A1.500 1.500 0 0 1 21.500 12h21a1.500 1.500 0 0 1 1.500 1.500V25Z" fill="#fff" fillOpacity=".72" />
      <rect x="11" y="24" width="42" height="21" rx="5" fill="#fff" />
      <circle cx="46" cy="30.500" r="1.900" fill="#0f8f5a" />
      <path d="M19 37h26v15.500a1.500 1.500 0 0 1-1.500 1.500h-23a1.500 1.500 0 0 1-1.500-1.500Z" fill="#fff" stroke="#0f8f5a" strokeWidth="1.600" />
      <path d="M24 43h16M24 48h10" stroke="#0f8f5a" strokeOpacity=".6" strokeWidth="1.900" strokeLinecap="round" />
    </TileArt>
  );
}
export function BinArt() {
  return (
    <TileArt top="#f7f8fa" bottom="#d9dce3" shine={0.9}>
      <path d="M19 23h26l-2.200 26.200a3.500 3.500 0 0 1-3.500 3.300H24.700a3.500 3.500 0 0 1-3.500-3.300Z" fill="#fff" stroke="#6c717e" strokeWidth="2.300" strokeLinejoin="round" />
      <path d="M15.500 19.500h33M27 19v-3.500a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2V19M27.500 30l.8 15M36.500 30l-.8 15" fill="none" stroke="#6c717e" strokeWidth="2.300" strokeLinecap="round" />
    </TileArt>
  );
}
export function HomeArt() {
  return (
    <TileArt top="#ffffff" bottom="#eceef2" shine={0}>
      <path d="M14 30.500 30 16.700a3 3 0 0 1 4 0l16 13.800M18.500 27v18.500a4 4 0 0 0 4 4h19a4 4 0 0 0 4-4V27" fill="none" stroke="#15171d" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M27.500 49V38.500a2 2 0 0 1 2-2h5a2 2 0 0 1 2 2V49" fill="#2f5bff" />
    </TileArt>
  );
}
