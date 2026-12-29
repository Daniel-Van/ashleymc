type Name = 'step' | 'dig' | 'plant' | 'water' | 'fill' | 'pick' | 'coin' | 'cook' | 'door' | 'soft' | 'page' | 'flush' | 'splash' | 'no' | 'morning' | 'eat' | 'fly' | 'teleport' | 'secret' | 'gold' | 'jackpot' | 'hire' | 'grand';

const KEY = 'ashleymc-sound';
let audio: AudioContext | null = null;
let out: GainNode;
let hiss: AudioBuffer;
let on = true;
try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* private browsing */ }

export const soundOn = () => on;
export function setSound(next: boolean) {
  on = next;
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private browsing */ }
  if (audio) out.gain.value = on ? 0.5 : 0;
}

export function wake() {
  if (!audio) {
    try { audio = new AudioContext(); } catch { return; }
    out = audio.createGain();
    out.gain.value = on ? 0.5 : 0;
    out.connect(audio.destination);
    hiss = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  if (audio.state === 'suspended') audio.resume();
}

function note(freq: number, at = 0, long = 0.12, loud = 0.16, shape: OscillatorType = 'triangle', slide = 1, to = out) {
  const t = audio!.currentTime + at;
  const osc = audio!.createOscillator();
  const gain = audio!.createGain();
  osc.type = shape;
  osc.frequency.setValueAtTime(freq, t);
  if (slide !== 1) osc.frequency.exponentialRampToValueAtTime(freq * slide, t + long);
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.exponentialRampToValueAtTime(loud, t + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + long);
  osc.connect(gain).connect(to);
  osc.start(t);
  osc.stop(t + long + 0.02);
}

function noise(freq: number, at = 0, long = 0.08, loud = 0.12, q = 1, to = out) {
  const t = audio!.currentTime + at;
  const source = audio!.createBufferSource();
  const filter = audio!.createBiquadFilter();
  const gain = audio!.createGain();
  source.buffer = hiss;
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = q;
  gain.gain.setValueAtTime(loud, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + long);
  source.connect(filter).connect(gain).connect(to);
  source.start(t, Math.random() * 0.5, long + 0.02);
}

const SOUNDS: Record<Name, () => void> = {
  step: () => noise(500 + Math.random() * 250, 0, 0.045, 0.05),
  dig: () => { noise(320, 0, 0.12, 0.3); note(120, 0, 0.1, 0.16, 'triangle', 0.6); },
  plant: () => { note(420, 0, 0.07, 0.12); note(560, 0.06, 0.08, 0.12); },
  water: () => { for (let i = 0; i < 5; i++) noise(1500 + Math.random() * 900, i * 0.045, 0.08, 0.1, 3); },
  fill: () => { for (let i = 0; i < 6; i++) note(240 + i * 60, i * 0.06, 0.09, 0.1, 'sine', 1.3); },
  pick: () => { note(520, 0, 0.08, 0.15, 'triangle', 1.5); note(880, 0.07, 0.14, 0.13); },
  coin: () => { note(988, 0, 0.07, 0.12, 'square'); note(1319, 0.07, 0.2, 0.1, 'square'); },
  cook: () => { for (let i = 0; i < 7; i++) noise(2600, i * 0.07, 0.09, 0.08, 2); [523, 659, 784].forEach((f, i) => note(f, 0.5 + i * 0.09, 0.2)); },
  door: () => { note(200, 0, 0.12, 0.12, 'triangle', 1.4); noise(400, 0.05, 0.12, 0.1); },
  soft: () => note(660, 0, 0.09, 0.09, 'sine', 1.2),
  page: () => noise(3000, 0, 0.16, 0.1, 0.6),
  flush: () => { noise(700, 0, 0.9, 0.22, 0.7); note(300, 0, 0.8, 0.06, 'sine', 0.4); },
  splash: () => { noise(1200, 0, 0.35, 0.2, 0.8); note(300, 0.05, 0.2, 0.1, 'sine', 2); },
  no: () => { note(220, 0, 0.09, 0.12); note(180, 0.1, 0.12, 0.12); },
  morning: () => [392, 523, 587, 784].forEach((f, i) => note(f, i * 0.16, 0.4, 0.12)),
  fly: () => { note(330, 0, 0.4, 0.1, 'sine', 2.4); for (let i = 0; i < 4; i++) noise(900, i * 0.09, 0.08, 0.1); },
  teleport: () => [523, 784, 1047, 1568].forEach((f, i) => note(f, i * 0.05, 0.25, 0.1, 'sine')),
  secret: () => [659, 784, 988, 1319].forEach((f, i) => note(f, i * 0.09, 0.3, 0.12)),
  gold: () => { [784, 988, 1175, 1568].forEach((f, i) => note(f, i * 0.07, 0.35, 0.1)); for (let i = 0; i < 14; i++) note(1700 + Math.random() * 1300, 0.25 + i * 0.05, 0.09, 0.045, 'square'); },
  jackpot: () => { [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach((f, i) => { note(f, i * 0.1, 0.4, 0.1); note(f / 2, i * 0.1, 0.4, 0.07); }); for (let i = 0; i < 34; i++) note(1600 + Math.random() * 1600, 0.3 + i * 0.05, 0.09, 0.04, 'square'); },
  hire: () => { for (const at of [0, 0.16]) note(190, at, 0.1, 0.16, 'square', 1.7); note(784, 0.36, 0.25, 0.12); },
  grand: () => { note(110, 0, 0.5, 0.1, 'triangle', 1.5); noise(500, 0, 0.5, 0.08, 0.6); [262, 330, 392, 523, 659, 784, 1047].forEach((f, i) => { note(f, 0.12 + i * 0.075, 1.3 - i * 0.08, 0.09); note(f * 2, 0.16 + i * 0.075, 0.5, 0.03, 'sine'); }); for (let i = 0; i < 16; i++) note(1800 + Math.random() * 1500, 0.65 + i * 0.07, 0.12, 0.025, 'sine'); },
  eat: () => { for (let i = 0; i < 3; i++) noise(900, i * 0.12, 0.06, 0.2); note(784, 0.4, 0.2, 0.12); },
};

export function play(name: Name) {
  if (!audio || !on || audio.state !== 'running') return;
  SOUNDS[name]();
}

const CLIMB = [0, 2, 4, 7, 9, 12, 14, 16, 19, 21, 24, 26];
export function climb(step: number, streak: number, big: boolean) {
  if (!audio || !on || audio.state !== 'running') return;
  const up = 2 ** (Math.min(Math.max(streak, 1) - 1, 12) / 12);
  const f = 330 * up * 2 ** (CLIMB[Math.min(step, 11)] / 12);
  const loud = 0.035 + step * 0.006;
  note(f, 0, 0.16, loud * 1.4);
  if (!big) return;
  note(f * 2, 0.03, 0.1, loud * 0.4, 'square');
  noise(700 + step * 330, 0, 0.1, 0.02 + step * 0.006, 0.8);
  if (step % 2 === 0) note(70 + step * 4, 0, 0.12, 0.16, 'sine', 0.7);
}

export function prize(streak: number, all: boolean) {
  if (!audio || !on || audio.state !== 'running') return;
  const up = 2 ** (Math.min(streak - 1, 12) / 12);
  note(90, 0, 0.35, 0.25, 'sine', 0.5);
  [523, 659, 784, 1047].forEach((f, i) => { note(f * up, i * 0.065, 0.45, 0.1); note(f * up * 2, i * 0.065, 0.2, 0.025, 'square'); });
  for (let i = 0; i < 20; i++) note((1500 + i * 45 + Math.random() * 500) * up, 0.28 + i * 0.045, 0.09, 0.035, 'square');
  note(2093 * up, 1.2, 0.7, 0.07, 'sine');
  if (all) play('jackpot');
}

export function chime(step: number) {
  if (audio && on && audio.state === 'running') note([523, 587, 659, 784, 880, 1047, 1175, 1319, 1568][step % 9], 0, 0.3, 0.1);
}

const TUNE = [0, 4, 7, 9, 7, 4, 2, 4, 5, 9, 12, 9, 7, 4, 2, -3];
let song = 0;
let beat = 0;
export const playing = () => Boolean(song);
export function stopTune() { clearInterval(song); song = 0; }
export function toggleTune() {
  if (song) { stopTune(); return; }
  const key = (step: number) => 261.6 * 2 ** (step / 12);
  song = window.setInterval(() => {
    if (!audio || audio.state !== 'running' || document.hidden) return;
    if (Math.random() > 0.18) note(key(TUNE[beat % 16] + 12), 0, 0.7, 0.05, 'sine');
    if (beat % 4 === 0) for (const step of [[0, 4], [-3, 0], [5, 9], [-5, 2]][Math.floor(beat / 4) % 4]) note(key(step - 12), 0, 1.7, 0.045);
    beat++;
  }, 430);
}

// Note numbers where 69 is the A at 440 Hz. A chord is bass, second bass, middle, top. A tune note is [step, note].
const [G, EM, C, D, AM] = [[43, 50, 55, 59], [40, 47, 55, 59], [48, 52, 55, 62], [50, 54, 57, 62], [45, 52, 57, 60]];
const PICK = [0, 2, 3, 2, 1, 2, 3, 2];
const CAFE: [number[], [number, number][]][] = [
  [G, [[0, 74], [4, 71]]], [EM, [[0, 67], [4, 71]]], [C, [[0, 76], [4, 74]]], [D, [[0, 69]]],
  [G, [[0, 74], [4, 71], [6, 74]]], [EM, [[0, 79]]], [C, [[0, 76], [4, 74], [6, 71]]], [D, [[0, 69]]],
  [EM, [[0, 71], [2, 74], [4, 79]]], [C, [[0, 76], [4, 74]]], [G, [[0, 71], [4, 74]]], [D, [[0, 69], [4, 74]]],
  [AM, [[0, 72], [4, 76]]], [C, [[0, 74], [4, 67]]], [G, [[0, 71]]], [G, []],
];
const STEP = 60 / 76 / 2;
let band: { timer: number; bus: GainNode } | null = null;

const strings = new Map<number, { buffer: AudioBuffer; rate: number }>();
// A burst of noise going round a short loop, losing its edge each time, sounds like a plucked nylon string.
function string(n: number) {
  const known = strings.get(n);
  if (known) return known;
  const rate = audio!.sampleRate;
  const freq = 440 * 2 ** ((n - 69) / 12);
  const size = Math.round(rate / freq - 0.5);
  const buffer = audio!.createBuffer(1, Math.round(rate * 2.8), rate);
  const data = buffer.getChannelData(0);
  const edge = Math.min(0.26, 0.07 + (n - 40) * 0.009);
  let soft = 0;
  for (let i = 0; i < size; i++) data[i] = soft += (Math.random() * 2 - 1 - soft) * edge;
  const mean = data.subarray(0, size).reduce((sum, v) => sum + v, 0) / size;
  let peak = 0;
  for (let i = 0; i < size; i++) { data[i] -= mean; peak = Math.max(peak, Math.abs(data[i])); }
  for (let i = 0; i < size; i++) data[i] /= peak;
  for (let i = size; i < data.length; i++) data[i] = (data[i - size] + data[Math.max(0, i - size - 1)]) * 0.4985;
  const made = { buffer, rate: freq / (rate / (size + 0.5)) };
  strings.set(n, made);
  return made;
}

function pluck(n: number, at: number, loud: number, to: GainNode) {
  const t = audio!.currentTime + at;
  const source = audio!.createBufferSource();
  const gain = audio!.createGain();
  const { buffer, rate } = string(n);
  source.buffer = buffer;
  source.playbackRate.value = rate;
  gain.gain.setValueAtTime(0.0001, t);
  gain.gain.linearRampToValueAtTime(loud, t + 0.006);
  gain.gain.setTargetAtTime(0, t + 1.4, 0.4);
  source.connect(gain).connect(to);
  source.start(t);
}

function hum(n: number, at: number, long: number, loud: number, to: GainNode) {
  const t = audio!.currentTime + at;
  const osc = audio!.createOscillator();
  const gain = audio!.createGain();
  osc.frequency.value = 440 * 2 ** ((n - 69) / 12);
  gain.gain.setValueAtTime(0, t);
  gain.gain.linearRampToValueAtTime(loud, t + long * 0.4);
  gain.gain.linearRampToValueAtTime(0, t + long);
  osc.connect(gain).connect(to);
  osc.start(t);
  osc.stop(t + long);
}

function parlour() {
  const [bus, warm, room, wet] = [audio!.createGain(), audio!.createBiquadFilter(), audio!.createConvolver(), audio!.createGain()];
  const echo = audio!.createBuffer(2, audio!.sampleRate * 1.8, audio!.sampleRate);
  for (const side of [0, 1]) { const data = echo.getChannelData(side); for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / data.length) ** 3.5; }
  room.buffer = echo;
  warm.type = 'lowpass';
  warm.frequency.value = 2300;
  warm.Q.value = 0.3;
  wet.gain.value = 0.35;
  bus.gain.setValueAtTime(0.0001, audio!.currentTime);
  bus.gain.linearRampToValueAtTime(1.5, audio!.currentTime + 1.2);
  bus.connect(warm).connect(out);
  warm.connect(room).connect(wet).connect(out);
  return bus;
}

export function cafeMusic(want: boolean) {
  if (!want) {
    if (!band || !audio) return;
    clearInterval(band.timer);
    band.bus.gain.cancelScheduledValues(audio.currentTime);
    band.bus.gain.setTargetAtTime(0, audio.currentTime, 0.25);
    band = null;
    return;
  }
  if (band) return;
  wake();
  if (!audio) return;
  stopTune();
  const bus = parlour();
  let step = 0;
  let due = 0;
  const bell = (n: number, at: number) => {
    const freq = 440 * 2 ** ((n - 69) / 12);
    note(freq, at, 1.9, 0.07, 'sine', 1, bus);
    note(freq * 2, at, 0.7, 0.012, 'sine', 1, bus);
  };
  const strike = (at: number) => {
    const s = step % 8;
    const bar = Math.floor(step / 8) % CAFE.length;
    const lap = Math.floor(step / 8 / CAFE.length);
    const [chord, tune] = CAFE[bar];
    pluck(chord[PICK[s]], at, (s === 0 ? 0.17 : s === 4 ? 0.13 : 0.1) * (0.9 + Math.random() * 0.2), bus);
    if (s === 0) for (const n of chord.slice(1)) hum(n + 12, at, STEP * 10, 0.013, bus);
    if (lap % 2 && bar < 4) return;
    for (const [on, n] of tune) if (on === s) bell(n, at + 0.01);
  };
  const timer = window.setInterval(() => {
    if (!audio || audio.state !== 'running' || document.hidden) return;
    const now = audio.currentTime;
    if (due < now) due = now + 0.06;
    for (; due < now + 0.3; step++, due += STEP) strike(due - now + Math.random() * 0.01);
  }, 60);
  band = { timer, bus };
}
