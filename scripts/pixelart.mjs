// For free characters that only come in side view: turns our own front and back drawings into the
// same kind of pixel art, with the colours of the original sheet, and writes them next to it.
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';

export const GRID = 192, FRAMES = 25; // one drawn pixel is 2 x 2 in the original
const CELL = 384, COLUMNS = 5;
export const DARK = '#140a08';
export const p = (d, fill, line = DARK, w = 1) => `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${w}" stroke-linejoin="round"/>`;
export const l = (d, line, w = 1) => `<path d="${d}" fill="none" stroke="${line}" stroke-width="${w}"/>`;
export const o = (x, y, rx, ry, fill) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${DARK}"/>`;
export const at = (x, y, s) => `<g transform="translate(${x} ${y})">${s}</g>`;
/** A colour ramp; direction [x, y] from light to dark. */
export const ramp = (id, colours, [x, y] = [1, 1]) => `<linearGradient id="${id}" x1="0" y1="0" x2="${x}" y2="${y}">${colours.map((c, i) => `<stop offset="${i / (colours.length - 1)}" stop-color="${c}"/>`).join('')}</linearGradient>`;
export const svg = (defs, s) => `<svg xmlns="http://www.w3.org/2000/svg" width="${GRID}" height="${GRID}" viewBox="0 0 ${GRID} ${GRID}" shape-rendering="crispEdges"><defs>${defs}</defs>${s}</svg>`;

/** Standing and walking, for every character the same rhythm. */
export const poses = {
  walk: i => {
    const a = i / FRAMES * 2 * Math.PI, foot = f => [Math.max(0, Math.sin(f)) * 7, -Math.cos(f)];
    return { left: foot(a), right: foot(a + Math.PI), up: -1.5 * Math.abs(Math.sin(a)), lean: -1.2 * Math.sin(a), swing: 2.5 * Math.cos(a), crest: 1.5 * Math.sin(a - .8) };
  },
  idle: i => { const a = i / FRAMES * 2 * Math.PI; return { up: 1 - Math.cos(a), crest: 1.2 * Math.sin(a) }; },
};

/** The colours the original uses most. */
async function paletteOf(file, size) {
  const data = await sharp(file).ensureAlpha().raw().toBuffer(), bins = new Map();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 250) continue;
    const key = (data[i] >> 4) << 8 | (data[i + 1] >> 4) << 4 | data[i + 2] >> 4, bin = bins.get(key) ?? [0, 0, 0, 0];
    bin[0]++; for (let c = 0; c < 3; c++) bin[c + 1] += data[i + c];
    bins.set(key, bin);
  }
  return [...bins.values()].sort((a, b) => b[0] - a[0]).slice(0, size).map(([n, ...sum]) => sum.map(v => v / n));
}
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
async function pixels(svg, palette) {
  const data = await sharp(Buffer.from(svg)).ensureAlpha().raw().toBuffer();
  for (let y = 0; y < GRID; y++) for (let x = 0; x < GRID; x++) {
    const i = (y * GRID + x) * 4;
    if (data[i + 3] < 128) { data.fill(0, i, i + 4); continue; }
    const nudge = (BAYER[y % 4 * 4 + x % 4] - 7.5) * 1.6; // a little grain, like the original
    let best = palette[0], least = Infinity;
    for (const colour of palette) {
      const away = [0, 1, 2].reduce((sum, c) => sum + (colour[c] - data[i + c] - nudge) ** 2, 0);
      if (away < least) { least = away; best = colour; }
    }
    best.forEach((v, c) => { data[i + c] = Math.round(v); });
    data[i + 3] = 255;
  }
  return sharp(data, { raw: { width: GRID, height: GRID, channels: 4 } }).resize(CELL, CELL, { kernel: 'nearest' }).png().toBuffer();
}


/** draw(back, pose) gives one picture as SVG. */
export async function writeViews(name, draw, colours = 160) {
  const dir = `src/components/charecters/${name}/${name}-`;
  const place = i => ({ x: i % COLUMNS * CELL, y: Math.floor(i / COLUMNS) * CELL });
  const map = JSON.stringify({ frames: Object.fromEntries(Array.from({ length: FRAMES }, (_, i) => [i, { ...place(i), w: CELL, h: CELL, duration: 1 }])) }) + '\n';
  const palette = await paletteOf(`${dir}walk-right.png`, colours);
  for (const [move, pose] of Object.entries(poses)) {
    await writeFile(`${dir}${move}-right.json`, map);
    for (const [side, back] of [['down', false], ['up', true]]) {
      const frames = await Promise.all(Array.from({ length: FRAMES }, (_, i) => pixels(draw(back, pose(i)), palette)));
      await sharp({ create: { width: COLUMNS * CELL, height: COLUMNS * CELL, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
        .composite(frames.map((input, i) => ({ input, left: place(i).x, top: place(i).y }))).png({ palette: true }).toFile(`${dir}${move}-${side}.png`);
      await writeFile(`${dir}${move}-${side}.json`, map);
    }
  }
}
