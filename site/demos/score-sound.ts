/*
 * The two recordings the Score demo plays, written and performed here: a short
 * felt-piano sketch in G, in three-four, and the same tune hummed. Nothing is
 * downloaded and nothing is made until someone reaches for Play; the browser
 * renders the sound off the main thread (OfflineAudioContext) into a WAV.
 *
 * SKETCH_PEAKS and its length are the `measurePeaks` reading of the piano
 * sketch, kept here so the drawing is there from the first paint.
 */

/** The piano has almost nothing above 8 kHz, so a lighter rate is enough, and quicker to render. */
const RATE = 32000;

/** A small steady random source, so a take is the same take every time. */
function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/* ---------- the piano sketch ---------- */

/** One beat, in seconds, and how the last two bars slow down. */
const BEAT = 0.72;
const at = (beat: number) => beat * BEAT + (beat > 21 ? (beat - 21) ** 1.6 * 0.075 : 0);

/** [beat, midi note, how hard]. Each note rings to the pedal change at the end of its bar. */
const NOTES: [number, number, number][] = [
  // First frost: single notes, a lot of air
  [0, 43, 0.34], [0.04, 50, 0.2], [0, 74, 0.5], [1, 59, 0.16], [1.5, 71, 0.34], [2, 69, 0.36],
  [3, 40, 0.34], [3.04, 47, 0.2], [3, 67, 0.42], [4, 55, 0.16], [4, 69, 0.38], [5, 71, 0.44],
  [6, 48, 0.36], [6.04, 55, 0.22], [6, 76, 0.56], [7, 64, 0.18], [8, 74, 0.34],
  // The long table: the left hand starts to move
  [9, 42, 0.5], [9.5, 50, 0.3], [10, 57, 0.32], [10.5, 62, 0.28], [11, 57, 0.28], [11.5, 50, 0.26],
  [9, 69, 0.42], [9.02, 78, 0.7], [10.5, 76, 0.5], [11, 74, 0.54],
  [12, 43, 0.6], [12.5, 50, 0.36], [13, 55, 0.36], [13.5, 59, 0.32], [14, 55, 0.3], [14.5, 50, 0.28],
  [12, 71, 0.5], [12.02, 74, 0.46], [12.04, 79, 0.86], [13.5, 78, 0.58], [14, 74, 0.56],
  [15, 45, 0.5], [15.5, 52, 0.34], [16, 55, 0.34], [16.5, 60, 0.3], [17, 50, 0.34], [17.5, 54, 0.26],
  [15, 72, 0.44], [15.02, 76, 0.7], [16, 74, 0.52], [17, 71, 0.48], [17.5, 69, 0.38],
  // Lamps out: it comes down, one light at a time
  [18, 40, 0.4], [18.04, 47, 0.26], [18, 67, 0.32], [18.03, 71, 0.52], [19, 55, 0.2], [20, 69, 0.34],
  [21, 48, 0.32], [21.04, 55, 0.2], [21, 62, 0.24], [21.03, 67, 0.4], [22.5, 64, 0.22], [23, 62, 0.24],
  [24, 43, 0.3], [24.07, 50, 0.2], [24.15, 59, 0.2], [24.24, 62, 0.18], [24.34, 69, 0.28], [25.6, 74, 0.15],
];

/** Length of the sketch in seconds, with the last chord left to ring. */
export const SKETCH_SECONDS = 21.6;

export const SKETCH_PASSAGES = [
  { id: "frost", name: "First frost", start: 0 },
  { id: "table", name: "The long table", start: at(9) - 0.06 },
  { id: "lamps", name: "Lamps out", start: at(18) - 0.06 },
];

