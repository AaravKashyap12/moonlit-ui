/** What a view is made of. Every part is a number, so two views can be mixed and what comes out is really between them. */
export type View = { /** 0 night, 1 morning */ light: number; x: number; y: number; size: number; hills: number; sharp: number; trees: number; seed: number };

const mixed = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i]! - v) * t)).join(" ")})`;
const round = (n: number) => Math.round(n * 10) / 10;
const ridge = (v: View, layer: number) => {
  const base = 128 + layer * 21 - v.hills * (26 - layer * 7);
  return (x: number) => base - Math.sin(x / (34 - v.sharp * 14) + v.seed + layer * 1.9) * (5 + v.hills * 11) - Math.sin(x / (13 - v.sharp * 6) + v.seed * 2.3 + layer) * (1 + v.sharp * 7);
};

/** A small engraved landscape, all of it lines: the sky is ruled, and the lines swell near the moon. */
export function Engraving({ of: v, wide }: { of: View; /** In a frame that cuts its top and its bottom off: the moon keeps clear of the edge. */ wide?: boolean }) {
  const deep = mixed([11, 20, 46], [206, 220, 246], v.light);
  const pale = mixed([214, 222, 244], [255, 255, 255], v.light);
  const ink = mixed([5, 10, 26], [34, 52, 110], v.light);
  const [cx, cy, r] = wide ? [30 + v.x * 140, 66 + v.y * 34, 9 + v.size * 15] : [30 + v.x * 140, 24 + v.y * 66, 12 + v.size * 24];
  const sky = Array.from({ length: 44 }, (_, i) => {
    const y = 2 + i * 3.7;
    const thick = (x: number) => 0.25 + 1.15 * Math.exp(-(((x - cx) / (r * 2.6)) ** 2 + ((y - cy) / (r * 1.9)) ** 2));
    const xs = Array.from({ length: 21 }, (_, k) => k * 10);
    return `M${xs.map((x) => `${x} ${round(y - thick(x))}`).join("L")}L${xs.reverse().map((x) => `${x} ${round(y + thick(x))}`).join("L")}Z`;
  }).join("");
  const xs = Array.from({ length: 51 }, (_, k) => k * 4);
  const ground = [0, 1, 2].map((layer) => {
    const top = ridge(v, layer);
    const line = (down: number) => xs.map((x) => `${x} ${round(top(x) + down)}`).join("L");
    return { fill: `M${line(0)}L200 200L0 200Z`, rules: Array.from({ length: 9 }, (_, i) => `M${line(3 + i * (3.4 + layer))}`).join("") };
  });
  const tree = ridge(v, 1);
  const trees = Array.from({ length: Math.round(v.trees * 9) }, (_, i) => {
    const x = round(14 + ((i * 47 + v.seed * 31) % 172));
    const y = tree(x) + 2;
    const h = 11 + ((i * 13) % 9);
    return `M${x} ${round(y)}V${round(y - h)}M${x} ${round(y - h * 0.35)}l-3.4 -4M${x} ${round(y - h * 0.35)}l3.4 -4M${x} ${round(y - h * 0.65)}l-2.4 -3M${x} ${round(y - h * 0.65)}l2.4 -3`;
  }).join("");
  return (
    <svg viewBox="0 0 200 200" preserveAspectRatio="xMidYMid slice" aria-hidden style={{ background: deep }}>
      <path d={sky} fill={pale} opacity={0.82} />
      <circle cx={cx} cy={cy} r={r} fill={pale} stroke={ink} strokeWidth={0.9} />
      {ground.map((g, i) => (
        <g key={i}>
          <path d={g.fill} fill={mixed([14 - i * 3, 24 - i * 5, 54 - i * 12], [128 - i * 38, 152 - i * 38, 214 - i * 34], v.light)} />
          <path d={g.rules} fill="none" stroke={pale} strokeWidth={0.42} opacity={0.5 - i * 0.09} />
          {i === 1 && <path d={trees} fill="none" stroke={ink} strokeWidth={1.1} strokeLinecap="round" />}
        </g>
      ))}
    </svg>
  );
}

/** Views in these proportions, with a little chance in each so that four of them differ. */
export function mixViews(views: View[], mix: number[], n: number, chance = 0.16): View[] {
  const keys = ["light", "x", "y", "size", "hills", "sharp", "trees"] as const;
  return Array.from({ length: n }, (_, k) => {
    const out = { seed: views.reduce((s, v, i) => s + v.seed * mix[i]!, 0) + k * 1.7 } as View;
    keys.forEach((key, j) => {
      const mean = views.reduce((s, v, i) => s + v[key] * mix[i]!, 0);
      const lean = Math.sin((k + 1) * (j + 2) * 2.7 + out.seed) * chance;
      out[key] = Math.min(1, Math.max(0, mean + lean));
    });
    return out;
  });
}
