/*
 * Two of the three songs on the turntable's record, written and played here (the third is Score's piano
 * sketch). Nothing is made until someone starts the record: the browser renders the sound off the main
 * thread into a WAV. Both keep time with the record: one turn is 1.8 seconds, which is two beats of the
 * first and a bar of the second, so their beats line up as spokes in the grooves.
 */

const RATE = 32000;
const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function hiss(ctx: BaseAudioContext, seconds: number, rand: () => number) {
  const b = ctx.createBuffer(1, Math.ceil(seconds * ctx.sampleRate), ctx.sampleRate);
  const d = b.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = rand() * 2 - 1;
  return b;
}

/** A small wooden room, for everything to stand in. */
function room(ctx: OfflineAudioContext, seconds: number, wet: number, rand: () => number) {
  const n = Math.ceil(seconds * RATE);
  const b = ctx.createBuffer(1, n, RATE);
  const d = b.getChannelData(0);
  let low = 0;
  for (let i = 0; i < n; i++) {
    low += (rand() * 2 - 1 - low) * (0.5 - 0.4 * (i / n));
    d[i] = low * (1 - i / n) ** 3.2;
  }
  const c = ctx.createConvolver();
  c.buffer = b;
  const g = ctx.createGain();
  g.gain.value = wet;
  c.connect(g).connect(ctx.destination);
  return c;
}

/** One note of an electric piano: a tine and the bar it is fixed to. */
function rhodes(ctx: BaseAudioContext, to: AudioNode, at: number, midi: number, long: number, loud: number) {
  const f = hz(midi);
  const body = ctx.createOscillator();
  const mod = ctx.createOscillator();
  const depth = ctx.createGain();
  const tine = ctx.createOscillator();
  const tineGain = ctx.createGain();
  const g = ctx.createGain();
  body.frequency.value = f;
  mod.frequency.value = f;
  depth.gain.setValueAtTime(f * (0.5 + loud * 1.5), at);
  depth.gain.exponentialRampToValueAtTime(f * 0.12, at + 0.9);
  mod.connect(depth).connect(body.frequency);
  tine.frequency.value = f * 7.02;
  tineGain.gain.setValueAtTime(loud * 0.05, at);
  tineGain.gain.exponentialRampToValueAtTime(0.0001, at + 0.22);
  tine.connect(tineGain).connect(to);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(loud, at + 0.006);
  g.gain.exponentialRampToValueAtTime(loud * 0.34, at + Math.min(long, 1.4));
  g.gain.setTargetAtTime(0, at + long, 0.09);
  body.connect(g).connect(to);
  for (const o of [body, mod, tine]) {
    o.start(at);
    o.stop(at + long + 0.7);
  }
}

function bass(ctx: BaseAudioContext, to: AudioNode, at: number, midi: number, long: number, loud: number) {
  const o = ctx.createOscillator();
  const u = ctx.createOscillator();
  const ug = ctx.createGain();
  const g = ctx.createGain();
  o.frequency.setValueAtTime(hz(midi) * 0.985, at);
  o.frequency.linearRampToValueAtTime(hz(midi), at + 0.03);
  u.frequency.value = hz(midi) * 2;
  ug.gain.setValueAtTime(0.3, at);
  ug.gain.exponentialRampToValueAtTime(0.04, at + 0.3);
  u.connect(ug).connect(g);
  g.gain.setValueAtTime(0, at);
  g.gain.linearRampToValueAtTime(loud, at + 0.012);
  g.gain.exponentialRampToValueAtTime(loud * 0.5, at + long);
  g.gain.setTargetAtTime(0, at + long, 0.03);
  o.connect(g).connect(to);
  for (const x of [o, u]) {
    x.start(at);
    x.stop(at + long + 0.3);
  }
}

/* ---------------------------------------------------------------- Low water: 66⅔ beats a minute */

