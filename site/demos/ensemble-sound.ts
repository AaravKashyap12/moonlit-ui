/*
 * One short piece in four parts, each made as its own recording so that they can be heard alone. Written
 * and played here, in the browser, when somebody asks for it: a felt piano, a bass, a brushed kit and a
 * small bell over the top. Ninety-six beats a minute, eight bars, twenty seconds.
 */

const RATE = 32000;
const BEAT = 60 / 96;
export const TOGETHER_SECONDS = 21;
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
type Play = (ctx: OfflineAudioContext, out: AudioNode, rand: () => number) => void;

/** A struck string with felt on the hammer. */
function key(ctx: BaseAudioContext, to: AudioNode, at: number, midi: number, long: number, loud: number) {
  const f = hz(midi);
  const g = ctx.createGain();
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(loud, at + 0.008);
  g.gain.exponentialRampToValueAtTime(loud * 0.25, at + 0.5 + long * 0.4);
  g.gain.setTargetAtTime(0, at + long, 0.12);
  g.connect(to);
  [1, 2, 3, 4, 5].forEach((n) => {
    const o = ctx.createOscillator();
    const v = ctx.createGain();
    o.frequency.value = f * n * (1 + 0.00035 * n * n);
    v.gain.setValueAtTime(Math.exp(-(n - 1) * 0.95), at);
    v.gain.exponentialRampToValueAtTime(0.0008, at + 2.6 / n + 0.3);
    o.connect(v).connect(g);
    o.start(at);
    o.stop(at + long + 0.8);
  });
}
/* [root, chord] for each bar: E flat, and round by way of its neighbours */
const BARS: [number, number[]][] = [
  [39, [58, 62, 65, 67]], [36, [58, 60, 63, 67]], [41, [56, 60, 63, 67]], [34, [56, 60, 62, 65]],
  [39, [58, 62, 65, 67]], [43, [58, 62, 65, 69]], [44, [55, 60, 63, 67]], [34, [56, 58, 62, 65]],
];
const START = 0.12;

const piano: Play = (ctx, out, rand) => {
  BARS.forEach(([, chord], bar) => {
    const t = START + bar * 4 * BEAT;
    if (bar === 0) return chord.forEach((n, i) => key(ctx, out, t + i * 0.02, n, 3.4 * BEAT, 0.2));
    for (const [beat, long, loud] of [[0, 1.4, 0.2], [1.5, 0.9, 0.13], [2.75, 1.1, 0.16]]) chord.forEach((n, i) => key(ctx, out, t + beat * BEAT + i * 0.007 + rand() * 0.01, n, long * BEAT, loud));
  });
  BARS[0][1].forEach((n, i) => key(ctx, out, START + 32 * BEAT + i * 0.05, n, 1.6, 0.16));
};
const bassPart: Play = (ctx, out) => {
  const note = (at: number, midi: number, long: number, loud: number) => {
    const o = ctx.createOscillator();
    const u = ctx.createOscillator();
    const ug = ctx.createGain();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(hz(midi) * 0.97, at);
    o.frequency.linearRampToValueAtTime(hz(midi), at + 0.035);
    u.type = "triangle";
    u.frequency.value = hz(midi) * 2;
    ug.gain.setValueAtTime(0.26, at);
    ug.gain.exponentialRampToValueAtTime(0.03, at + 0.35);
    u.connect(ug).connect(g);
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(loud, at + 0.014);
    g.gain.exponentialRampToValueAtTime(loud * 0.42, at + long);
    g.gain.setTargetAtTime(0, at + long, 0.035);
    o.connect(g).connect(out);
    for (const x of [o, u]) { x.start(at); x.stop(at + long + 0.3); }
  };
  BARS.forEach(([root], bar) => {
    if (bar < 2) return;
    const t = START + bar * 4 * BEAT;
    const next = BARS[(bar + 1) % 8][0];
    note(t, root, 1.35 * BEAT, 0.62);
    note(t + 1.5 * BEAT, root + 12, 0.4 * BEAT, 0.34);
    note(t + 2 * BEAT, root + 7, 1.2 * BEAT, 0.5);
    note(t + 3.5 * BEAT, next + (next > root ? -1 : 1), 0.42 * BEAT, 0.4);
  });
  note(START + 32 * BEAT, 39, 1.5, 0.5);
};
const kit: Play = (ctx, out, rand) => {
  const noise = ctx.createBuffer(1, RATE * 0.5, RATE);
  const d = noise.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = rand() * 2 - 1;
  const hit = (at: number, from: number, q: number, long: number, loud: number) => {
    const s = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    s.buffer = noise;
    f.type = "bandpass";
    f.frequency.value = from;
    f.Q.value = q;
    g.gain.setValueAtTime(loud, at);
    g.gain.exponentialRampToValueAtTime(0.0005, at + long);
    s.connect(f).connect(g).connect(out);
    s.start(at, rand() * 0.2);
    s.stop(at + long + 0.02);
  };
  const kick = (at: number, loud: number) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(120, at);
    o.frequency.exponentialRampToValueAtTime(48, at + 0.06);
    g.gain.setValueAtTime(loud, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.26);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + 0.28);
  };
  for (let bar = 3; bar < 8; bar++) {
    const t = START + bar * 4 * BEAT;
    if (bar === 3) {
      [2, 2.5, 3, 3.5].forEach((b, i) => hit(t + b * BEAT, 1900, 0.7, 0.14, 0.16 + i * 0.06));
      continue;
    }
    kick(t, 0.9);
    kick(t + 2.5 * BEAT, 0.7);
    hit(t + BEAT, 1800, 0.6, 0.2, 0.55);
    hit(t + 3 * BEAT, 1800, 0.6, 0.22, 0.6);
    for (let i = 0; i < 8; i++) hit(t + (i / 2 + (i % 2 ? 0.07 : 0)) * BEAT, 7600, 0.9, 0.05, i % 2 ? 0.1 : 0.17);
  }
  hit(START + 32 * BEAT, 5200, 0.4, 0.45, 0.22);
};
const bell: Play = (ctx, out, rand) => {
  const ring = (at: number, midi: number, loud: number) => {
    for (const [ratio, level, long] of [[1, 1, 1.5], [2.76, 0.32, 0.5], [5.4, 0.16, 0.18]] as const) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = hz(midi) * ratio;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(loud * level, at + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0002, at + long);
      o.connect(g).connect(out);
      o.start(at);
      o.stop(at + long + 0.02);
    }
  };
  const tune: [number, number, number, number][] = [
    [4, 0, 82, 0.4], [4, 1, 79, 0.3], [4, 1.5, 77, 0.3], [4, 2.5, 79, 0.36], [5, 0, 74, 0.36], [5, 1.5, 77, 0.3], [5, 2.5, 82, 0.38], [6, 0, 84, 0.42], [6, 1, 82, 0.32], [6, 1.5, 79, 0.3], [6, 2.5, 75, 0.34], [7, 0, 77, 0.38], [7, 1.5, 74, 0.28], [7, 2.5, 70, 0.3], [8, 0, 75, 0.36],
  ];
  for (const [bar, beat, midi, loud] of tune) ring(START + (bar * 4 + beat) * BEAT + rand() * 0.012, midi, loud);
};

