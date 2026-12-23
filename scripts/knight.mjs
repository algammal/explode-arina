// The free Knight only comes in side view. This draws his front and back views on the same pixel
// grid and with the colours of the original sheet, and writes them next to it.
// node scripts/knight.mjs, then npm run sprites
import { writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const DIR = 'src/components/charecters/knight/knight-';
const GRID = 192, CELL = 384, COLUMNS = 5, FRAMES = 25; // one drawn pixel is 2 x 2 in the original
const DARK = '#140a08';

// ---------- the drawing ----------
const defs = `<defs>
<linearGradient id="steel" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8c7860"/><stop offset=".25" stop-color="#4e3c30"/><stop offset=".6" stop-color="#30221c"/><stop offset="1" stop-color="#1e110e"/></linearGradient>
<radialGradient id="ball" cx=".36" cy=".3" r=".8"><stop offset="0" stop-color="#d8c8a8"/><stop offset=".16" stop-color="#8c7860"/><stop offset=".5" stop-color="#3e2e24"/><stop offset="1" stop-color="#180c08"/></radialGradient>
<linearGradient id="gold" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f0c060"/><stop offset=".5" stop-color="#c08830"/><stop offset="1" stop-color="#704010"/></linearGradient>
<linearGradient id="red" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#c02820"/><stop offset=".5" stop-color="#8c1814"/><stop offset="1" stop-color="#400808"/></linearGradient>
<linearGradient id="fire" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#a83010"/><stop offset=".6" stop-color="#e08030"/><stop offset="1" stop-color="#f8e0a0"/></linearGradient></defs>`;
const p = (d, fill, line = DARK, w = 1) => `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${w}" stroke-linejoin="round"/>`;
const l = (d, line, w = 1) => `<path d="${d}" fill="none" stroke="${line}" stroke-width="${w}"/>`;
const o = (x, y, rx, ry, fill) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}" stroke="${DARK}"/>`;
const at = (x, y, s) => `<g transform="translate(${x} ${y})">${s}</g>`;
const G = '#c89038';

/** One leg around x = 0; `lift` raises the boot, `near` brings it towards the viewer. */
function leg(lift, near, back) {
  const y = near * 2.5 - lift, k = y * .6;
  return p(`M-6 112 L6 112 L6 ${121 + k} L-6 ${121 + k}Z`, 'url(#steel)')
    + p(`M-5 ${121 + k} L6 ${121 + k} L5 ${138 + y} L-5 ${138 + y}Z`, 'url(#steel)') + l(`M-1 ${125 + k} V${136 + y}`, '#8c7860')
    + p(`M-6 ${134 + y} H6 V${137 + y} H-6Z`, 'url(#gold)')
    + (back ? p(`M-6 ${137 + y} H6 V${145 + y} H-6Z`, 'url(#steel)') : p(`M-6 ${137 + y} H6 L8 ${145 + y} H-8Z`, 'url(#steel)') + l(`M-6 ${142 + y} H6`, '#8c7860')
      + p(`M0 ${115 + k} L6 ${119 + k} L4 ${125 + k} L0 ${128 + k} L-4 ${125 + k} L-6 ${119 + k}Z`, 'url(#gold)') + o(0, 121 + k, 2, 2.5, '#4a382c'));
}
const arm = s => p(`M${-4 * s} 78 L${-14 * s} 80 L${-15 * s} 92 L${-6 * s} 92Z`, 'url(#steel)') + p(`M${-15 * s} 90 L${-5 * s} 90 L${-5 * s} 94 L${-15 * s} 94Z`, 'url(#gold)')
  + p(`M${-15 * s} 94 L${-6 * s} 94 L${-8 * s} 105 L${-15 * s} 105Z`, 'url(#steel)') + o(-12 * s, 107, 5, 4.5, 'url(#ball)');