const BEAT = 0.9;
export const LOW_WATER_SECONDS = 28.8;
/** How loud each song is, twenty a second, so the grooves are cut before there is any sound. 0 to z. */
const DIGITS = "0123456789abcdefghijklmnopqrstuvwxyz";
const read = (s: string) => [...s].map((c) => (DIGITS.indexOf(c) / 35) ** 1.5);
export const LOW_WATER_PEAKS = read(
  "enpqqooommlkkjjjjiiihhhge997fgfeccb8jkkjkiihhgjkjihhgghhhgedcbaa98766654xvuqqooommmmkljjjiklkkkihdcbghgeedcaklklkjjihgpjigfgfeiihhdccba988765322zusqropnnmmmkkjkjjlkjjihfba9ikhgffdcllllkjjihhqihgggffgeed97766655432111wtqqpoonnmlkkjjijhkjjjihfba8hiffddb8lonmmlkjiislihggggggfeaa988876532211yuqrqppommnlmkjkjilkjjiigba9hhhfedc9monnnnlkkjlljihhhhhggfcbaa9988753221yvtqqooommmmkkjjiiljjiihfb98hhgeddb8lnmmmkkjiiqljhghgfgfffaa988776643211ztrproponmmmkkjjjilmlklkifddhigfeedbklllkjjihgqihggffehggfcba99877655443putrsqqponnllkkjkijiiiihfba9888888999aaaaaa98776776677788878876421111000",
);

const CHANGES: { root: number; notes: number[] }[] = [
  { root: 38, notes: [53, 57, 60, 64] }, // Dm9
  { root: 31, notes: [53, 57, 59, 64] }, // G13
  { root: 36, notes: [52, 55, 59, 62] }, // Cmaj9
  { root: 33, notes: [55, 59, 60, 64] }, // Am9
];
/** [bar, beat, midi, beats long, how hard] */
const TUNE: [number, number, number, number, number][] = [
  [0, 2.5, 76, 0.5, 0.2], [0, 3, 72, 0.9, 0.22], [1, 0.5, 71, 0.5, 0.18], [1, 1, 69, 1.4, 0.22], [1, 3, 64, 0.8, 0.16],
  [2, 0.5, 67, 0.5, 0.19], [2, 1, 71, 0.5, 0.21], [2, 1.5, 74, 1.6, 0.25], [3, 1, 72, 0.5, 0.19], [3, 1.5, 71, 0.5, 0.17], [3, 2, 67, 1.6, 0.2],
  [4, 0.5, 72, 0.5, 0.2], [4, 1, 76, 0.5, 0.23], [4, 1.5, 77, 0.5, 0.22], [4, 2, 79, 1.7, 0.27], [5, 0.5, 77, 0.5, 0.2], [5, 1, 76, 0.5, 0.2], [5, 1.5, 74, 0.5, 0.2], [5, 2, 71, 1.7, 0.23],
  [6, 0.5, 74, 0.5, 0.21], [6, 1, 76, 1.4, 0.24], [6, 3, 71, 0.9, 0.18], [7, 0, 72, 2.4, 0.24],
];