async function render(play: Play, seed: number, level: number) {
  const ctx = new OfflineAudioContext(1, Math.ceil(TOGETHER_SECONDS * RATE), RATE);
  const out = ctx.createGain();
  out.gain.value = level;
  out.connect(ctx.destination);
  // the same small room round each of them
  const echo = ctx.createDelay(0.5);
  echo.delayTime.value = 0.067;
  const back = ctx.createGain();
  back.gain.value = 0.2;
  const dull = ctx.createBiquadFilter();
  dull.type = "lowpass";
  dull.frequency.value = 2400;
  out.connect(echo).connect(dull).connect(back).connect(ctx.destination);
  back.connect(echo);
  play(ctx, out, seeded(seed));
  return ctx.startRendering();
}
function wav(buffer: AudioBuffer) {
  const d = buffer.getChannelData(0);
  const out = new DataView(new ArrayBuffer(44 + d.length * 2));
  const word = (at: number, s: string) => [...s].forEach((c, i) => out.setUint8(at + i, c.charCodeAt(0)));
  word(0, "RIFF");
  out.setUint32(4, 36 + d.length * 2, true);
  word(8, "WAVEfmt ");
  out.setUint32(16, 16, true);
  out.setUint16(20, 1, true);
  out.setUint16(22, 1, true);
  out.setUint32(24, RATE, true);
  out.setUint32(28, RATE * 2, true);
  out.setUint16(32, 2, true);
  out.setUint16(34, 16, true);
  word(36, "data");
  out.setUint32(40, d.length * 2, true);
  for (let i = 0; i < d.length; i++) out.setInt16(44 + i * 2, Math.max(-1, Math.min(1, d[i])) * 32767, true);
  return URL.createObjectURL(new Blob([out], { type: "audio/wav" }));
}
const made = new Map<string, Promise<string>>();
const once = (name: string, make: () => Promise<AudioBuffer>) => () => made.get(name) ?? made.set(name, make().then(wav)).get(name)!;
export const parts = {
  piano: once("piano", () => render(piano, 3, 0.5)),
  bass: once("bass", () => render(bassPart, 5, 0.5)),
  kit: once("kit", () => render(kit, 9, 0.42)),
  bell: once("bell", () => render(bell, 11, 0.34)),
};
