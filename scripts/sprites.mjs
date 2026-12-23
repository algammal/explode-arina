// Makes the small sprite sheets the game loads from the full-size originals.
// The originals have 512 px frames; on screen a character is at most about 170 px.
// Run after adding or changing art: npm run sprites
import { mkdir, readFile, writeFile, stat } from 'node:fs/promises';
import sharp from 'sharp';

const FRAME = 192;
const SRC = 'src/components/charecters';
const OUT = 'assets/sprites';
const CHARACTERS = ['ninja', 'witch'];
const ANIMATIONS = ['idle-up', 'idle-down', 'idle-right', 'walk-up', 'walk-down', 'walk-right'];

// Some poses were drawn bigger or smaller than the others, so the character changed size when
// turning. Every pose of these characters gets the same height and stands on the same line.
const SAME_SIZE = { ninja: { height: 130, feet: 159 }, witch: { height: 130, feet: 159 } };
const OUTLINE = 3; // white edge in small-frame pixels, so dark characters stand out on any floor

/** Average drawn height and lowest row of the frames, in small-frame pixels. */
async function measure(frames) {
  const rows = await Promise.all(frames.map(async frame => {
    const { data, info } = await sharp(frame).resize(FRAME, FRAME).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    let top = FRAME, bottom = 0;
    for (let i = 3; i < data.length; i += info.channels) {
      if (data[i] <= 40) continue;
      const y = Math.floor(i / info.channels / info.width);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
    return { height: bottom - top + 1, feet: bottom };
  }));
  const average = key => rows.reduce((sum, r) => sum + r[key], 0) / rows.length;
  return { height: average('height'), feet: average('feet') };
}

/** Puts a white edge around the drawing. */
async function outline(frame) {
  const { data, info } = await sharp(frame).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height } = info;
  const edge = Buffer.alloc(data.length, 255);
  const reach = Math.ceil(OUTLINE);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    let alpha = 0;
    for (let dy = -reach; dy <= reach; dy++) for (let dx = -reach; dx <= reach; dx++) {
      const [nx, ny] = [x + dx, y + dy];
      if (nx < 0 || ny < 0 || nx >= width || ny >= height) continue;
      const near = Math.min(1, Math.max(0, OUTLINE + 0.5 - Math.hypot(dx, dy)));
      alpha = Math.max(alpha, near * data[(ny * width + nx) * 4 + 3]);
    }
    edge[(y * width + x) * 4 + 3] = alpha;
  }
  return sharp(edge, { raw: { width, height, channels: 4 } }).composite([{ input: frame }]).png().toBuffer();
}

for (const character of CHARACTERS) {
  await mkdir(`${OUT}/${character}`, { recursive: true });
  for (const animation of ANIMATIONS) {
    const name = `${character}/${character}-${animation}`;
    const data = JSON.parse(await readFile(`${SRC}/${name}.json`, 'utf8'));
    const sheet = await readFile(`${SRC}/${name}.png`);
    const entries = Object.entries(data.frames);
    const columns = Math.ceil(Math.sqrt(entries.length));
    const size = { w: columns * FRAME, h: Math.ceil(entries.length / columns) * FRAME };

    const originals = await Promise.all(entries.map(([, f]) =>
      sharp(sheet).extract({ left: f.x, top: f.y, width: f.w, height: f.h }).png().toBuffer()));
    const want = SAME_SIZE[character];
    const drawn = want && await measure(originals);
    const scale = want ? want.height / drawn.height : 1;
    const scaled = Math.round(FRAME * scale);
    const cut = {
      left: FRAME + Math.round((scaled - FRAME) / 2),
      top: FRAME + (want ? Math.round(drawn.feet * scale - want.feet) : 0),
      width: FRAME, height: FRAME,
    };

    // Frame by frame, so neighbouring frames cannot bleed into each other.
    const frames = {};
    const layers = await Promise.all(entries.map(async ([key, f], i) => {
      const x = (i % columns) * FRAME;
      const y = Math.floor(i / columns) * FRAME;
      frames[key] = { x, y, w: FRAME, h: FRAME, duration: f.duration };
      let input = await sharp(originals[i]).resize(scaled, scaled, { fit: 'fill' }).png().toBuffer();
      if (want) {
        const clear = { r: 0, g: 0, b: 0, alpha: 0 };
        input = await sharp(input).extend({ top: FRAME, bottom: FRAME, left: FRAME, right: FRAME, background: clear }).png().toBuffer();
        input = await outline(await sharp(input).extract(cut).png().toBuffer());
      }
      return { input, left: x, top: y };
    }));
    await sharp({ create: { width: size.w, height: size.h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite(layers).webp({ quality: 88, alphaQuality: 95 }).toFile(`${OUT}/${name}.webp`);
    await writeFile(`${OUT}/${name}.json`, JSON.stringify({ frames, meta: { size, frame_size: { w: FRAME, h: FRAME } } }) + '\n');
    console.log(name, `${size.w}x${size.h}`, Math.round((await stat(`${OUT}/${name}.webp`)).size / 1024), 'KB');
  }
}