async function renderLowWater() {
  const ctx = new OfflineAudioContext(1, Math.ceil(LOW_WATER_SECONDS * RATE), RATE);
  const rand = seeded(7);
  const air = room(ctx, 0.9, 0.3, rand);
  const out = ctx.createDynamicsCompressor();
  out.threshold.value = -16;
  out.ratio.value = 3;
  out.attack.value = 0.008;
  out.release.value = 0.16;
  out.connect(ctx.destination);
  const keys = ctx.createBiquadFilter();
  keys.type = "lowpass";
  keys.frequency.value = 2600;
  const sway = ctx.createGain();
  sway.gain.value = 0.86;
  const slow = ctx.createOscillator();
  const slowBy = ctx.createGain();
  slow.frequency.value = 1 / 0.9;
  slowBy.gain.value = 0.13;
  slow.connect(slowBy).connect(sway.gain);
  slow.start();
  keys.connect(sway).connect(out);
  sway.connect(air);
  const noise = hiss(ctx, 0.4, rand);

  const kick = (at: number, loud: number) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.setValueAtTime(128, at);
    o.frequency.exponentialRampToValueAtTime(46, at + 0.07);
    g.gain.setValueAtTime(loud, at);
    g.gain.exponentialRampToValueAtTime(0.001, at + 0.3);
    o.connect(g).connect(out);
    o.start(at);
    o.stop(at + 0.32);
  };
  const brush = (at: number, loud: number, from: number, long: number) => {
    const s = ctx.createBufferSource();
    const f = ctx.createBiquadFilter();
    const g = ctx.createGain();
    s.buffer = noise;
    f.type = "bandpass";
    f.frequency.value = from;
    f.Q.value = 0.7;
    g.gain.setValueAtTime(loud, at);
    g.gain.exponentialRampToValueAtTime(0.0006, at + long);
    s.connect(f).connect(g).connect(out);
    g.connect(air);
    s.start(at, rand() * 0.1);
    s.stop(at + long + 0.02);
  };

  for (let bar = 0; bar < 8; bar++) {
    const t = bar * 4 * BEAT;
    const { root, notes } = CHANGES[bar % 4];
    const last = bar === 7;
    // the chord is laid down a little unevenly, as hands do
    notes.forEach((n, i) => rhodes(ctx, keys, t + 0.012 * i + rand() * 0.008, n, BEAT * (last ? 3.4 : 2.3), 0.15));
    if (!last) notes.slice(1).forEach((n, i) => rhodes(ctx, keys, t + BEAT * 2.58 + 0.01 * i, n, BEAT * 1.1, 0.1));
    bass(ctx, out, t, root, BEAT * 1.35, 0.42);
    if (!last) {
      bass(ctx, out, t + BEAT * 1.56, root, BEAT * 0.36, 0.26);
      bass(ctx, out, t + BEAT * 2, root + 7, BEAT * 1.2, 0.34);
    }
    if (bar > 0 && !last) {
      kick(t, 0.8);
      kick(t + BEAT * 2.56, 0.56);
      brush(t + BEAT, 0.34, 1700, 0.2);
      brush(t + BEAT * 3, 0.38, 1700, 0.22);
      for (let i = 0; i < 8; i++) brush(t + BEAT * (i / 2 + (i % 2 ? 0.06 : 0)), i % 2 ? 0.05 : 0.085, 6800, 0.05);
    }
  }
  for (const [bar, beat, midi, long, loud] of TUNE) rhodes(ctx, keys, bar * 4 * BEAT + beat * BEAT + (beat % 1 ? 0.05 : 0) + rand() * 0.01, midi, long * BEAT, loud);
  return ctx.startRendering();
}

/* ---------------------------------------------------------------- Lanterns: a bar a turn, in six */

const BAR = 1.8;
export const LANTERNS_SECONDS = 27;
export const LANTERNS_PEAKS = read(
  "mkhecadca875ba8766fdbb98baa988ca8655omghcdeecdb9ebb987fdba85cba987caa987usmjgfgc9765dca886fecba9jgdba8db9877utmjfegcaa98ddb987fdba98eca875ca8876tnlihghda877dca886ljebb9fecba9eda988wpnkihida976dca987hgc9a8fdba98dc8765wtqokhhecca9fcba97igcabaigfddcggggfezwrplggfb987eba987hebb97dcb997dca875wsojfegdb876cb9877mifedbdcba98cc9886vrkjeefedec9fcb997geba85ifcaa8dbaa97urmjedfc9765cca776lifddcfecaa9eb8765rpkhecfca988dca986eda988dc9775ca8876pkhgeeec9777cb9765fea898dcbaa9dba988molkjhigeca8765554444444444444333322221111111111110000000000000000000000",
);