/** What `measurePeaks` reads from the sketch, so its drawing needs no sound. */
// prettier-ignore
export const SKETCH_PEAKS = [
  .34, .47, .33, .27, .2, .19, .18, .17, .19, .19, .15, .13, .23, .27, .23, .17, .24, .27, .18, .13, .11, .11, .11, .1, .36, .46, .35, .31, .28, .22,
  .2, .17, .29, .31, .24, .19, .17, .14, .13, .12, .28, .35, .28, .21, .16, .14, .12, .1, .4, .5, .33, .25, .23, .21, .18, .18, .19, .18, .15, .15, .14,
  .12, .1, .09, .2, .2, .17, .13, .09, .09, .09, .09, .54, .73, .57, .49, .43, .43, .38, .35, .35, .38, .28, .29, .42, .44, .31, .24, .41, .44, .35,
  .26, .26, .25, .23, .21, .7, 1, .88, .6, .43, .41, .39, .41, .43, .38, .3, .29, .53, .54, .46, .38, .53, .53, .4, .33, .3, .29, .28, .25, .61, .75,
  .5, .4, .41, .38, .3, .28, .45, .5, .37, .3, .29, .31, .28, .26, .42, .47, .36, .3, .35, .36, .29, .24, .46, .62, .48, .43, .38, .31, .26, .23, .25,
  .26, .23, .22, .19, .17, .15, .14, .23, .25, .19, .15, .14, .11, .1, .09, .29, .38, .3, .25, .22, .2, .17, .15, .14, .14, .12, .11, .1, .08, .16, .14,
  .14, .12, .1, .19, .17, .14, .11, .1, .08, .07, .07, .07, .06, .22, .3, .25, .24, .31, .23, .19, .16, .14, .11, .11, .1, .09, .09, .08, .07, .06, .06,
  .11, .09, .08, .05, .05, .05, .04, .04, .04, .04, .04, .04, .04, .04, .03, .03, .03, .03, .03, .03, .02, .01, .01, .01, 0,
];

/** Partials n = from…to of a felted string, as one periodic wave. */
function partials(ctx: BaseAudioContext, from: number, to: number, soft: number) {
  const real = new Float32Array(to + 1);
  const imag = new Float32Array(to + 1);
  // the hammer strikes about an eighth along the string, which thins every eighth partial
  for (let n = from; n <= to; n++) imag[n] = Math.exp(-soft * (n - 1)) * Math.abs(Math.sin((Math.PI * n) / 7.6)) * 2.2;
  return ctx.createPeriodicWave(real, imag, { disableNormalization: true });
}

function noise(ctx: BaseAudioContext, seconds: number, rand: () => number) {
  const buffer = ctx.createBuffer(1, Math.ceil(seconds * RATE), RATE);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = rand() * 2 - 1;
  return buffer;
}

/** A small wooden room: darkening, decaying noise. */
function room(ctx: BaseAudioContext, rand: () => number) {
  const length = Math.ceil(1.5 * RATE);
  const buffer = ctx.createBuffer(2, length, RATE);
  for (let c = 0; c < 2; c++) {
    const data = buffer.getChannelData(c);
    let low = 0;
    for (let i = 0; i < length; i++) {
      const t = i / RATE;
      const damp = 0.42 * Math.exp(-t * 2.4) + 0.05;
      low += (rand() * 2 - 1 - low) * damp;
      data[i] = t < 0.011 ? 0 : low * Math.exp(-t * 3.4) * Math.min(1, (1.5 - t) * 4);
    }
  }
  return buffer;
}

