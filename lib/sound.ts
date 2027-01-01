/*
 * The noises of the place, made on the spot so there are no files to load. All
 * of it's off until the player turns it on, and stops when they look away.
 */
let context: AudioContext | null = null;

function audio() {
  if (typeof AudioContext === "undefined") return null;
  context ??= new AudioContext();
  // Browsers start it suspended until the page has been touched
  if (context.state === "suspended") void context.resume();
  return context;
}

type Note = {
  at?: number;
  from: number;
  to?: number;
  seconds: number;
  peak?: number;
  type?: OscillatorType;
};
function play(notes: Note[]) {
  const ctx = audio();
  if (!ctx) return;
  for (const { at = 0, from, to = from, seconds, peak = 0.08, type = "triangle" } of notes) {
    const start = ctx.currentTime + 0.01 + at;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(from, start);
    osc.frequency.exponentialRampToValueAtTime(to, start + seconds);
    gain.gain.setValueAtTime(0.0001, start);
    gain.gain.exponentialRampToValueAtTime(peak, start + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, start + seconds);
    osc.connect(gain).connect(ctx.destination);
    osc.start(start);
    osc.stop(start + seconds + 0.02);
  }
}

export const NOISES = {
  /** Somebody needs you */
  job: () => play([{ from: 620, to: 780, seconds: 0.09 }]),
  /** Something's built, or somebody's hired */
  built: () =>
    play([
      { from: 180, to: 120, seconds: 0.12, peak: 0.14 },
      { at: 0.1, from: 523, seconds: 0.12 },
      { at: 0.2, from: 784, seconds: 0.25 },
    ]),
  /** A trade's done */
  deal: () =>
    play([
      { from: 1180, seconds: 0.06, peak: 0.06 },
      { at: 0.07, from: 1570, seconds: 0.2, peak: 0.06 },
    ]),
  /** A goal, or a new month */
  chime: () => play([659, 880].map((from, i) => ({ at: i * 0.12, from, seconds: 0.35 }))),
  /** The freeze */
  cold: () => play([{ from: 330, to: 165, seconds: 1.4, type: "sine", peak: 0.12 }]),
  /** The tannoy: bing, bong */
  tannoy: () =>
    play([
      { from: 784, seconds: 0.45, type: "sine" },
      { at: 0.35, from: 622, seconds: 0.7, type: "sine" },
    ]),
  baa: () =>
    play(
      [0, 0.09, 0.18, 0.27].map((at, i) => ({
        at,
        from: 340 - i * 14,
        to: 300 - i * 14,
        seconds: 0.11,
        type: "sawtooth",
        peak: 0.035,
      })),
    ),
  miaow: () =>
    play([
      { from: 520, to: 840, seconds: 0.16, type: "sine" },
      { at: 0.15, from: 840, to: 470, seconds: 0.34, type: "sine" },
    ]),
  won: () =>
    play([
      ...[523, 659, 784].map((from, i) => ({ at: i * 0.1, from, seconds: 0.16 })),
      ...[1047, 1319, 1568].map((from) => ({ at: 0.32, from, seconds: 0.8, peak: 0.05 })),
    ]),
  lost: () => play([392, 330, 262].map((from, i) => ({ at: i * 0.18, from, seconds: 0.35 }))),
} as const;
export type Noise = keyof typeof NOISES;

/** The wind outside: noise, with everything but a low hush taken out. */
let gale: { gain: GainNode; tone: BiquadFilterNode } | null = null;
/** How hard it's blowing, from nothing to 1. Null stops it. */
export function blow(strength: number | null) {
  if (strength === null && !gale) return;
  const ctx = audio();
  if (!ctx) return;
  if (!gale) {
    const buffer = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    const source = ctx.createBufferSource();
    source.buffer = buffer;
    source.loop = true;
    const tone = ctx.createBiquadFilter();
    tone.type = "lowpass";
    const gain = ctx.createGain();
    gain.gain.value = 0;
    source.connect(tone).connect(gain).connect(ctx.destination);
    source.start();
    gale = { gain, tone };
  }
  const { gain, tone } = gale;
  gain.gain.setTargetAtTime(
    strength === null ? 0 : 0.012 + 0.06 * strength,
    ctx.currentTime,
    strength === null ? 0.15 : 0.8,
  );
  if (strength !== null) tone.frequency.setTargetAtTime(180 + 520 * strength, ctx.currentTime, 0.8);
}