const WALK: [bass: number, notes: number[]][] = [
  [41, [60, 65, 69, 72, 69, 65]], [40, [60, 64, 67, 72, 67, 64]], [38, [57, 62, 65, 69, 65, 62]], [38, [57, 60, 65, 69, 65, 60]],
  [34, [58, 62, 65, 70, 65, 62]], [34, [58, 62, 67, 70, 67, 62]], [36, [60, 64, 67, 70, 67, 64]], [36, [60, 65, 67, 72, 67, 65]],
];
const OVER: [number, number, number, number][] = [
  [2, 0, 81, 0.24], [2, 4, 79, 0.18], [3, 0, 77, 0.22], [4, 0, 74, 0.2], [4, 3, 77, 0.2], [5, 0, 79, 0.24], [6, 0, 76, 0.2], [6, 4, 74, 0.16], [7, 0, 72, 0.22],
  [8, 0, 84, 0.26], [8, 3, 81, 0.2], [9, 0, 79, 0.24], [9, 4, 76, 0.18], [10, 0, 77, 0.24], [10, 3, 81, 0.2], [11, 0, 77, 0.2], [12, 0, 74, 0.2], [12, 3, 70, 0.16], [13, 0, 72, 0.18],
];

async function renderLanterns() {
  const ctx = new OfflineAudioContext(1, Math.ceil(LANTERNS_SECONDS * RATE), RATE);
  const rand = seeded(23);
  const air = room(ctx, 1.9, 0.42, rand);
  const out = ctx.createGain();
  out.gain.value = 0.9;
  out.connect(ctx.destination);
  out.connect(air);

  /** A thumb piano: a plucked steel tongue over a hollow box. */
  const pluck = (at: number, midi: number, loud: number) => {
    const f = hz(midi);
    for (const [ratio, level, long] of [[1, 1, 1.5], [2.01, 0.12, 0.7], [5.42, 0.16, 0.12], [8.9, 0.05, 0.05]] as const) {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f * ratio;
      g.gain.setValueAtTime(0, at);
      g.gain.linearRampToValueAtTime(loud * level, at + 0.003);
      g.gain.exponentialRampToValueAtTime(0.0002, at + long);
      o.connect(g).connect(out);
      o.start(at);
      o.stop(at + long + 0.02);
    }
  };
  /** Something bowed, far behind it. */
  const pad = (at: number, long: number, midi: number, loud: number) => {
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();
    f.type = "lowpass";
    f.frequency.value = 620;
    g.gain.setValueAtTime(0, at);
    g.gain.linearRampToValueAtTime(loud, at + long * 0.45);
    g.gain.linearRampToValueAtTime(0, at + long + 0.5);
    for (const off of [-5, 4]) {
      const o = ctx.createOscillator();
      o.type = "triangle";
      o.frequency.value = hz(midi);
      o.detune.value = off;
      o.connect(f);
      o.start(at);
      o.stop(at + long + 0.6);
    }
    f.connect(g).connect(out);
  };
  for (let bar = 0; bar < 14; bar++) {
    const t = bar * BAR;
    const [low, notes] = bar === 13 ? WALK[0] : WALK[bar % 8];
    const swell = 0.6 + 0.4 * Math.sin((Math.min(bar, 12) / 12) * Math.PI);
    pluck(t, low + 12, 0.34 * swell + 0.06);
    if (bar === 13) {
      [60, 65, 69, 77].forEach((n, i) => pluck(t + 0.05 + i * 0.09, n, 0.2));
      break;
    }
    notes.forEach((n, i) => pluck(t + (i * BAR) / 6 + rand() * 0.008, n, (i % 3 ? 0.14 : 0.2) * (0.7 + swell * 0.5)));
    if (bar % 2 === 0) pad(t, BAR * 2, low + 12, 0.05);
    if (bar % 2 === 0) pad(t, BAR * 2, notes[1], 0.032);
  }
  for (const [bar, step, midi, loud] of OVER) pluck(bar * BAR + (step * BAR) / 6, midi, loud);
  return ctx.startRendering();
}