async function renderSketch() {
  const ctx = new OfflineAudioContext(2, Math.ceil(SKETCH_SECONDS * RATE), RATE);
  const rand = seeded(41);

  const out = ctx.createGain();
  const body = ctx.createBiquadFilter();
  body.type = "lowpass";
  body.frequency.value = 3600;
  body.Q.value = 0.4;
  const rumble = ctx.createBiquadFilter();
  rumble.type = "highpass";
  rumble.frequency.value = 45;
  const wet = ctx.createGain();
  wet.gain.value = 0.55;
  const space = ctx.createConvolver();
  space.buffer = room(ctx, rand);
  body.connect(rumble).connect(out);
  rumble.connect(space).connect(wet).connect(out);
  out.connect(ctx.destination);

  const thud = noise(ctx, 0.12, rand);
  const groups = (["low", "mid", "high"] as const).map((g) => ({
    wave: g === "low" ? partials(ctx, 1, 2, 0.62) : g === "mid" ? partials(ctx, 3, 5, 0.66) : partials(ctx, 6, 10, 0.58),
    /** upper partials die away sooner, and only speak when the key is struck harder */
    decay: g === "low" ? 1 : g === "mid" ? 0.5 : 0.24,
    bright: g === "low" ? 0 : g === "mid" ? 0.7 : 1.7,
  }));

  for (const [beat, midi, velocity] of NOTES) {
    const start = Math.max(0.01, at(beat) + 0.05 + (rand() - 0.5) * 0.018);
    const bar = Math.floor((beat + 0.001) / 3);
    const lift = bar >= 8 ? SKETCH_SECONDS : at((bar + 1) * 3) + 0.12; // the pedal
    const f = hz(midi);
    const ring = 3.4 * 2 ** ((55 - midi) / 26); // low strings ring longer
    const pan = ctx.createStereoPanner();
    pan.pan.value = Math.max(-0.42, Math.min(0.42, (midi - 62) / 46));
    pan.connect(body);

    const damper = ctx.createGain();
    damper.gain.setValueAtTime(1, 0);
    damper.gain.setValueAtTime(1, lift);
    damper.gain.setTargetAtTime(0, lift, 0.13);
    damper.connect(pan);
    const stop = Math.min(SKETCH_SECONDS, lift + 0.9);

    for (const g of groups) {
      const level = 0.25 * velocity * velocity ** g.bright;
      if (level < 0.004) continue; // struck too softly for these to speak
      const env = ctx.createGain();
      env.gain.setValueAtTime(0, 0);
      env.gain.setValueAtTime(0, start);
      // felt: the hammer takes a few milliseconds to give the string its shape
      env.gain.linearRampToValueAtTime(level, start + 0.006 + 0.007 * (1 - velocity));
      // two rates, as strings do: a quick fall from the strike, then a long quiet ring
      env.gain.setTargetAtTime(level * 0.34, start + 0.02, 0.2 * g.decay + 0.05);
      env.gain.setTargetAtTime(0, start + 0.6 * g.decay + 0.12, ring * g.decay * 0.42);
      env.connect(damper);
      // two strings to a note, a hair apart; one is enough for the upper partials
      for (const cents of g.decay === 1 ? [-1.1, 1.3] : [0.4]) {
        const string = ctx.createOscillator();
        string.setPeriodicWave(g.wave);
        string.frequency.value = f;
        string.detune.value = cents * (0.6 + rand() * 0.8);
        string.connect(env);
        string.start(start);
        string.stop(g.decay === 1 ? stop : Math.min(stop, start + 5 * g.decay + 0.6));
      }
    }

    // the soft knock of the key and the felt
    const knock = ctx.createBufferSource();
    knock.buffer = thud;
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    tone.frequency.value = 240 + 260 * velocity;
    const tap = ctx.createGain();
    tap.gain.setValueAtTime(0.085 * velocity, start);
    tap.gain.setTargetAtTime(0, start + 0.004, 0.016);
    knock.connect(tone).connect(tap).connect(pan);
    knock.start(start);
  }

  return ctx.startRendering();
}

/* ---------- the same tune, hummed ---------- */

export const HUM_SECONDS = 8.4;

/** [start, midi note]. The voice slides from one to the next; a rest is a breath. */
const HUM: ([number, number] | [number, null])[] = [
  [0.45, 62], [1.42, 59], [1.86, 57], [2.32, 55], [2.95, 57], [3.5, 59], [4.35, null],
  [4.95, 64], [6.05, 62], [6.6, 59], [7.0, 57], [7.75, null],
];

