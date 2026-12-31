import song from './piano.mp3?url';
import { desk, playing, soundOn, stopTune, toggleTune, wake } from './sound';

interface Hands { volume: GainNode; record: boolean; source?: AudioBufferSourceNode }
let hands: Hands | null = null;
export const pianoPlaying = () => Boolean(hands);

// Unpacked at the rate it was saved at, which takes half the memory of the speakers' own rate.
const unpack = async () => new OfflineAudioContext(2, 1, 24000).decodeAudioData(await (await fetch(song)).arrayBuffer());

export function stopPiano(resume = true) {
  if (!hands) return;
  const { volume, record, source } = hands;
  hands = null;
  const { currentTime } = volume.context;
  volume.gain.setTargetAtTime(0, currentTime, 0.3);
  source?.stop(currentTime + 2);
  if (record && resume && soundOn()) toggleTune();
}

export function togglePiano() {
  if (hands) { stopPiano(); return; }
  wake();
  const d = desk();
  if (!d) return;
  const record = playing();
  stopTune();
  const volume = d.audio.createGain();
  volume.connect(d.out);
  const mine: Hands = { volume, record };
  hands = mine;
  const over = () => { if (hands === mine) stopPiano(); };
  unpack().then((buffer) => {
    if (hands !== mine) return;
    mine.source = d.audio.createBufferSource();
    mine.source.buffer = buffer;
    mine.source.onended = over;
    mine.source.connect(volume);
    mine.source.start();
  }).catch(over);
}