/* ---------------------------------------------------------------- Window seat: three in a bar, a train under it */

export const WINDOW_SEAT_SECONDS = 27;
export const WINDOW_SEAT_PEAKS = read(
  "9gijjjiihiihgfec539b9766543lomllkjjijjiggfd639ca876643rurppnmlkoonkjig98kmigfecbarwtsrrppooonmlkiedefedccbaasvtrqponmqqomlkhb9ggdbaa888swutrrppoonnlkkhb9jkigfeda9uwuutssrqrrppnmkfeijhfeedcbrtsrqponnqpomlkh98klihffdb9uywvutsrqrqonmlicbjkigfedb9wzxvuutsrssqpnnkfehjgfedcbbuwvtsqponqrqonljb9ijhfedba9txuutsrqqqqpommjedhhfedcbaatvusrqponqqomllibakmigfedbatwutsrqpoponllkhb9kmigfecbasusrqonmlpqmmlkib9jlifedb98sutsrrqpppqonmljfeiifeddcbbqsrrqpponnnllkjhdcffecbbaa9psrqpponnonmlkjhddeedcbbaa9svvvvutssrqqppoonnmmlkkkjijhihhddccdcbbaabaaa997543221",
);
/** And of Score's hummed note, which is on the other side as well. */
export const HUM_PEAKS = read(
  "000000000cmsvvtsqponmlkkjiiilsvwvspmklprrqnljhhklmmkihgfeddjorrqomkihhntwxwusqpomlkje96422111000000blqttrqponmlkkjiiihhggovyzxurpnmlrwxywsommpqrqomljihgc853211000000000",
);
const THREE = 0.45; // a beat; four bars go by in three turns
const SEATS: { root: number; notes: number[] }[] = [
  { root: 43, notes: [59, 62, 66] }, { root: 43, notes: [59, 62, 67] }, { root: 36, notes: [60, 64, 67] }, { root: 36, notes: [59, 64, 67] },
  { root: 40, notes: [59, 62, 67] }, { root: 45, notes: [60, 64, 67] }, { root: 38, notes: [60, 62, 66] }, { root: 38, notes: [60, 62, 66] },
];
/** [bar, beat, midi, beats long, how hard] */
const VIEW: [number, number, number, number, number][] = [
  [2, 0, 79, 1, 0.24], [2, 1, 76, 1, 0.18], [2, 2, 74, 1, 0.18], [3, 0, 76, 3, 0.24], [4, 0, 74, 1, 0.22], [4, 1, 71, 1, 0.17], [4, 2, 67, 1, 0.17], [5, 0, 69, 2, 0.22], [5, 2, 71, 1, 0.18], [6, 0, 74, 3, 0.24], [7, 1, 69, 1, 0.16], [7, 2, 71, 1, 0.18],
  [8, 0, 74, 2, 0.24], [8, 2, 71, 1, 0.18], [9, 0, 79, 3, 0.27], [10, 0, 83, 1, 0.24], [10, 1, 81, 1, 0.2], [10, 2, 79, 1, 0.2], [11, 0, 76, 3, 0.24], [12, 0, 79, 1, 0.23], [12, 1, 78, 1, 0.19], [12, 2, 74, 1, 0.19], [13, 0, 76, 2, 0.23], [13, 2, 74, 1, 0.18], [14, 0, 72, 1, 0.22], [14, 1, 71, 1, 0.18], [14, 2, 69, 1, 0.18], [15, 0, 67, 3, 0.24], [16, 0, 71, 3, 0.2], [17, 0, 74, 3, 0.2], [18, 0, 79, 4, 0.22],
];