const pauldron = s => o(-7 * s, 76, 12, 11, 'url(#gold)') + o(-7 * s, 75, 10, 8.5, 'url(#ball)') + l(`M${-16 * s} 80 Q${-7 * s} 87 ${2 * s} 80`, G, 1.5);
const sword = s => `<g transform="rotate(${14 * s})">${p('M-1.5 -10 H1.5 V0 H-1.5Z', '#4a2010') + o(0, -11, 2.5, 2.5, 'url(#gold)') + p('M-3 2 H3 L3 30 L0 38 L-3 30Z', 'url(#fire)') + l('M0 4 V32', '#f8d080') + p('M-8 -1 H8 V2.5 H-8Z', 'url(#gold)')}</g>`;
const SHIELD = 'M0 -25 L15 -20 Q17 4 0 25 Q-17 4 -15 -20Z', FIELD = 'M0 -21 L12 -17 Q13 2 0 20 Q-13 2 -12 -17Z';
const shield = back => p(SHIELD, 'url(#gold)') + (back
  ? p(FIELD, '#3a2418') + l('M-10 -8 H10 M-9 4 H9', '#6a4428', 3) + l('M0 -20 V18', '#22120c')
  : p(FIELD, '#2a1c18') + p('M0 -15 L2.5 -9 L2 8 L0 14 L-2 8 L-2.5 -9Z', 'url(#fire)', '#7a2008') + l('M-6 -8 H6', '#e8a040', 2) + l('M-9 5 Q-7 -2 -4 1 Q-6 5 -3 9 M9 5 Q7 -2 4 1 Q6 5 3 9 M-8 -4 L-5 -1 M8 -4 L5 -1', '#d04818', 1.5));

function knight(back, { left = [0, 0], right = [0, 0], up = 0, lean = 0, swing = 0, crest = 0 }) {
  const m = back ? -1 : 1; // the sword stays in his right hand, the shield on his left arm
  let s = at(87 + lean * .3, 0, leg(...left, back)) + at(106 + lean * .3, 0, leg(...right, back));
  let b = p(`M78 97 L115 97 L${117 + swing} 114 L${110 + swing} 111 L${105 + swing} 115 L88 115 L${83 + swing} 111 L${76 + swing} 114Z`, 'url(#red)') + l(`M84 100 L${81 + swing} 111 M109 100 L${112 + swing} 111`, '#400808', 1.5);
  b += back ? p(`M86 97 H107 L${111 + swing * 1.6} 130 L${103 + swing * 1.6} 126 L${96 + swing * 1.6} 133 L${89 + swing * 1.6} 126 L${82 + swing * 1.6} 130Z`, 'url(#red)') + l(`M93 100 L${91 + swing * 1.5} 126 M101 100 L${103 + swing * 1.5} 126`, '#400808', 1.5)
    : p(`M90 97 H103 L${104 + swing} 118 L${96.5 + swing} 123 L${89 + swing} 118Z`, 'url(#red)') + l(`M96 101 L${96 + swing} 119`, '#d84030');
  b += p('M77 70 Q96 62 116 70 L114 88 L109 97 H84 L79 88Z', 'url(#steel)');
  b += back ? l('M96.5 70 V95', '#1e110e', 1.5) + l('M80 78 Q96 90 113 78', G, 1.5) + l('M83 88 Q96 96 110 88', '#8c7860')
    : l('M79 76 L96.5 87 L114 76', G, 2) + l('M96.5 88 V95', G, 1.5) + l('M84 90 H92 M101 90 H109', '#8c7860') + p('M83 66 L110 66 L104 74 L96.5 79 L89 74Z', 'url(#red)');
  b += p('M81 94 H112 V99 H81Z', 'url(#gold)') + (back ? '' : p('M93 93 H100 V100 H93Z', '#f0c060'));
  // Arms; what he holds swings against the legs.
  const swordX = back ? 115 : 78, shieldX = back ? 78 : 115, sd = swing * .8;
  b += at(shieldX, -sd, arm(-m) ) + at(swordX, sd, arm(m)) + at(swordX - 12 * m, 107 + sd, sword(m));
  b += (back ? at(shieldX - 13, 101 - sd, shield(true)) + '' : '') + at(shieldX, 0, pauldron(-m)) + at(swordX, 0, pauldron(m)) + (back ? '' : at(shieldX + 10, 104 - sd, shield(false)));
  // Helmet and crest.
  const c = crest;
  let h = p('M82 50 Q82 37 96.5 36 Q111 37 111 50 L110 62 L104 69 H89 L83 62Z', 'url(#ball)');
  if (back) h += p('M82 56 Q96 62 111 56 L111 60 Q96 66 82 60Z', 'url(#gold)') + p(`M91 40 L86 32 L91 34 L${91 + c} 25 L95 30 L${98 + c} 24 L100 31 L${106 + c} 28 L103 36 L107 38 L104 46 L107 50 L103 56 L${105 + c} 62 L100 64 L${98 + c} 72 L95 65 L${90 + c} 67 L91 58 L87 54 L90 48Z`, 'url(#red)') + l(`M93 34 L94 60 M98 32 L99 62 M102 38 L101 54`, '#400808') + l('M95.5 34 L96 56', '#d84030');
  else h += p('M83 48 L94 52 V55 L84 53Z M110 48 L99 52 V55 L109 53Z', '#080404') + p('M95 55 H98 V68 H95Z', '#080404') + l('M82 47 L95 51 M111 47 L98 51', G, 2) + p('M95 36 H98 L99 52 L96.5 56 L94 52Z', 'url(#gold)') + l('M87 59 H92 M101 59 H106 M88 62 H92 M101 62 H105', '#1e110e') + l('M84 61 L90 68 M109 61 L103 68', G, 1.5)
    + p(`M93 42 L88 37 L91 36 L${86 + c} 29 L92 31 L${92 + c} 23 L96 28 L${100 + c} 22 L101 30 L${107 + c} 28 L103 36 L105 38 L100 42Z`, 'url(#red)') + l('M94 39 L93 31 M99 39 L100 31', '#400808') + l('M96.5 40 V28', '#d84030');
  s += at(lean, up, b + at(0, up * .5, h));
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${GRID}" height="${GRID}" viewBox="0 0 ${GRID} ${GRID}" shape-rendering="crispEdges">${defs}${s}</svg>`;
}