async function renderHum() {
  const ctx = new OfflineAudioContext(1, Math.ceil(HUM_SECONDS * RATE), RATE);
  const rand = seeded(12);

  // a closed mouth: a rounded wave, with the nose's low resonance and little above it
  const real = new Float32Array(15);
  const imag = new Float32Array(15);
  for (let n = 1; n < 15; n++) imag[n] = 1 / n ** 1.55;
  const voice = ctx.createOscillator();
  voice.setPeriodicWave(ctx.createPeriodicWave(real, imag));
  const mouth = ctx.createBiquadFilter();
  mouth.type = "lowpass";
  mouth.frequency.value = 520;
  mouth.Q.value = 0.8;
  const nose = ctx.createBiquadFilter();
  nose.type = "peaking";
  nose.frequency.value = 265;
  nose.Q.value = 1.6;
  nose.gain.value = 7;
  const phone = ctx.createBiquadFilter(); // held to a phone: no real bass
  phone.type = "highpass";
  phone.frequency.value = 130;
  const level = ctx.createGain();
  level.gain.setValueAtTime(0, 0);

  const wobble = ctx.createOscillator();
  wobble.frequency.value = 4.9;
  const depth = ctx.createGain();
  depth.gain.setValueAtTime(0, 0);
  wobble.connect(depth).connect(voice.detune);

  const breath = ctx.createBufferSource();
  breath.buffer = noise(ctx, HUM_SECONDS, rand);
  const airTone = ctx.createBiquadFilter();
  airTone.type = "bandpass";
  airTone.frequency.value = 1250;
  airTone.Q.value = 0.5;
  const air = ctx.createGain();
  air.gain.setValueAtTime(0.0022, 0);

  let sounding = false;
  HUM.forEach(([start, midi], i) => {
    const next = HUM[i + 1]?.[0] ?? HUM_SECONDS;
    if (midi === null) {
      level.gain.setTargetAtTime(0, start - 0.16, 0.09);
      depth.gain.setTargetAtTime(0, start, 0.05);
      // breathing in, before the next phrase
      if (i < HUM.length - 1) {
        air.gain.setTargetAtTime(0.02, start + 0.12, 0.07);
        air.gain.setTargetAtTime(0.0022, start + 0.4, 0.06);
      }
      sounding = false;
      return;
    }
    const f = hz(midi) * 2 ** ((rand() - 0.5) * 0.011);
    if (sounding) voice.frequency.setTargetAtTime(f, start - 0.03, 0.035);
    else voice.frequency.setValueAtTime(f * 0.965, start - 0.02);
    voice.frequency.setTargetAtTime(f, start, 0.04);
    const loud = 0.5 + 0.22 * ((midi - 55) / 9) + rand() * 0.06;
    // each note is leaned into, then eased
    level.gain.setTargetAtTime(loud, start, sounding ? 0.05 : 0.09);
    level.gain.setTargetAtTime(loud * 0.32, start + 0.2, Math.max(0.12, (next - start) * 0.45));
    depth.gain.setTargetAtTime(3, start, 0.03);
    depth.gain.setTargetAtTime(next - start > 0.7 ? 17 : 6, start + 0.3, 0.14);
    sounding = true;
  });

  const out = ctx.createGain();
  voice.connect(mouth).connect(nose).connect(phone).connect(level).connect(out);
  breath.connect(airTone).connect(air).connect(out);
  out.connect(ctx.destination);
  voice.start();
  wobble.start();
  breath.start();
  return ctx.startRendering();
}

/* ---------- files ---------- */

/** 16-bit WAV, brought to a quiet, even level, with its very ends faded so it can't click. */
function wav(buffer: AudioBuffer, peak: number) {
  const channels = buffer.numberOfChannels;
  const data = Array.from({ length: channels }, (_, c) => buffer.getChannelData(c));
  const length = buffer.length;
  let max = 0;
  for (const d of data) for (let i = 0; i < length; i++) max = Math.max(max, Math.abs(d[i]));
  const gain = peak / (max || 1);
  const view = new DataView(new ArrayBuffer(44 + length * channels * 2));
  const text = (o: number, s: string) => [...s].forEach((ch, i) => view.setUint8(o + i, ch.charCodeAt(0)));
  text(0, "RIFF");
  view.setUint32(4, 36 + length * channels * 2, true);
  text(8, "WAVEfmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, buffer.sampleRate, true);
  view.setUint32(28, buffer.sampleRate * channels * 2, true);
  view.setUint16(32, channels * 2, true);
  view.setUint16(34, 16, true);
  text(36, "data");
  view.setUint32(40, length * channels * 2, true);
  const tail = buffer.sampleRate * 0.5;
  for (let i = 0, o = 44; i < length; i++) {
    const fade = Math.min(1, i / 200, (length - i) / tail);
    for (let c = 0; c < channels; c++, o += 2) view.setInt16(o, Math.max(-1, Math.min(1, data[c][i] * gain * fade)) * 32767, true);
  }
  return new Blob([view], { type: "audio/wav" });
}

const made = new Map<string, Promise<string>>();
function once(key: string, make: () => Promise<Blob>) {
  let url = made.get(key);
  if (!url) {
    url = make().then((blob) => URL.createObjectURL(blob));
    url.catch(() => made.delete(key));
    made.set(key, url);
  }
  return url;
}

/** The piano sketch, as a URL. Made on the first call. */
export const pianoSketch = () => once("sketch", async () => wav(await renderSketch(), 0.62));
/** The tune hummed into a phone, as a URL. Made on the first call. */
export const hummedNote = () => once("hum", async () => wav(await renderHum(), 0.3));
