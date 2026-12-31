import { desk, playing, soundOn, stopTune, toggleTune, wake } from './sound';

type Note = [pitch: number, eighths: number, under?: number];
const REST = 0;
const F = [41, 48, 55, 57, 60, 57];
const F_A = [45, 53, 57, 60, 57, 53];
const BB_F = [41, 53, 57, 62, 57, 53];
const DM = [38, 45, 53, 57, 60, 57];
const D7 = [38, 45, 54, 60, 57, 54];
const BB = [46, 53, 57, 62, 57, 53];
const BBM = [46, 53, 55, 61, 58, 55];
const AM = [45, 52, 55, 60, 55, 52];
const GM = [43, 50, 57, 58, 62, 58];
const SUS = [48, 55, 58, 65, 64, 58];
const C7 = [48, 55, 58, 64, 60, 58];
const C_BB = [46, 55, 60, 64, 60, 55];

const BARS: [left: number[], tune: Note[], force: number, slow?: number][] = [
  [F, [], 0.36, 1.06], [BB_F, [[REST, 4], [72, 1], [74, 1]], 0.4, 1.06],

  [F, [[76, 3], [77, 1], [81, 2]], 0.48, 1.03], [DM, [[79, 2], [77, 2], [72, 2]], 0.47], [BB, [[74, 3], [77, 1], [81, 2]], 0.52], [SUS, [[79, 4], [76, 2]], 0.48, 1.03],
  [AM, [[76, 1], [79, 1], [84, 4]], 0.6, 0.98], [DM, [[81, 3], [79, 1], [77, 2]], 0.56, 0.98], [GM, [[77, 3], [74, 1], [70, 2]], 0.47, 1.02], [C7, [[72, 3], [76, 1], [79, 2]], 0.46, 1.08],

  [BB, [[81, 4], [82, 1], [81, 1]], 0.56], [C_BB, [[79, 3], [77, 1], [76, 2]], 0.54], [AM, [[79, 2], [84, 4]], 0.6, 0.98], [D7, [[82, 2], [81, 2], [78, 2]], 0.64, 0.96],
  [GM, [[79, 2], [82, 2], [86, 2, 82]], 0.74, 0.97], [BBM, [[85, 4, 77], [82, 2]], 0.7, 1.05], [F_A, [[84, 4, 77], [81, 2]], 0.58, 1.03], [SUS, [[79, 3], [77, 1], [74, 2]], 0.45, 1.14],

  [F, [[76, 3, 67], [77, 1], [81, 2, 72]], 0.5, 1.03], [DM, [[79, 2], [77, 1, 69], [76, 1], [72, 2]], 0.5], [BB, [[74, 2, 65], [77, 1], [81, 1], [84, 2, 74]], 0.58, 0.98], [BBM, [[82, 4, 73], [79, 2]], 0.56, 1.04],
  [F_A, [[81, 3, 72], [79, 1], [76, 2]], 0.54], [D7, [[78, 4, 72], [81, 2]], 0.58, 0.98], [GM, [[82, 3, 74], [81, 1], [77, 2]], 0.58, 1.02], [SUS, [[79, 2], [74, 2], [76, 2, 70]], 0.48, 1.12],

  [DM, [[77, 4, 69], [81, 2]], 0.46, 1.06], [BBM, [[79, 3], [77, 1], [73, 2]], 0.42, 1.12], [F, [[72, 3], [77, 1], [79, 2]], 0.38, 1.22],
  [[41, 48, 57, 60, 64], [[81, 4], [84, 2], [88, 6]], 0.34, 1.4],
];
const EIGHTH = 0.33;

interface Strike { at: number; pitch: number; hold: number; force: number }
function score() {
  const all: Strike[] = [];
  let at = 0;
  for (const [left, tune, force, slow = 1] of BARS) {
    const beat = EIGHTH * slow;
    const bar = beat * Math.max(6, tune.reduce((sum, [, n]) => sum + n, 0));
    left.forEach((pitch, i) => all.push({ at: at + i * beat, pitch, hold: bar - i * beat + 0.08, force: force * (i ? 0.52 + (i % 2) * 0.05 : 0.76) }));
    let from = at;
    for (const [pitch, n, under] of tune) {
      const long = n * beat;
      // The singing hand lands a hair behind the bass.
      if (pitch) all.push({ at: from + 0.018, pitch, hold: long + 0.22, force: force * (0.98 + (pitch - 76) * 0.012 + (n > 2 ? 0.06 : 0)) });
      if (under) all.push({ at: from + 0.006, pitch: under, hold: long + 0.1, force: force * 0.6 });
      from += long;
    }
    at += bar;
  }
  return { all: all.sort((a, b) => a.at - b.at), long: at + 1.5 };
}

