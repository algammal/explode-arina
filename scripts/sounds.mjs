// Makes every sound of the game from formulas, so there are no licences to think about.
// Run after changing a sound: npm run sounds
import { mkdir, writeFile } from 'node:fs/promises';

const RATE = 32000;
const OUT = 'assets/sounds';
const TAU = 2 * Math.PI;

// The same "random" noise every time, so an unchanged sound gives an unchanged file.
let seed = 1;
const noise = () => { seed = (seed * 16807) % 2147483647; return (seed / 2147483647) * 2 - 1; };
const note = steps => 440 * 2 ** (steps / 12); // steps away from the A of a tuning fork
const square = x => Math.tanh(4 * Math.sin(x)); // soft square, an old game console without the sharp edges

/** Fades in quickly, then dies away. */
const fall = (t, length, attack = 0.004) => (t < 0 || t > length ? 0 : Math.min(1, t / attack) * (1 - t / length) ** 2);

function render(seconds, sample) {
  const data = new Float32Array(Math.round(seconds * RATE));
  for (let i = 0; i < data.length; i++) data[i] = sample(i / RATE);
  return data;
}
/** A tone whose pitch moves from one frequency to another. */
function sweep(from, to, seconds, shape = Math.sin) {
  let phase = 0;
  return t => { phase += (TAU * from * (to / from) ** Math.min(1, t / seconds)) / RATE; return shape(phase); };
}
/** Noise with the high part taken away; `cut(t)` is the limit in Hz. */
function rumble(cut) {
  let a = 0, b = 0;
  return t => { const k = 1 - Math.exp((-TAU * cut(t)) / RATE); a += k * (noise() - a); b += k * (a - b); return b; };
}
/** Notes one after another: [start, steps, length]. */
const melody = (notes, shape) => t =>
  notes.reduce((sum, [start, steps, length]) => sum + shape(TAU * note(steps) * t) * fall(t - start, length), 0);

const SOUNDS = {
  click: () => { const s = sweep(900, 600, 0.05); return [0.5, render(0.06, t => s(t) * fall(t, 0.06, 0.002))]; },
  place: () => {
    const thud = sweep(260, 90, 0.12), tick = sweep(1500, 700, 0.03);
    return [0.75, render(0.18, t => thud(t) * fall(t, 0.18) + 0.35 * tick(t) * fall(t, 0.04, 0.001))];
  },
  boom: () => {
    const body = sweep(150, 34, 0.45), air = rumble(t => 180 + 5200 * Math.exp(-t * 9)), crack = rumble(() => 7000);
    return [1, render(1.1, t => Math.tanh(1.7 * (0.9 * body(t) * fall(t, 0.7) + 3.2 * air(t) * fall(t, 1.1, 0.002) + 0.8 * crack(t) * fall(t, 0.07, 0.001))))];
  },
  pickup: () => [0.6, render(0.36, melody([[0, 10, 0.12], [0.07, 14, 0.12], [0.14, 19, 0.22]], x => Math.sin(x) + 0.25 * Math.sin(2 * x)))],
  hit: () => {
    const down = sweep(620, 130, 0.25, square), slap = rumble(() => 3500);
    return [0.75, render(0.32, t => 0.7 * down(t) * fall(t, 0.32) + 1.6 * slap(t) * fall(t, 0.08, 0.001))];
  },
  strike: () => { const s = sweep(420, 900, 0.14, square); return [0.55, render(0.2, t => s(t) * fall(t, 0.2))]; },
  tick: () => [0.55, render(0.16, t => (Math.sin(TAU * 660 * t) + 0.3 * Math.sin(TAU * 1320 * t)) * fall(t, 0.16))],
  go: () => [0.7, render(0.5, t => (square(TAU * note(12) * t) + square(TAU * note(7) * t)) * fall(t, 0.5))],
  win: () => [0.7, render(1.25, melody([[0, 3, 0.2], [0.13, 7, 0.2], [0.26, 10, 0.2], [0.39, 15, 0.85], [0.39, 10, 0.85], [0.39, 7, 0.85]], x => 0.8 * square(x) + 0.4 * Math.sin(2 * x)))],
  lose: () => [0.65, render(1.2, melody([[0, 3, 0.3], [0.22, 0, 0.3], [0.44, -4, 0.3], [0.66, -9, 0.54]], x => 0.8 * square(x) + 0.5 * Math.sin(x / 2)))],
};

function wav(data, peak) {
  const loudest = data.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  const file = Buffer.alloc(44 + data.length * 2);
  file.write('RIFF', 0); file.writeUInt32LE(36 + data.length * 2, 4); file.write('WAVEfmt ', 8);
  file.writeUInt32LE(16, 16); file.writeUInt16LE(1, 20); file.writeUInt16LE(1, 22);
  file.writeUInt32LE(RATE, 24); file.writeUInt32LE(RATE * 2, 28); file.writeUInt16LE(2, 32); file.writeUInt16LE(16, 34);
  file.write('data', 36); file.writeUInt32LE(data.length * 2, 40);
  data.forEach((v, i) => file.writeInt16LE(Math.round((v / loudest) * peak * 0.89 * 32767), 44 + i * 2));
  return file;
}

await mkdir(OUT, { recursive: true });
for (const [name, make] of Object.entries(SOUNDS)) {
  const [peak, data] = make();
  await writeFile(`${OUT}/${name}.wav`, wav(data, peak));
  const rms = Math.sqrt(data.reduce((s, v) => s + v * v, 0) / data.length);
  console.log(name.padEnd(7), `${(data.length / RATE).toFixed(2)} s`, `average ${rms.toFixed(2)}`, `last ${Math.abs(data[data.length - 1]).toFixed(4)}`);
}
