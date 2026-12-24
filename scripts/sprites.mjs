// Makes everything the game shows of a character from the full-size originals: small sheets,
// outfit colours, border colours, and where the head is (for hats). It also writes
// src/game/assets/characterSheets.ts, because Metro needs every picture named in code.
// Run after adding or changing art: npm run sprites
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import sharp from 'sharp';

const FRAME = 192; // the originals have 512 px frames; on screen a character is at most about 170 px
const SRC = 'src/components/charecters';
const OUT = 'assets/sprites';
const ANIMATIONS = ['idle-up', 'idle-down', 'idle-right', 'walk-up', 'walk-down', 'walk-right'];

// Some poses were drawn bigger or smaller than the others, so the character changed size when
// turning. Every pose gets the same height and stands on the same line.
const HEIGHT = 130;
const FEET = 159;

// Which colours of the drawing are cloth (hues in degrees), and what each outfit turns them into.
const CHARACTERS = {
  ninja: { from: 95, to: 215, minSaturation: 0.2, outfits: { ruby: { hue: 352 }, ocean: { hue: 212, light: 1.25 }, gold: { hue: 44, light: 1.15 } } },
  // From red over 360 degrees; the gold trim and the fire on the shield start above 14.
  knight: { from: 340, to: 14, minSaturation: 0.5, outfits: { ruby: { hue: 338, light: 1.35 }, ocean: { hue: 212, light: 1.35 }, gold: { hue: 44, light: 1.5 } } },
  alchemist: { from: 255, to: 330, minSaturation: 0.3, outfits: { ruby: { hue: 352, light: 1.25 }, ocean: { hue: 212, light: 1.3 }, gold: { hue: 40, light: 1.5 } } },
  // Already blue, so "ocean" is sea green; the blades are paler than the scarf and stay steel.
  rogue: { from: 200, to: 235, minSaturation: 0.6, outfits: { ruby: { hue: 352 }, ocean: { hue: 172 }, gold: { hue: 44, light: 1.15 } } },
  // Only the teal scarf; the slate robe is much greyer.
  boss: { from: 155, to: 190, minSaturation: 0.4, outfits: { ruby: { hue: 352, light: 1.1 }, ocean: { hue: 212, light: 1.25 }, gold: { hue: 44, light: 1.35 } } },
  witch: { from: 225, to: 345, minSaturation: 0.05, outfits: { ruby: { hue: 352, rich: 0.35, light: 1.35 }, ocean: { hue: 212, rich: 0.35, light: 1.45 }, gold: { hue: 40, rich: 0.4, light: 1.6 } } },
};
// Outfits to unlock. No colour of their own, or one nobody wears yet, so they suit everyone.
for (const cloth of Object.values(CHARACTERS)) {
  const light = cloth.outfits.gold.light ?? 1;
  Object.assign(cloth.outfits, { snow: { hue: 210, rich: -0.85, light: light * 1.35 }, shadow: { hue: 255, rich: -0.6, light: 0.5 }, lime: { hue: 82, rich: cloth.outfits.gold.rich, light } });
}
const BORDER = 3; // in small-frame pixels
const BORDERS = { white: [255, 255, 255], gold: [255, 200, 40], red: [255, 60, 60], blue: [70, 160, 255], purple: [190, 90, 255], green: [70, 255, 140], rainbow: null };
/** Every colour, once around the character. */
const rainbow = i => { const turn = (Math.atan2(Math.floor(i / FRAME) - 95, i % FRAME - 96) / Math.PI + 1) * 3; return [5, 3, 1].map(n => { const k = (n + turn) % 6; return Math.round(255 * (1 - 0.75 * Math.max(0, Math.min(k, 4 - k, 1)))); }); };

const at = (x, y) => (y * FRAME + x) * 4;

/** Average drawn height and lowest row of the frames. */
async function measure(frames) {
  const rows = await Promise.all(frames.map(async frame => {
    const data = await sharp(frame).resize(FRAME, FRAME).ensureAlpha().raw().toBuffer();
    let top = FRAME, bottom = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] <= 40) continue;
      const y = Math.floor(i / 4 / FRAME);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    return { height: bottom - top + 1, feet: bottom };
  }));
  const average = key => rows.reduce((sum, r) => sum + r[key], 0) / rows.length;
  return { height: average('height'), feet: average('feet') };
}

/** Middle of the highest part of the drawing. */
function headOf(data) {
  for (let y = 0; y < FRAME; y++) for (let x = 0; x < FRAME; x++) {
    if (data[at(x, y) + 3] < 128) continue;
    let sum = 0, n = 0;
    for (let yy = y; yy < y + 10; yy++) for (let xx = 0; xx < FRAME; xx++) if (data[at(xx, yy) + 3] >= 128) { sum += xx; n++; }
    return { x: Math.round(sum / n), y };
  }
  return { x: FRAME / 2, y: 0 };
}

