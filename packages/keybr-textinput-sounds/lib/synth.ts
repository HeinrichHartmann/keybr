// Fork addition (not in upstream): the synthesized "Music" sound theme.
// See docs/fork.md.
import { getAudioContext } from "./internal/audiocontext.ts";

/*
 * Key sonification as a small orchestra, modeled after speech:
 *
 * - Vowels are brass: they carry the melody.
 * - Fricatives (hissing) are strings: bowed, pitched, a bit longer.
 * - Nasals and liquids are woodwinds: clarinet and flute.
 * - Stops are pitched percussion: marimba.
 * - Space and punctuation are drums.
 * - The physical keyboard row changes the timbre (brightness), not the pitch.
 *
 * All pitches come from one pentatonic scale (C D E G A), so any sequence
 * of keys sounds consonant, and every word gets its own recognizable tune.
 */

export type Row = "top" | "home" | "bottom" | "other";

export type KeySound =
  | {
      readonly kind: "vowel" | "stop" | "fricative" | "nasal" | "liquid";
      readonly note: number;
    }
  | { readonly kind: "digit"; readonly note: number }
  | { readonly kind: "snare" }
  | { readonly kind: "rim" }
  | { readonly kind: "cymbal" }
  | { readonly kind: "thud" }
  | { readonly kind: "tick" };

/** Letter to sound kind and MIDI note. */
const LETTERS: Readonly<
  Record<
    string,
    readonly ["vowel" | "stop" | "fricative" | "nasal" | "liquid", number]
  >
> = {
  // Brass, the melody: C4..C5.
  a: ["vowel", 60], // C4
  u: ["vowel", 62], // D4
  e: ["vowel", 64], // E4
  i: ["vowel", 67], // G4
  o: ["vowel", 69], // A4
  y: ["vowel", 72], // C5
  // Strings: the brighter the hiss, the higher the note.
  s: ["fricative", 79], // G5
  z: ["fricative", 76], // E5
  x: ["fricative", 74], // D5
  j: ["fricative", 72], // C5
  f: ["fricative", 69], // A4
  v: ["fricative", 67], // G4
  h: ["fricative", 64], // E4
  // Woodwinds: nasals are a low clarinet, liquids a flute.
  m: ["nasal", 55], // G3
  n: ["nasal", 57], // A3
  l: ["liquid", 76], // E5
  r: ["liquid", 74], // D5
  w: ["liquid", 79], // G5
  // Marimba: voiced stops (b, d, g) an octave below unvoiced (p, t, k).
  b: ["stop", 60], // C4
  p: ["stop", 72], // C5
  d: ["stop", 64], // E4
  t: ["stop", 76], // E5
  g: ["stop", 67], // G4
  k: ["stop", 79], // G5
  c: ["stop", 74], // D5
  q: ["stop", 81], // A5
};

/** Digits: high marimba notes, above the letters. */
const DIGIT_SCALE = [84, 86, 88, 91, 93, 96, 98, 100, 103, 105] as const;

const SILENT_KEYS = new Set([
  "Shift",
  "Control",
  "Alt",
  "AltGraph",
  "Meta",
  "CapsLock",
  "NumLock",
  "Fn",
  "Dead",
  "Unidentified",
]);

const ROWS = new Map<string, Row>();
for (const code of [
  ..."QWERTYUIOP".split("").map((c) => `Key${c}`),
  ..."0123456789".split("").map((c) => `Digit${c}`),
  "BracketLeft",
  "BracketRight",
  "Backslash",
  "Minus",
  "Equal",
  "Backquote",
]) {
  ROWS.set(code, "top");
}
for (const code of [
  ..."ASDFGHJKL".split("").map((c) => `Key${c}`),
  "Semicolon",
  "Quote",
]) {
  ROWS.set(code, "home");
}
for (const code of [
  ..."ZXCVBNM".split("").map((c) => `Key${c}`),
  "Comma",
  "Period",
  "Slash",
  "IntlBackslash",
]) {
  ROWS.set(code, "bottom");
}

/** The physical keyboard row of a key `code`, independent of the layout. */
export function rowOf(code: string | undefined): Row {
  return (code != null && ROWS.get(code)) || "other";
}

/**
 * Maps a keydown `key` value (the character under the current layout,
 * or a named key like "Backspace") to a sound, or `null` for silent keys.
 */