const RATE = 22050;
const PARTIALS = [1, 0.42, 0.2, 0.13, 0.07, 0.045, 0.025, 0.016];
const strings = new Map<number, AudioBuffer>();
function tone(audio: AudioContext, pitch: number) {
  const known = strings.get(pitch);
  if (known) return known;
  const freq = 440 * 2 ** ((pitch - 69) / 12);
  const life = 0.85 * 2 ** ((60 - pitch) / 22);
  const size = Math.round(RATE * Math.min(6, 1.6 + life * 3));
  const buffer = audio.createBuffer(1, size, RATE);
  const data = buffer.getChannelData(0);
  PARTIALS.forEach((loud, i) => {
    const n = i + 1;
    const hz = freq * n * Math.sqrt(1 + 0.0003 * n * n);
    if (hz > 9000) return;
    for (const [share, off, stay] of [[0.72, 1, 1], [0.28, 1.0007, 3.2]]) {
      const w = (2 * Math.PI * hz * off) / RATE;
      const r = Math.exp(-(1 + i * 0.4) / (life * stay * RATE));
      const [a, b] = [2 * r * Math.cos(w), r * r];
      let last = 0;
      let now = loud * share * r * Math.sin(w);
      for (let k = 1; k < size; k++) { data[k] += now; const next = a * now - b * last; last = now; now = next; }
    }
  });
  let felt = 0;
  for (let k = 0; k < RATE * 0.05; k++) { felt += (Math.random() * 2 - 1 - felt) * 0.12; data[k] += felt * 0.22 * Math.exp(-k / (RATE * 0.012)); }
  const soft = RATE * 0.007;
  for (let k = 0; k < soft; k++) data[k] *= 0.5 - 0.5 * Math.cos((Math.PI * k) / soft);
  for (let k = 0, end = RATE * 0.4; k < end; k++) data[size - 1 - k] *= k / end;
  strings.set(pitch, buffer);
  return buffer;
}

let room: GainNode | null = null;
function hall(audio: AudioContext, out: AudioNode) {
  if (room) return room;
  room = audio.createGain();
  const echo = audio.createConvolver();
  const wet = audio.createGain();
  const size = Math.round(audio.sampleRate * 1.5);
  const tail = audio.createBuffer(2, size, audio.sampleRate);
  for (const side of [0, 1]) {
    const data = tail.getChannelData(side);
    let dull = 0;
    for (let k = Math.round(audio.sampleRate * 0.012); k < size; k++) {
      const t = k / size;
      dull += (Math.random() * 2 - 1 - dull) * (0.32 - 0.24 * t);
      data[k] = dull * Math.exp(-5 * t) * (1 - t);
    }
  }
  echo.buffer = tail;
  wet.gain.value = 0.5;
  room.connect(out);
  room.connect(echo).connect(wet).connect(out);
  return room;
}

function strike(audio: AudioContext, to: AudioNode, { pitch, hold, force }: Strike, at: number) {
  const source = audio.createBufferSource();
  const felt = audio.createBiquadFilter();
  const gain = audio.createGain();
  const near = Math.round(pitch / 3) * 3;
  source.buffer = tone(audio, near);
  source.playbackRate.value = 2 ** ((pitch - near) / 12);
  felt.frequency.value = 350 + 440 * 2 ** ((pitch - 69) / 12) + 3400 * force ** 2;
  felt.Q.value = 0;
  gain.gain.setValueAtTime(0.5 * force ** 1.4, at);
  gain.gain.setTargetAtTime(0, at + hold, 0.16);
  source.connect(felt).connect(gain).connect(to);
  source.start(at);
  source.stop(at + hold + 0.9);
}

let hands: { timer: number; audio: AudioContext; bus: GainNode; record: boolean } | null = null;
export const pianoPlaying = () => Boolean(hands);

export function stopPiano(resume = true) {
  if (!hands) return;
  const { timer, audio, bus, record } = hands;
  hands = null;
  clearInterval(timer);
  bus.gain.setTargetAtTime(0, audio.currentTime, 0.3);
  setTimeout(() => bus.disconnect(), 2500);
  if (record && resume && soundOn()) toggleTune();
}

export function togglePiano() {
  if (hands) { stopPiano(); return; }
  wake();
  const d = desk();
  if (!d) return;
  const { audio, out } = d;
  const record = playing();
  stopTune();
  const bus = audio.createGain();
  bus.connect(hall(audio, out));
  const { all, long } = score();
  let next = 0;
  let start = -1e9;
  const timer = window.setInterval(() => {
    if (audio.state !== 'running' || document.hidden) return;
    const now = audio.currentTime;
    if (next === all.length) { if (now > start + long) stopPiano(); return; }
    if (start + all[next].at < now) start = now + 0.12 - all[next].at;
    for (; next < all.length && start + all[next].at < now + 0.4; next++) strike(audio, bus, all[next], start + all[next].at);
  }, 90);
  hands = { timer, audio, bus, record };
}
