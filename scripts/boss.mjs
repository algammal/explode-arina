// Granite Boss: a rock head and boots of our own around the robe and scarf in body.png, in all three
// views, standing and walking. Run this and then `npm run sprites` after changing the drawing.
import { readFile, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const DIR = 'src/components/charecters/boss', C = 256, SCALE = 2, CELL = C * SCALE, COLUMNS = 4;
const INK = '#0e0c10', LIGHT = '#b4bac2', STONE = '#8d949d', SHADE = '#646b75', DEEP = '#474d57', COPPER = '#c9793a', EYE = '#ffb52e';
const shape = (d, fill, w = 2.6) => `<path d="${d}" fill="${fill}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round"/>`;
const patch = (d, fill) => `<path d="${d}" fill="${fill}"/>`;
const line = (d, colour = DEEP, w = 1.5) => `<path d="${d}" fill="none" stroke="${colour}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
const stud = (x, y) => `<circle cx="${x}" cy="${y}" r="2.6" fill="#f0b070" stroke="${INK}" stroke-width="1.2"/>`;

// Heads: 0,0 is the middle of the head, y 0 its top; the chin is near y 80.
const heads = {
  down: () => shape('M-24 2 L-6 -2 L16 1 L31 11 L39 29 L38 52 L31 69 L17 80 L-15 81 L-31 70 L-39 51 L-38 27 L-34 13 Z', STONE)
    + patch('M-23 5 L-6 1 L14 4 L4 14 L-18 17 L-33 27 L-31 15 Z', LIGHT) + patch('M37 30 L36 52 L30 67 L17 77 L20 60 L27 47 Z', SHADE)
    // Jaw of three slabs
    + shape('M-29 57 L-12 60 L-11 80 L-16 80 L-30 69 Z', SHADE, 1.8) + shape('M-12 58 L12 58 L13 84 L-12 84 Z', STONE, 1.8) + shape('M12 60 L30 57 L31 68 L17 79 L13 80 Z', DEEP, 1.8)
    + line('M-9 63 L9 63', INK, 2.4) + line('M-6 68 L-4 75 M5 70 L7 78')
    // Eyes deep under a ridge
    + patch('M-30 39 L-6 43 L-8 53 L-26 52 Z', INK) + patch('M30 39 L6 43 L8 53 L26 52 Z', INK)
    + patch('M-25 43 L-10 46.500 L-12 50.500 L-22 49.500 Z', EYE) + patch('M25 43 L10 46.500 L12 50.500 L22 49.500 Z', EYE)
    + shape('M-34 32 L-5 39 L0 37 L5 39 L34 32 L33 40 L7 46 L0 43 L-7 46 L-33 40 Z', LIGHT, 2) + shape('M-5 45 L5 45 L7 56 L-7 56 Z', SHADE, 1.6)
    // Copper band
    + shape('M-38 20 L-14 24 L14 24 L38 20 L38.500 31 L14 35 L-14 35 L-38.500 31 Z', COPPER, 2.2) + line('M-35 23.500 L-14 27 L14 27 L34 23.500', '#f0b070', 1.4)
    + stud(-26, 28) + stud(0, 30) + stud(26, 28) + line('M12 3 L8 9 L13 14 L10 20', INK, 1.600) + line('M-33 47 L-28 55') + line('M32 45 L27 50 L30 56', INK, 1.3),
  up: () => shape('M-24 2 L-6 -2 L16 1 L31 11 L39 29 L38 52 L31 66 L17 74 L-15 75 L-31 67 L-39 51 L-38 27 L-34 13 Z', STONE)
    + patch('M-23 5 L-6 1 L14 4 L4 14 L-18 17 L-33 27 L-31 15 Z', LIGHT) + patch('M37 30 L36 52 L30 65 L15 72 L20 58 L27 47 Z', SHADE)
    + shape('M-38 20 L-14 24 L14 24 L38 20 L38.500 31 L14 35 L-14 35 L-38.500 31 Z', COPPER, 2.2) + line('M-35 23.500 L-14 27 L14 27 L34 23.500', '#f0b070', 1.4)
    + stud(-26, 28) + stud(0, 30) + stud(26, 28) + line('M-10 37 L-15 46 L-8 53 L-12 63', INK, 1.700) + line('M-15 46 L-23 49', INK, 1.4)
    + line('M14 42 L20 47 L17 55') + line('M4 60 L12 63') + line('M-10 2 L-6 9 L-11 15'),
  right: () => shape('M-26 6 L-8 -2 L14 0 L27 10 L32 24 L33 38 L38 50 L33 56 L35 66 L30 78 L12 83 L-6 76 L-24 66 L-35 50 L-36 28 Z', STONE)
    + patch('M-24 9 L-8 1 L12 3 L2 13 L-16 18 L-31 32 L-33 28 Z', LIGHT) + patch('M-34 40 L-24 48 L-8 60 L-5 74 L-23 64 L-33 50 Z', SHADE)
    + shape('M-6 58 L10 59 L11 82 L-6 76 Z', SHADE, 1.8) + shape('M10 57 L34 58 L34 66 L30 80 L11 84 Z', STONE, 1.8) + line('M18 64 L34 64', INK, 2.4) + line('M16 69 L18 76')
    + patch('M8 41 L29 40 L29 51 L12 51 Z', INK) + patch('M14 45 L28 43.500 L27 48.500 L16 49 Z', EYE)
    + shape('M4 38 L20 41 L33 33 L36 40 L22 47 L4 44 Z', LIGHT, 2)
    + shape('M-36 24 L-14 27 L12 26 L31 19 L33 30 L13 37 L-14 38 L-36 35 Z', COPPER, 2.2) + line('M-33 27.500 L-14 30 L12 29 L29 23', '#f0b070', 1.4)
    + stud(-25, 31) + stud(-2, 32.500) + stud(21, 28) + line('M-14 40 L-19 48 L-12 54 L-16 62', INK, 1.600) + line('M4 2 L0 9 L6 15'),
};
const bootFront = (x, y, back) => `<g transform="translate(${x} ${y})">${shape('M-7 -30 L7 -30 L8 -12 L11 -4 L9 3 L-9 3 L-11 -4 L-8 -12 Z', back ? '#3a3038' : '#4a3c40')}${back ? line('M-8 -5 L8 -5', '#6a565a') : patch('M-6 -8 L6 -8 L8 -3 L-8 -3 Z', '#78626a')}${line('M-8 -13 L8 -13', COPPER, 2.4)}</g>`;
const bootSide = (x, y, turn, far) => `<g transform="translate(${x} ${y}) rotate(${turn} 0 -20)">${shape('M-7 -32 L7 -32 L7 -11 L19 -6 L20 3 L-9 3 L-9 -8 Z', far ? '#30272e' : '#4a3c40')}${far ? '' : patch('M6 -9 L16 -5 L15 -2 L4 -3 Z', '#78626a')}${line('M-7 -13 L7 -13', far ? '#8a5228' : COPPER, 2.4)}</g>`;

const FLOOR = 222;
/** One picture: view, which robe, and where the feet are. `turn` runs from 0 to 2 pi over a walk. */
function draw(view, robe, { turn = null, up = 0, nod = 0 }) {
  const s = turn === null ? 0 : Math.sin(turn), c = turn === null ? 0 : Math.cos(turn), row = { down: 0, up: 1, right: 2 }[view];
  let feet;
  if (view === 'right') {
    // One foot slides back on the floor while the other swings forward in the air.
    const foot = (swing, lift, far) => bootSide(124 + 21 * swing, FLOOR - 9 * lift, turn === null ? 0 : -14 * swing + 10 * lift, far);
    feet = turn === null ? bootSide(132, FLOOR - 2, 0, true) + bootSide(118, FLOOR, 0, false) : foot(-c, Math.max(0, -s), true) + foot(c, Math.max(0, s), false);
  } else {
    const back = view === 'up', a = Math.max(0, s), b = Math.max(0, -s);
    feet = [[112, a], [144, b]].map(([x, lift]) => bootFront(x + (128 - x) * lift * .25, FLOOR - 11 * lift, back)).join('');
  }
  const neck = patch(view === 'right' ? 'M108 96 L146 96 L144 128 L112 126 Z' : 'M106 98 L150 98 L142 130 L114 130 Z', '#1b1922');
  const lean = view === 'right' ? 0 : s * 1.5;
  const layer = inner => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${CELL}" height="${CELL}" viewBox="0 0 ${C} ${C}">${inner}</svg>`);
  const head = `<g transform="translate(${(view === 'right' ? 131 : 128) + lean} ${(view === 'down' ? 34 : 32) - up + nod})">${heads[view]()}</g>`;
  return { feet: layer(neck + feet), head: layer(head), robe: robes[row][robe], up, lean };
}