export function soundOfKey(key: string): KeySound | null {
  if (key === " ") {
    return { kind: "snare" };
  }
  if ([...key].length === 1) {
    // Fold case and strip diacritics, so "É" sounds like "e".
    const ch = key.normalize("NFD").charAt(0).toLowerCase();
    if (ch in LETTERS) {
      const [kind, note] = LETTERS[ch];
      return { kind, note };
    }
    if (ch >= "0" && ch <= "9") {
      return { kind: "digit", note: DIGIT_SCALE[ch.charCodeAt(0) - 0x30] };
    }
    if (/\p{L}/u.test(ch)) {
      // Letters of other scripts: a pitched tone, stable per letter.
      return { kind: "digit", note: DIGIT_SCALE[ch.codePointAt(0)! % 10] };
    }
    // Punctuation and symbols.
    return { kind: "rim" };
  }
  switch (key) {
    case "Enter":
      return { kind: "cymbal" };
    case "Backspace":
    case "Delete":
      return { kind: "thud" };
  }
  if (SILENT_KEYS.has(key)) {
    return null;
  }
  // Tab, arrows, etc.
  return { kind: "tick" };
}

// --- Audio engine ---

/** Max simultaneous sounds; older sounds are quickly faded out. */
const MAX_VOICES = 6;

type Voice = { readonly gain: GainNode; readonly end: number };

const voices: Voice[] = [];

let noiseBuffer: { context: AudioContext; buffer: AudioBuffer } | null = null;

/**
 * Browsers start an AudioContext in the "suspended" state until a user
 * gesture. Resume it on the very first key/pointer press, so the first
 * sounds are neither delayed nor lost.
 */
if (typeof document !== "undefined") {
  const unlock = () => {
    const context = getAudioContext();
    if (context != null && context.state !== "running") {
      context.resume().catch(() => {});
    }
  };
  document.addEventListener("keydown", unlock, { capture: true });
  document.addEventListener("pointerdown", unlock, { capture: true });
}

export function playKeySound(
  sound: KeySound,
  volume: number,
  row: Row = "home",
): void {
  const context = getAudioContext();
  if (context == null) {
    warnOnce("no AudioContext available");
    return;
  }
  if (context.state !== "running") {
    // The browser keeps the context suspended until a user gesture. Resume
    // it and play the note as soon as that worked, instead of dropping it.
    context.resume().then(
      () => {
        if (context.state === "running") {
          startSound(context, sound, volume, row);
        } else {
          warnOnce(`AudioContext stays ${context.state}`);
        }
      },
      (err) => {
        warnOnce(`AudioContext cannot resume: ${String(err)}`);
      },
    );
    return;
  }
  startSound(context, sound, volume, row);
}

let warned = false;

function warnOnce(message: string): void {
  if (!warned) {
    warned = true;
    console.warn(`Music sound theme: ${message}`);
  }
}

/** A short rising run of notes, used where there is no typed character. */
export function previewSound(step: number): KeySound {
  return {
    kind: "vowel",
    note: [60, 64, 67, 72, 69, 64][Math.abs(step) % 6],
  };
}

function startSound(
  context: AudioContext,
  sound: KeySound,
  volume: number,
  row: Row,
): void {
  const now = context.currentTime;
  const out = startVoice(context, row, now, durationOf(sound));
  const level = Math.max(0.0002, volume * 0.25);
  switch (sound.kind) {
    case "vowel":
      brass(context, out, now, level, sound.note);
      break;
    case "fricative":
      strings(context, out, now, level, sound.note);
      break;
    case "nasal":
      clarinet(context, out, now, level, sound.note);
      break;
    case "liquid":
      flute(context, out, now, level, sound.note);
      break;
    case "stop":
      marimba(context, out, now, level, sound.note);
      break;
    case "digit":
      marimba(context, out, now, level * 0.8, sound.note);
      break;
    case "snare":
      snare(context, out, now, level);
      break;
    case "rim":
      rim(context, out, now, level);
      break;
    case "cymbal":
      cymbal(context, out, now, level);
      break;
    case "thud":
      thud(context, out, now, level);
      break;
    case "tick":
      rim(context, out, now, level * 0.4);
      break;
  }
}

function durationOf(sound: KeySound): number {
  switch (sound.kind) {
    case "vowel":
      return 0.55;
    case "fricative":
      return 0.5;
    case "nasal":
    case "liquid":
      return 0.42;
    case "stop":
    case "digit":
      return 0.4;
    case "snare":
    case "cymbal":
      return 0.35;
    default:
      return 0.15;
  }
}

/**
 * Creates the output chain of one sound: a row-dependent tone color
 * (top row brighter, bottom row darker) and a gain node for voice stealing.
 */
