/** Rules that thicken until they meet: how the engraver in the pamphlet draws dusk. */
export function Dusk() {
  const n = 19;
  return (
    <svg aria-hidden viewBox="0 0 100 190" preserveAspectRatio="none" className="block h-[190px] w-full text-[#0a0b0e]">
      {Array.from({ length: n }, (_, i) => {
        const t = (i + 1) / n;
        // rounded, so the server and the browser agree to the last digit
        const h = Math.round(1000 * t ** 1.7) / 100;
        return <rect key={i} x="0" width="100" y={+(i * 10 + 10 - h).toFixed(2)} height={h + (i === n - 1 ? 1 : 0)} fill="currentColor" />;
      })}
    </svg>
  );
}