const body = await readFile(`${DIR}/body.png`);
const robes = await Promise.all([0, 1, 2].map(row => Promise.all([0, 1, 2, 3].map(k =>
  sharp(body).extract({ left: k * C, top: row * C, width: C, height: C }).resize(CELL, CELL, { kernel: 'lanczos3' }).png().toBuffer()))));
async function picture(view, robe, pose) {
  const { feet, head, robe: cloth, up, lean } = draw(view, robe, pose);
  const room = 16; // so a robe moved by a pixel or two still fits
  const moved = await sharp(cloth).extend({ top: room, bottom: room, left: room, right: room, background: '#0000' }).png().toBuffer();
  const robeLayer = await sharp(moved).extract({ left: room - Math.round(lean * SCALE), top: room + Math.round(up * SCALE), width: CELL, height: CELL }).png().toBuffer();
  return sharp(feet).composite([{ input: robeLayer }, { input: head }]).png().toBuffer();
}
async function save(name, pictures) {
  const place = i => ({ x: i % COLUMNS * CELL, y: Math.floor(i / COLUMNS) * CELL });
  const width = COLUMNS * CELL, height = Math.ceil(pictures.length / COLUMNS) * CELL;
  await sharp({ create: { width, height, channels: 4, background: '#0000' } })
    .composite(pictures.map((input, i) => ({ input, left: place(i).x, top: place(i).y }))).png({ palette: true, colours: 200 }).toFile(`${DIR}/boss-${name}.png`);
  await writeFile(`${DIR}/boss-${name}.json`, JSON.stringify({ frames: Object.fromEntries(pictures.map((_, i) => [i, { ...place(i), w: CELL, h: CELL, duration: 1 }])) }) + '\n');
}
const STEPS = 12, BREATHS = 12;
for (const view of ['down', 'up', 'right']) {
  await save(`walk-${view}`, await Promise.all(Array.from({ length: STEPS }, (_, i) => {
    const turn = i / STEPS * 2 * Math.PI;
    // From the side the arms swing against the legs; from front and back one robe is calmest.
    const robe = view === 'right' ? (Math.cos(turn) > 0.3 ? 1 : Math.cos(turn) < -0.3 ? 3 : 2) : 0;
    return picture(view, robe, { turn, up: 2 * Math.abs(Math.sin(turn)), nod: .8 * Math.cos(2 * turn) });
  })));
  await save(`idle-${view}`, await Promise.all(Array.from({ length: BREATHS }, (_, i) =>
    picture(view, 0, { up: .8 - .8 * Math.cos(i / BREATHS * 2 * Math.PI) }))));
}
console.log('Granite Boss drawn');