function startVoice(
  context: AudioContext,
  row: Row,
  now: number,
  duration: number,
): AudioNode {
  for (let i = voices.length - 1; i >= 0; i--) {
    if (voices[i].end <= now) {
      voices.splice(i, 1);
    }
  }
  while (voices.length >= MAX_VOICES) {
    const { gain } = voices.shift()!;
    gain.gain.cancelScheduledValues(now);
    gain.gain.setValueAtTime(gain.gain.value, now);
    gain.gain.linearRampToValueAtTime(0, now + 0.015);
  }
  const gain = context.createGain();
  gain.connect(context.destination);
  const color = context.createBiquadFilter();
  color.type = "highshelf";
  color.frequency.value = 2500;
  color.gain.value = row === "top" ? 6 : row === "bottom" ? -10 : 0;
  color.connect(gain);
  voices.push({ gain, end: now + duration });
  setTimeout(
    () => {
      color.disconnect();
      gain.disconnect();
    },
    (duration + 0.2) * 1000,
  );
  return color;
}

function envelope(
  context: AudioContext,
  out: AudioNode,
  now: number,
  peak: number,
  attack: number,
  decay: number,
): GainNode {
  const g = context.createGain();
  g.gain.setValueAtTime(0, now);
  g.gain.linearRampToValueAtTime(peak, now + attack);
  g.gain.exponentialRampToValueAtTime(0.0001, now + attack + decay);
  g.gain.linearRampToValueAtTime(0, now + attack + decay + 0.01);
  g.connect(out);
  return g;
}

function oscillator(
  context: AudioContext,
  out: AudioNode,
  now: number,
  type: OscillatorType,
  freq: number,
  duration: number,
): OscillatorNode {
  const osc = context.createOscillator();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, now);
  osc.connect(out);
  osc.start(now);
  osc.stop(now + duration + 0.02);
  return osc;
}

function noise(
  context: AudioContext,
  out: AudioNode,
  now: number,
  duration: number,
): void {
  if (noiseBuffer == null || noiseBuffer.context !== context) {
    const buffer = context.createBuffer(
      1,
      context.sampleRate,
      context.sampleRate,
    );
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    noiseBuffer = { context, buffer };
  }
  const source = context.createBufferSource();
  source.buffer = noiseBuffer.buffer;
  source.connect(out);
  source.start(now, Math.random() * 0.5);
  source.stop(now + duration + 0.02);
}

function filter(
  context: AudioContext,
  out: AudioNode,
  type: BiquadFilterType,
  freq: number,
  q: number = 1,
): BiquadFilterNode {
  const f = context.createBiquadFilter();
  f.type = type;
  f.frequency.value = freq;
  f.Q.value = q;
  f.connect(out);
  return f;
}

function midiToFreq(note: number): number {
  return 440 * 2 ** ((note - 69) / 12);
}

// --- Instruments ---

function vibrato(
  context: AudioContext,
  now: number,
  rate: number,
  cents: number,
  duration: number,
): GainNode {
  const lfo = context.createOscillator();
  lfo.frequency.value = rate;
  const depth = context.createGain();
  depth.gain.value = cents;
  lfo.connect(depth);
  lfo.start(now);
  lfo.stop(now + duration + 0.02);
  return depth;
}

/** Brass: detuned saws through a filter that opens fast, then mellows. */
function brass(
  context: AudioContext,
  out: AudioNode,
  now: number,
  level: number,
  note: number,
): void {
  const freq = midiToFreq(note);
  const lp = context.createBiquadFilter();
  lp.type = "lowpass";
  lp.Q.value = 2;
  lp.frequency.setValueAtTime(freq * 1.5, now);
  lp.frequency.exponentialRampToValueAtTime(freq * 8, now + 0.04);
  lp.frequency.exponentialRampToValueAtTime(freq * 2.5, now + 0.4);
  lp.connect(out);
  const amp = envelope(context, lp, now, level * 1.1, 0.012, 0.52);
  for (const detune of [-5, 5]) {
    const osc = oscillator(context, amp, now, "sawtooth", freq, 0.55);
    osc.detune.value = detune;
  }
}