function dye(data, { from, to, minSaturation }, { hue, rich = 0, light = 1 }) {
  const out = Buffer.from(data);
  for (let i = 0; i < out.length; i += 4) {
    if (!out[i + 3]) continue;
    const [r, g, b] = [out[i] / 255, out[i + 1] / 255, out[i + 2] / 255];
    const max = Math.max(r, g, b), d = max - Math.min(r, g, b);
    if (!d) continue;
    const h = 60 * (max === r ? ((g - b) / d + 6) % 6 : max === g ? (b - r) / d + 2 : (r - g) / d + 4);
    if ((from <= to ? h < from || h > to : h < from && h > to) || d / max < minSaturation) continue;
    const s = Math.max(0, Math.min(1, d / max + rich)), v = Math.min(1, max * light);
    const f = n => { const k = (n + hue / 60) % 6; return Math.round(255 * (v - v * s * Math.max(0, Math.min(k, 4 - k, 1)))); };
    out[i] = f(5); out[i + 1] = f(3); out[i + 2] = f(1);
  }
  return out;
}

/** How solid a border around the drawing is at every pixel. */
function edgeOf(data) {
  const edge = new Uint8Array(FRAME * FRAME);
  for (let y = 0; y < FRAME; y++) for (let x = 0; x < FRAME; x++) {
    for (let dy = -BORDER; dy <= BORDER; dy++) for (let dx = -BORDER; dx <= BORDER; dx++) {
      const [nx, ny] = [x + dx, y + dy];
      if (nx < 0 || ny < 0 || nx >= FRAME || ny >= FRAME) continue;
      const near = Math.min(1, Math.max(0, BORDER + 0.5 - Math.hypot(dx, dy)));
      edge[y * FRAME + x] = Math.max(edge[y * FRAME + x], near * data[at(nx, ny) + 3]);
    }
  }
  return edge;
}

await rm(OUT, { recursive: true, force: true });
const code = [];
for (const [character, cloth] of Object.entries(CHARACTERS)) {
  await mkdir(`${OUT}/${character}`, { recursive: true });
  for (const animation of ANIMATIONS) {
    const name = `${character}/${character}-${animation}`;
    const { frames: map } = JSON.parse(await readFile(`${SRC}/${name}.json`, 'utf8'));
    const sheet = await readFile(`${SRC}/${name}.png`);
    const entries = Object.entries(map);
    const columns = Math.ceil(Math.sqrt(entries.length));
    const size = { w: columns * FRAME, h: Math.ceil(entries.length / columns) * FRAME };

    // Frame by frame, so neighbouring frames cannot bleed into each other.
    const originals = await Promise.all(entries.map(([, f]) =>
      sharp(sheet).extract({ left: f.x, top: f.y, width: f.w, height: f.h }).png().toBuffer()));
    const drawn = await measure(originals);
    const scale = HEIGHT / drawn.height;
    const scaled = Math.round(FRAME * scale);
    const cut = { left: FRAME + Math.round((scaled - FRAME) / 2), top: FRAME + Math.round(drawn.feet * scale - FEET), width: FRAME, height: FRAME };
    const small = await Promise.all(originals.map(async original => {
      const big = await sharp(original).resize(scaled, scaled, { fit: 'fill' })
        .extend({ top: FRAME, bottom: FRAME, left: FRAME, right: FRAME, background: { r: 0, g: 0, b: 0, alpha: 0 } }).png().toBuffer();
      return sharp(big).extract(cut).ensureAlpha().raw().toBuffer();
    }));

    const place = i => ({ x: (i % columns) * FRAME, y: Math.floor(i / columns) * FRAME });
    const save = (file, frames, quality) =>
      sharp({ create: { width: size.w, height: size.h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
        .composite(frames.map((input, i) => ({ input, raw: { width: FRAME, height: FRAME, channels: 4 }, left: place(i).x, top: place(i).y })))
        .webp({ quality, alphaQuality: 90 }).toFile(`${OUT}/${character}/${file}-${animation}.webp`);

    await save('classic', small, 86);
    for (const [outfit, colour] of Object.entries(cloth.outfits)) await save(outfit, small.map(f => dye(f, cloth, colour)), 84);
    const edges = small.map(edgeOf);
    for (const [border, rgb] of Object.entries(BORDERS)) {
      await save(`border-${border}`, edges.map(edge => {
        const out = Buffer.alloc(FRAME * FRAME * 4);
        edge.forEach((alpha, i) => { const [r, g, b] = rgb ?? rainbow(i); out[i * 4] = r; out[i * 4 + 1] = g; out[i * 4 + 2] = b; out[i * 4 + 3] = alpha; });
        return out;
      }), 60);
    }
    const frames = Object.fromEntries(entries.map(([key], i) => [key, { ...place(i), w: FRAME, h: FRAME, head: headOf(small[i]) }]));
    await writeFile(`${OUT}/${character}/${animation}.json`, JSON.stringify({ frames, meta: { size, frame_size: { w: FRAME, h: FRAME } } }) + '\n');
    console.log(character, animation);
  }

  const list = (file, indent) => ANIMATIONS.map(a => `${indent}'${a}': require('../../../${OUT}/${character}/${file.replace('*', a)}'),`).join('\n');
  const group = (names, prefix) => names.map(n => `      ${n}: {\n${list(`${prefix}${n}-*.webp`, '        ')}\n      },`).join('\n');
  code.push(`  ${character}: {
    data: {\n${list('*.json', '      ')}\n    },
    outfits: {\n${group(['classic', ...Object.keys(cloth.outfits)], '')}\n    },
    borders: {\n${group(Object.keys(BORDERS), 'border-')}\n    },
  },`);
}
await writeFile('src/game/assets/characterSheets.ts', `// Written by \`npm run sprites\`. Do not change by hand.\n\nexport const SHEETS = {\n${code.join('\n')}\n};\n`);