const poses = {
  walk: i => {
    const a = i / FRAMES * 2 * Math.PI, foot = f => [Math.max(0, Math.sin(f)) * 7, -Math.cos(f)];
    return { left: foot(a), right: foot(a + Math.PI), up: -1.5 * Math.abs(Math.sin(a)), lean: -1.2 * Math.sin(a), swing: 2.5 * Math.cos(a), crest: 1.5 * Math.sin(a - .8) };
  },
  idle: i => { const a = i / FRAMES * 2 * Math.PI; return { up: 1 - Math.cos(a), crest: 1.2 * Math.sin(a) }; },
};

// ---------- into pixels ----------
/** The colours the original uses most. */
async function paletteOf(file) {
  const data = await sharp(file).ensureAlpha().raw().toBuffer(), bins = new Map();
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 250) continue;
    const key = (data[i] >> 4) << 8 | (data[i + 1] >> 4) << 4 | data[i + 2] >> 4, bin = bins.get(key) ?? [0, 0, 0, 0];
    bin[0]++; for (let c = 0; c < 3; c++) bin[c + 1] += data[i + c];
    bins.set(key, bin);
  }
  return [...bins.values()].sort((a, b) => b[0] - a[0]).slice(0, 90).map(([n, ...sum]) => sum.map(v => v / n));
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

const place = i => ({ x: i % COLUMNS * CELL, y: Math.floor(i / COLUMNS) * CELL });
const map = JSON.stringify({ frames: Object.fromEntries(Array.from({ length: FRAMES }, (_, i) => [i, { ...place(i), w: CELL, h: CELL, duration: 1 }])) }) + '\n';
const palette = await paletteOf(`${DIR}walk-right.png`);
for (const [move, pose] of Object.entries(poses)) {
  await writeFile(`${DIR}${move}-right.json`, map);
  for (const [side, back] of [['down', false], ['up', true]]) {
    const frames = await Promise.all(Array.from({ length: FRAMES }, (_, i) => pixels(knight(back, pose(i)), palette)));
    await sharp({ create: { width: COLUMNS * CELL, height: COLUMNS * CELL, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite(frames.map((input, i) => ({ input, left: place(i).x, top: place(i).y }))).png({ palette: true }).toFile(`${DIR}${move}-${side}.png`);
    await writeFile(`${DIR}${move}-${side}.json`, map);
  }
}
