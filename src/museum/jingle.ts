import { desk } from './sound';

export function ring(freq: number, at = 0, long = 0.9, loud = 0.09, shape: OscillatorType = 'triangle') {
  const d = desk();
  if (!d) return;
  const t = d.audio.currentTime + at;
  for (const [times, part] of [[1, 1], [3, 0.18]]) {
    const osc = d.audio.createOscillator();
    const gain = d.audio.createGain();
    osc.type = times > 1 ? 'sine' : shape;
    osc.frequency.value = freq * times;
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(loud * part, t + 0.006);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + long / times);
    osc.connect(gain).connect(d.to);
    osc.start(t);
    osc.stop(t + long);
  }
}

let grain: AudioBuffer | null = null;
export function rustle(at: number, long: number, loud: number, freq: number) {
  const d = desk();
  if (!d) return;
  const t = d.audio.currentTime + at;
  if (!grain) {
    grain = d.audio.createBuffer(1, d.audio.sampleRate * 2, d.audio.sampleRate);
    const data = grain.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * (0.5 + 0.5 * Math.random());
  }
  const source = d.audio.createBufferSource();
  const filter = d.audio.createBiquadFilter();
  const gain = d.audio.createGain();
  source.buffer = grain;
  filter.type = 'bandpass';
  filter.frequency.value = freq;
  filter.Q.value = 0.9;
  gain.gain.setValueAtTime(loud, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + long);
  source.connect(filter).connect(gain).connect(d.to);
  source.start(t, Math.random() * 0.5, long);
}

export function thump(at = 0, loud = 0.5) {
  const d = desk();
  if (!d) return;
  const t = d.audio.currentTime + at;
  const osc = d.audio.createOscillator();
  const gain = d.audio.createGain();
  osc.frequency.setValueAtTime(150, t);
  osc.frequency.exponentialRampToValueAtTime(38, t + 0.22);
  gain.gain.setValueAtTime(loud, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.4);
  osc.connect(gain).connect(d.to);
  osc.start(t);
  osc.stop(t + 0.42);
}

function brass(freq: number, at: number, long: number, loud: number) {
  const d = desk();
  if (!d) return;
  const t = d.audio.currentTime + at;
  for (const detune of [-5, 5]) {
    const osc = d.audio.createOscillator();
    const filter = d.audio.createBiquadFilter();
    const gain = d.audio.createGain();
    osc.type = 'sawtooth';
    osc.detune.value = detune;
    osc.frequency.value = freq / 2;
    filter.frequency.setValueAtTime(500, t);
    filter.frequency.linearRampToValueAtTime(2600, t + 0.07);
    filter.frequency.linearRampToValueAtTime(1100, t + long);
    gain.gain.setValueAtTime(0, t);
    gain.gain.linearRampToValueAtTime(loud, t + 0.03);
    gain.gain.setValueAtTime(loud, t + long * 0.7);
    gain.gain.linearRampToValueAtTime(0, t + long);
    osc.connect(filter).connect(gain).connect(d.to);
    osc.start(t);
    osc.stop(t + long + 0.02);
  }
}

export const key = (step: number) => 523.25 * 2 ** (step / 12);
const STEPS = [0, 4, 7, 9, 12, 16, 19, 21];
export const chord = (i: number) => key(STEPS[i % 8]);
export const knock = (at = 0) => { ring(150, at, 0.13, 0.22, 'sine'); rustle(at, 0.05, 0.3, 700); };
export const paper = (at = 0) => rustle(at, 0.13, 0.4, 3600);
// One tooth of the foil giving way. It gets higher and harder along the pack.
export const pop = (k: number) => {
  rustle(0, 0.035, 0.5 + k * 0.25, 3200 + k * 3600);
  rustle(0.012, 0.11, 0.16 + k * 0.12, 6400);
  ring(420 + k * 900, 0, 0.03, 0.05 + k * 0.03, 'square');
  ring(110 + k * 50, 0, 0.06, 0.16, 'sine');
};
export const burst = () => {
  thump(0, 0.95);
  thump(0.05, 0.5);
  rustle(0, 0.5, 0.65, 4800);
  rustle(0, 0.28, 0.5, 900);
  rustle(0.1, 0.9, 0.16, 8200);
  for (let i = 0; i < 10; i++) ring(chord(i) * 2, 0.1 + i * 0.045, 0.9, 0.045);
};
export const ribbit = (at = 0) => { for (let i = 0; i < 5; i++) ring(210 + i * 14, at + i * 0.022, 0.04, 0.05, 'square'); };

export function fanfare(tier: number) {
  const tune: [number, number, number][] = [[7, 0, 0.12], [7, 0.13, 0.12], [7, 0.26, 0.12], [12, 0.4, tier > 4 ? 0.5 : 0.8]];
  if (tier > 4) tune.push([9, 0.95, 0.22], [12, 1.2, 0.22], [16, 1.45, 1.4]);
  for (const [step, at, long] of tune) {
    brass(key(step), at, long, 0.05);
    if (tier > 3) brass(key(step - 5), at, long, 0.035);
    if (tier > 5) brass(key(step - 8), at, long, 0.035);
  }
  for (let i = 0; i < 6 + tier * 4; i++) ring(chord(i) * 2, 0.4 + i * 0.055, 0.5, 0.045);
  if (tier > 4) for (let i = 0; i < 16; i++) {
    const at = 0.4 + i * 0.25;
    thump(at, 0.3);
    rustle(at + 0.125, 0.04, 0.12, 7000);
    if (i % 2) rustle(at, 0.09, 0.22, 1800);
    ring(key([-12, -12, -7, -5][Math.floor(i / 4)]), at + 0.125, 0.18, 0.12);
  }
}
