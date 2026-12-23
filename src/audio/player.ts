// Sound in the browser (Android uses player.native.ts). Web Audio starts without delay and
// can play the same sound twice at once. Browsers allow it only after the first touch or key.
import { Asset } from 'expo-asset';
import { SoundId, SOUNDS } from './sounds';

// A sound that could not start in time is dropped, so it never plays at the wrong moment.
const TOO_LATE_MS = 400;

const w = globalThis as any;
let context: any = null;
let master: any = null;
let volume = 1;
const files: Partial<Record<SoundId, Promise<ArrayBuffer | null>>> = {};
const buffers: Partial<Record<SoundId, Promise<any>>> = {};

const wake = () => {
  if (!context) {
    const Context = w.AudioContext ?? w.webkitAudioContext;
    if (!Context) return;
    context = new Context();
    master = context.createGain();
    master.gain.value = volume;
    master.connect(context.destination);
    for (const id of Object.keys(files) as SoundId[]) {
      buffers[id] = files[id]!.then(file => file && context.decodeAudioData(file)).catch(() => null);
    }
  }
  // iPhones stop the sound after a phone call or a visit to another app.
  if (context.state !== 'running') context.resume().catch(() => {});
};

/** Downloads the sounds and waits, silently, for the first touch or key. */
export function prepareSounds() {
  if (!w.document || files.click) return;
  for (const id of Object.keys(SOUNDS) as SoundId[]) {
    files[id] = fetch(Asset.fromModule(SOUNDS[id]).uri).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null);
  }
  for (const event of ['pointerdown', 'touchend', 'keydown']) w.addEventListener(event, wake, { capture: true, passive: true });
}

/** 0 is silent, 1 is full. */
export function setVolume(next: number) {
  volume = next;
  if (master) master.gain.value = next;
}

export async function playSound(id: SoundId, loudness = 1, delayMs = 0) {
  if (!context || volume === 0) return;
  const asked = Date.now();
  const buffer = await buffers[id];
  const late = Date.now() - asked;
  if (!buffer || late > TOO_LATE_MS + delayMs) return;
  const source = context.createBufferSource();
  const gain = context.createGain();
  gain.gain.value = loudness;
  source.buffer = buffer;
  source.connect(gain).connect(master);
  source.start(context.currentTime + Math.max(0, delayMs - late) / 1000);
}