async function renderWindowSeat() {
  const ctx = new OfflineAudioContext(1, Math.ceil(WINDOW_SEAT_SECONDS * RATE), RATE);
  const rand = seeded(31);
  const air = room(ctx, 1.1, 0.34, rand);
  const out = ctx.createDynamicsCompressor();
  out.threshold.value = -18;
  out.ratio.value = 2.6;
  out.connect(ctx.destination);
  const keys = ctx.createBiquadFilter();
  keys.type = "lowpass";
  keys.frequency.value = 3000;
  keys.connect(out);
  keys.connect(air);
  const noise = hiss(ctx, 0.4, rand);
  /** Two wheels over a joint in the rail. */
  const joint = (at: number, loud: number) => {
    for (const [late, k] of [[0, 1], [0.105, 0.7]]) {
      const s = ctx.createBufferSource();
      const f = ctx.createBiquadFilter();
      const g = ctx.createGain();
      s.buffer = noise;
      f.type = "bandpass";
      f.frequency.value = 240;
      f.Q.value = 1.6;
      g.gain.setValueAtTime(loud * k, at + late);
      g.gain.exponentialRampToValueAtTime(0.0006, at + late + 0.11);
      s.connect(f).connect(g).connect(out);
      s.start(at + late, rand() * 0.1);
      s.stop(at + late + 0.13);
    }
  };
  for (let bar = 0; bar < 19; bar++) {
    const t = bar * 3 * THREE;
    const { root, notes } = SEATS[bar % 8];
    const last = bar >= 18;
    const swell = 0.75 + 0.35 * Math.sin((bar / 18) * Math.PI);
    bass(ctx, out, t, last ? 43 : root, THREE * (last ? 3.4 : 1.7), 0.34 * swell);
    if (last) [59, 62, 67, 71].forEach((n, i) => rhodes(ctx, keys, t + i * 0.06, n, 2.2, 0.13));
    else for (const beat of [1, 2]) notes.forEach((n, i) => rhodes(ctx, keys, t + beat * THREE + i * 0.008 + rand() * 0.008, n, THREE * 0.7, 0.085 * swell));
    if (bar > 0 && !last) joint(t, 0.5 * swell);
  }
  for (const [bar, beat, midi, long, loud] of VIEW) rhodes(ctx, keys, (bar * 3 + beat) * THREE + rand() * 0.012, midi, long * THREE, loud);
  return ctx.startRendering();
}

/* ---------------------------------------------------------------- to a file */

function wav(buffer: AudioBuffer, top: number) {
  const d = buffer.getChannelData(0);
  let peak = 0;
  for (const v of d) peak = Math.max(peak, Math.abs(v));
  const k = (top / (peak || 1)) * 32767;
  const out = new DataView(new ArrayBuffer(44 + d.length * 2));
  const word = (at: number, s: string) => [...s].forEach((c, i) => out.setUint8(at + i, c.charCodeAt(0)));
  word(0, "RIFF");
  out.setUint32(4, 36 + d.length * 2, true);
  word(8, "WAVEfmt ");
  out.setUint32(16, 16, true);
  out.setUint16(20, 1, true);
  out.setUint16(22, 1, true);
  out.setUint32(24, buffer.sampleRate, true);
  out.setUint32(28, buffer.sampleRate * 2, true);
  out.setUint16(32, 2, true);
  out.setUint16(34, 16, true);
  word(36, "data");
  out.setUint32(40, d.length * 2, true);
  for (let i = 0; i < d.length; i++) out.setInt16(44 + i * 2, Math.max(-32767, Math.min(32767, d[i] * k)), true);
  return URL.createObjectURL(new Blob([out], { type: "audio/wav" }));
}

const made = new Map<string, Promise<string>>();
const once = (key: string, make: () => Promise<string>) => made.get(key) ?? made.set(key, make()).get(key)!;
export const lowWater = () => once("low", async () => wav(await renderLowWater(), 0.62));
export const windowSeat = () => once("window", async () => wav(await renderWindowSeat(), 0.58));
export const lanterns = () => once("lanterns", async () => wav(await renderLanterns(), 0.55));
