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

for (const character of CHARACTERS) {
  await mkdir(`${OUT}/${character}`, { recursive: true });
  for (const animation of ANIMATIONS) {
    const name = `${character}/${character}-${animation}`;
    const data = JSON.parse(await readFile(`${SRC}/${name}.json`, 'utf8'));
    const sheet = await readFile(`${SRC}/${name}.png`);
    const entries = Object.entries(data.frames);
    const columns = Math.ceil(Math.sqrt(entries.length));
    const size = { w: columns * FRAME, h: Math.ceil(entries.length / columns) * FRAME };

    // Frame by frame, so neighbouring frames cannot bleed into each other.
    const frames = {};
    const layers = await Promise.all(entries.map(async ([key, f], i) => {
      const x = (i % columns) * FRAME;
      const y = Math.floor(i / columns) * FRAME;
      frames[key] = { x, y, w: FRAME, h: FRAME, duration: f.duration };
      const input = await sharp(sheet).extract({ left: f.x, top: f.y, width: f.w, height: f.h })
        .resize(FRAME, FRAME, { fit: 'fill' }).png().toBuffer();
      return { input, left: x, top: y };
    }));
    await sharp({ create: { width: size.w, height: size.h, channels: 4, background: { r: 0, g: 0, b: 0, alpha: 0 } } })
      .composite(layers).webp({ quality: 88, alphaQuality: 95 }).toFile(`${OUT}/${name}.webp`);
    await writeFile(`${OUT}/${name}.json`, JSON.stringify({ frames, meta: { size, frame_size: { w: FRAME, h: FRAME } } }) + '\n');
    console.log(name, `${size.w}x${size.h}`, Math.round((await stat(`${OUT}/${name}.webp`)).size / 1024), 'KB');
  }
}