/** Strings: a bowed ensemble with a gentle swell and vibrato. */
function strings(
  context: AudioContext,
  out: AudioNode,
  now: number,
  level: number,
  note: number,
): void {
  const freq = midiToFreq(note);
  const lp = filter(context, out, "lowpass", Math.min(freq * 5, 9000), 0.7);
  const amp = context.createGain();
  amp.gain.setValueAtTime(0, now);
  amp.gain.linearRampToValueAtTime(level * 0.55, now + 0.04);
  amp.gain.setValueAtTime(level * 0.55, now + 0.25);
  amp.gain.exponentialRampToValueAtTime(0.0001, now + 0.48);
  amp.gain.linearRampToValueAtTime(0, now + 0.5);
  amp.connect(lp);
  const vib = vibrato(context, now, 5.5, 12, 0.5);
  for (const detune of [-8, 0, 8]) {
    const osc = oscillator(context, amp, now, "sawtooth", freq, 0.5);
    osc.detune.value = detune;
    vib.connect(osc.detune);
  }
  // The bow catching the string.
  const bp = filter(context, out, "bandpass", freq * 3, 2);
  noise(
    context,
    envelope(context, bp, now, level * 0.3, 0.005, 0.06),
    now,
    0.08,
  );
}

/** Clarinet: a square wave (odd harmonics), soft and reedy. */
function clarinet(
  context: AudioContext,
  out: AudioNode,
  now: number,
  level: number,
  note: number,
): void {
  const freq = midiToFreq(note);
  const lp = filter(context, out, "lowpass", freq * 4, 0.7);
  const amp = envelope(context, lp, now, level * 0.6, 0.02, 0.4);
  oscillator(context, amp, now, "square", freq, 0.42);
}

/** Flute: a pure tone with breath and vibrato. */
function flute(
  context: AudioContext,
  out: AudioNode,
  now: number,
  level: number,
  note: number,
): void {
  const freq = midiToFreq(note);
  const amp = envelope(context, out, now, level * 0.8, 0.025, 0.38);
  const osc = oscillator(context, amp, now, "sine", freq, 0.42);
  vibrato(context, now, 5, 10, 0.42).connect(osc.detune);
  const overtone = envelope(context, out, now, level * 0.12, 0.025, 0.3);
  oscillator(context, overtone, now, "sine", freq * 2, 0.32);
  const bp = filter(context, out, "bandpass", freq * 2, 1);
  noise(
    context,
    envelope(context, bp, now, level * 0.25, 0.01, 0.12),
    now,
    0.14,
  );
}

/** Marimba: a warm, woody, pitched mallet note. */
function marimba(
  context: AudioContext,
  out: AudioNode,
  now: number,
  level: number,
  note: number,
): void {
  const freq = midiToFreq(note);
  const body = envelope(context, out, now, level * 0.9, 0.002, 0.38);
  oscillator(context, body, now, "sine", freq, 0.4);
  const partial = envelope(context, out, now, level * 0.25, 0.001, 0.06);
  oscillator(context, partial, now, "sine", freq * 4, 0.07);
}

/** Space: a loud snare drum, a crisp noise rattle over a short tonal body. */
function snare(
  context: AudioContext,
  out: AudioNode,
  now: number,
  level: number,
): void {
  // The drum head: a short tone dropping in pitch.
  const head = envelope(context, out, now, level * 1.6, 0.001, 0.1);
  const osc = oscillator(context, head, now, "triangle", 220, 0.12);
  osc.frequency.exponentialRampToValueAtTime(160, now + 0.08);
  // The snare wires: bright, rattling noise.
  const hp = filter(context, out, "highpass", 1500, 0.7);
  const wires = envelope(context, hp, now, level * 2.4, 0.001, 0.2);
  noise(context, wires, now, 0.22);
}

/** Punctuation: a rimshot. */
function rim(
  context: AudioContext,
  out: AudioNode,
  now: number,
  level: number,
): void {
  const bp = filter(context, out, "bandpass", 2200, 4);
  const crack = envelope(context, bp, now, level * 1.5, 0.001, 0.04);
  noise(context, crack, now, 0.05);
  const tone = envelope(context, out, now, level * 0.4, 0.001, 0.03);
  oscillator(context, tone, now, "triangle", 820, 0.04);
}

/** Enter: a short cymbal. */
function cymbal(
  context: AudioContext,
  out: AudioNode,
  now: number,
  level: number,
): void {
  const hp = filter(context, out, "highpass", 6000);
  const shimmer = envelope(context, hp, now, level * 0.8, 0.002, 0.33);
  noise(context, shimmer, now, 0.35);
}

/** Backspace: a low, muffled thud. */
function thud(
  context: AudioContext,
  out: AudioNode,
  now: number,
  level: number,
): void {
  const body = envelope(context, out, now, level * 1.1, 0.002, 0.1);
  const osc = oscillator(context, body, now, "sine", 95, 0.12);
  osc.frequency.exponentialRampToValueAtTime(55, now + 0.1);
  const lp = filter(context, out, "lowpass", 400);
  const rumble = envelope(context, lp, now, level * 0.5, 0.002, 0.06);
  noise(context, rumble, now, 0.08);
}
