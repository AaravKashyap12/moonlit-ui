/*
 * What the recordings in the examples are made with. Each is written and played in the browser when somebody reaches
 * for Play: nothing is downloaded, and the sound is rendered off the main thread (OfflineAudioContext) into a WAV.
 */

/** None of them has anything much above 8 kHz, so a lighter rate is enough, and quicker to render. */
export const RATE = 32000;

export const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

/** A small steady random source, so a take is the same take every time. */
export function seeded(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function noise(ctx: BaseAudioContext, seconds: number, rand: () => number) {
  const buffer = ctx.createBuffer(1, Math.ceil(seconds * RATE), RATE);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = rand() * 2 - 1;
  return buffer;
}

type Level = { /** Brought to this, however loud it came out. */ peak?: number; /** Its very ends are faded, so they can't click. */ fade?: boolean };

/** A 16-bit WAV, as an address. */
function wav(buffer: AudioBuffer, { peak, fade = false }: Level) {
  const channels = buffer.numberOfChannels;
  const data = Array.from({ length: channels }, (_, c) => buffer.getChannelData(c));
  const length = buffer.length;
  let gain = 1;
  if (peak) {
    let max = 0;
    for (const d of data) for (let i = 0; i < length; i++) max = Math.max(max, Math.abs(d[i]));
    gain = peak / (max || 1);
  }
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
    const at = fade ? Math.min(1, i / 200, (length - i) / tail) : 1;
    for (let c = 0; c < channels; c++, o += 2) view.setInt16(o, Math.max(-1, Math.min(1, data[c][i] * gain * at)) * 32767, true);
  }
  return URL.createObjectURL(new Blob([view], { type: "audio/wav" }));
}

/** A recording, as an address. It is made on the first call, and on the next one if that failed. */
export function recording(render: () => Promise<AudioBuffer>, level: Level = {}) {
  let made: Promise<string> | undefined;
  return () => {
    if (!made) {
      made = render().then((buffer) => wav(buffer, level));
      made.catch(() => (made = undefined));
    }
    return made;
  };
}
