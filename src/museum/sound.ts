import { stopPiano } from './piano';

type Name = 'step' | 'dig' | 'plant' | 'water' | 'fill' | 'pick' | 'coin' | 'cook' | 'door' | 'soft' | 'page' | 'flush' | 'gurgle' | 'burp' | 'splash' | 'no' | 'morning' | 'eat' | 'fly' | 'teleport' | 'secret' | 'gold' | 'jackpot' | 'hire' | 'grand';

const KEY = 'ashleymc-sound';
let audio: AudioContext | null = null;
let out: GainNode;
let hiss: AudioBuffer;
let on = true;
try { on = localStorage.getItem(KEY) !== 'off'; } catch { /* private browsing */ }

// Without this an iPhone on silent plays nothing.
function overSilent() {
  const { audioSession } = navigator as Navigator & { audioSession?: { type: string } };
  if (audioSession) audioSession.type = on ? 'playback' : 'ambient';
}

export const soundOn = () => on;
export function setSound(next: boolean) {
  on = next;
  try { localStorage.setItem(KEY, on ? 'on' : 'off'); } catch { /* private browsing */ }
  if (audio) out.gain.value = on ? 0.5 : 0;
  overSilent();
  if (!on) stopPiano();
}

export function wake() {
  if (!audio) {
    overSilent();
    try { audio = new AudioContext(); } catch { return; }
    document.addEventListener('visibilitychange', () => { if (document.hidden) audio?.suspend(); else wake(); });
    out = audio.createGain();
    out.gain.value = on ? 0.5 : 0;
    out.connect(audio.destination);
    hiss = audio.createBuffer(1, audio.sampleRate, audio.sampleRate);
    const data = hiss.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  // An iPhone calls it interrupted, not suspended.
  if (audio.state !== 'running') audio.resume().catch(() => {});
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
  gurgle: () => { for (let i = 0; i < 6; i++) note(110 + Math.random() * 90, i * 0.11, 0.12, 0.14, 'sine', 1.7); },
  burp: () => { note(95, 0, 0.5, 0.2, 'sawtooth', 0.6); noise(260, 0, 0.6, 0.3, 0.7); for (let i = 0; i < 12; i++) noise(500 + Math.random() * 500, 0.1 + i * 0.13, 0.08, 0.14, 2); },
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
  if (name === 'no') dispatchEvent(new Event('refused'));
  if (!audio || !on || audio.state !== 'running') return;
  SOUNDS[name]();
}

let bus: DynamicsCompressorNode | null = null;
export function desk() {
  if (!audio || !on || audio.state !== 'running') return null;
  if (!bus) {
    bus = audio.createDynamicsCompressor();
    const lift = audio.createGain();
    lift.gain.value = 1.6;
    bus.connect(lift).connect(out);
  }
  return { audio, to: bus, out };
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

export function tock() {
  if (audio && on && audio.state === 'running') { note(980, 0, 0.04, 0.09, 'square'); noise(2400, 0, 0.03, 0.12); }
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
  stopPiano(false);
  const key = (step: number) => 261.6 * 2 ** (step / 12);
  song = window.setInterval(() => {
    if (!audio || audio.state !== 'running' || document.hidden) return;
    if (Math.random() > 0.18) note(key(TUNE[beat % 16] + 12), 0, 0.7, 0.05, 'sine');
    if (beat % 4 === 0) for (const step of [[0, 4], [-3, 0], [5, 9], [-5, 2]][Math.floor(beat / 4) % 4]) note(key(step - 12), 0, 1.7, 0.045);
    beat++;
  }, 430);
}

// The record's cheerful sister: same key, same two voices. A null is a rest.
const _ = null;
const [C, FA, GE] = [[0, 4, 7], [5, 9, 12], [7, 11, 14]];
const CAFE: [number[], (number | null)[]][] = [
  [C, [4, _, 7, _, 12, _, 7, 9]], [FA, [9, _, 12, _, 9, 7, 5, _]], [C, [4, _, 7, _, 12, _, 14, 12]], [GE, [14, _, 11, _, 7, _, _, _]],
  [C, [4, _, 7, _, 12, _, 7, 9]], [FA, [9, _, 12, _, 14, _, 12, _]], [GE, [11, _, 14, _, 11, 9, 7, _]], [C, [12, _, _, 7, 12, _, _, _]],
  [FA, [17, _, 16, 14, 12, _, 9, _]], [C, [16, _, 14, 12, 7, _, _, _]], [FA, [9, _, 12, _, 17, _, 16, 14]], [GE, [14, _, _, 11, 14, _, _, _]],
  [FA, [17, _, 16, 14, 12, _, 9, _]], [C, [16, _, 14, 12, 7, _, 12, _]], [GE, [11, 12, 14, _, 11, _, 7, _]], [C, [12, _, 16, _, 12, _, _, _]],
];
const SIP = 0.23;
let band: { timer: number; bus: GainNode; record: boolean } | null = null;

export function cafeMusic(want: boolean) {
  stopPiano();
  if (!want) {
    if (!band || !audio) return;
    clearInterval(band.timer);
    band.bus.gain.setTargetAtTime(0, audio.currentTime, 0.2);
    const { record } = band;
    band = null;
    if (record && on) toggleTune();
    return;
  }
  if (band) return;
  wake();
  if (!audio) return;
  const record = playing();
  stopTune();
  const bus = audio.createGain();
  bus.gain.value = 1.15;
  bus.connect(out);
  const key = (step: number) => 261.6 * 2 ** (step / 12);
  let step = 0;
  let due = 0;
  const strike = (at: number) => {
    const s = step % 8;
    const [chord, tune] = CAFE[Math.floor(step / 8) % CAFE.length];
    const n = tune[s];
    if (n !== null) note(key(n + 12), at, 0.6, 0.05, 'sine', 1, bus);
    if (s === 0) note(key(chord[0] - 12), at, 0.7, 0.06, 'triangle', 1, bus);
    if (s === 4) note(key(chord[2] - 24), at, 0.7, 0.06, 'triangle', 1, bus);
    if (s % 4 === 2) for (const mid of chord) note(key(mid), at, 0.28, 0.016, 'triangle', 1, bus);
    // Now and then a cup meets its saucer.
    if (step % 64 === 62) { note(2960, at, 0.09, 0.008, 'sine', 1, bus); note(3730, at + 0.05, 0.14, 0.006, 'sine', 1, bus); }
  };
  const timer = window.setInterval(() => {
    if (!audio || audio.state !== 'running' || document.hidden) return;
    const now = audio.currentTime;
    if (due < now) due = now + 0.06;
    for (; due < now + 0.3; step++, due += SIP) strike(due - now);
  }, 60);
  band = { timer, bus, record };
}
