// Draws the board: floors, walls, crates, bombs, blasts and power-ups. All shapes are our own.
// Run after changing a drawing: npm run art
import { mkdir } from 'node:fs/promises';
import sharp from 'sharp';

const OUT = 'assets/art';
const T = 48;            // one tile in drawing units
const PIXELS = 160 / T;  // tiles are saved at 160 px
const COLUMNS = 11, ROWS = 13; // same as CONFIG.GRID_WIDTH and GRID_HEIGHT
const LINE = '#2a2140';

await mkdir(OUT, { recursive: true });
async function save(name, body, { x = 0, y = 0, w = T, h = T, pixels = PIXELS } = {}) {
  const [width, height] = [Math.round(w * pixels), Math.round(h * pixels)];
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="${x} ${y} ${w} ${h}">${body}</svg>`;
  await sharp(Buffer.from(svg)).webp({ quality: 90, alphaQuality: 95 }).toFile(`${OUT}/${name}.webp`);
}

// ── Floors: one picture for the whole board ──
const LOOKS = {
  sand: { light: '#f3dfae', dark: '#ead29a', detail: (x, y) => `<g fill="#d9bd80"><circle cx="${x + 12}" cy="${y + 34}" r="1.8"/><circle cx="${x + 18}" cy="${y + 37}" r="1.2"/><circle cx="${x + 35}" cy="${y + 13}" r="1.5"/></g>` },
  grass: { light: '#a9dc74', dark: '#9bd166', detail: (x, y) => `<g stroke="#79b548" stroke-width="2.2" stroke-linecap="round" fill="none"><path d="M${x + 12} ${y + 36}l-2.5-6M${x + 14} ${y + 36}v-8M${x + 16} ${y + 36}l2.5-6"/><path d="M${x + 34} ${y + 17}l-2-4.500M${x + 36.500} ${y + 17}l2-4.500"/></g>` },
};
const floor = (look, columns, rows) => {
  let out = '';
  for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
    out += `<rect x="${x * T}" y="${y * T}" width="${T + 0.5}" height="${T + 0.5}" fill="${(x + y) % 2 ? look.light : look.dark}"/>`;
    if ((x * 7 + y * 5) % 4 === 0) out += look.detail(x * T, y * T);
  }
  return out;
};

// ── Walls and crates: the box is a little bigger than a tile, for the shadow ──
const CAST = '<rect x="4" y="10" width="45" height="42" rx="9" fill="#2a2140" opacity=".18"/>';
const wall = `${CAST}<rect x="1.5" y="1.5" width="45" height="45" rx="8" fill="#6a7391" stroke="${LINE}" stroke-width="3"/>
  <rect x="3" y="3" width="42" height="33" rx="6.5" fill="#a9b4cf"/><path d="M8 8.500h22" stroke="#dbe3f5" stroke-width="4" stroke-linecap="round"/>
  <path d="M33 16l-6 6 4 5M12 29l5-3" stroke="#7d88a8" stroke-width="2.500" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`;
const crate = `${CAST}<rect x="3" y="3" width="42" height="42" rx="5" fill="#f08a2c" stroke="#5b2a10" stroke-width="3"/>
  <path d="M12 35L36 12" stroke="#5b2a10" stroke-width="11"/><path d="M12 35L36 12" stroke="#ffb454" stroke-width="6.500"/>
  <path d="M4.500 10h39M4.500 38h39" stroke="#5b2a10" stroke-width="13"/><path d="M5 9.500h38M5 38.500h38" stroke="#ffb454" stroke-width="9"/>
  <path d="M8 7.500h30" stroke="#ffdc96" stroke-width="2.500" stroke-linecap="round"/>
  <g fill="#5b2a10"><circle cx="9.500" cy="10.500" r="1.800"/><circle cx="38.500" cy="10.500" r="1.800"/><circle cx="9.500" cy="38.500" r="1.800"/><circle cx="38.500" cy="38.500" r="1.800"/></g>`;
await save('wall', wall, { w: 54, h: 54 });
await save('crate', crate, { w: 54, h: 54 });

for (const [name, look] of Object.entries(LOOKS)) {
  await save(`floor-${name}`, floor(look, COLUMNS, ROWS), { w: COLUMNS * T, h: ROWS * T, pixels: 2 });
  const put = (what, x, y) => `<g transform="translate(${x * T} ${y * T})">${what}</g>`;
  await save(`preview-${name}`, floor(look, 3, 2) + put(wall, 0, 0) + put(crate, 2, 0) + put(crate, 1, 1), { w: 3 * T, h: 2 * T, pixels: 2.5 });
}

// ── Bombs: calm, warm, about to blow ──
for (const [name, body, light] of [['calm', '#3b3a63', '#fff'], ['warm', '#c75a12', '#ffe3c2'], ['hot', '#e02a1b', '#ffd9d2']]) {
  await save(`bomb-${name}`, `<g transform="translate(24 27)"><ellipse cy="16" rx="16" ry="4.500" fill="${LINE}" opacity=".25"/>
    <path d="M8-12Q12-21 17-18" stroke="${LINE}" stroke-width="6" fill="none" stroke-linecap="round"/><path d="M8-12Q12-21 17-18" stroke="#e8c48a" stroke-width="2.500" fill="none" stroke-linecap="round"/>
    <circle r="16.500" fill="${body}" stroke="${LINE}" stroke-width="3"/><circle cx="-6" cy="-6" r="4.500" fill="${light}" opacity=".9"/>
    <circle cx="17" cy="-18" r="6" fill="#ff7a1a"/><circle cx="17" cy="-18" r="3" fill="#ffe14a"/></g>`);
}

// ── Blast: one picture for every way it can join its neighbours (up 1, right 2, down 4, left 8) ──
// One unit bigger than the tile all around, so no thin gap shows between tiles.
const ARMS = [[1, 0, -1], [2, 1, 0], [4, 0, 1], [8, -1, 0]];
for (let joins = 0; joins < 16; joins++) {
  let out = '';
  for (const [w, color] of [[43, '#d92f1c'], [37, '#ff7a1a'], [25, '#ffd23f'], [12, '#fffbe6']]) {
    out += `<circle cx="24" cy="24" r="${w / 2}" fill="${color}"/>`;
    for (const [bit, dx, dy] of ARMS) {
      if (joins & bit) out += `<path d="M24 24l${dx * 26} ${dy * 26}" stroke="${color}" stroke-width="${w}"/>`;
    }
  }
  await save(`fire-${joins}`, out, { x: -1, y: -1, w: 50, h: 50 });
}

// ── Power-ups: colours as in src/game/config/pickupStyle.ts ──
const PICKUPS = {
  life: ['#ec4899', '<path d="M0 9C-14-1-9-10-4-9-1-9 0-6 0-5 0-6 1-9 4-9 9-10 14-1 0 9Z" fill="#fff"/>'],
  range: ['#f97316', '<path d="M0-11C2-5 8-3 8 3a8 8 0 0 1-16 0C-8-1-4-2-4-6-2-5-1-7 0-11Z" fill="#fff"/><circle cy="5" r="3" fill="#f97316"/>'],
  speed: ['#f2b705', '<path d="M3-11L-7 2H-1L-3 11 7-3H1Z" fill="#fff" stroke="#8a6200" stroke-width="1.500" stroke-linejoin="round"/>'],
  bomb: ['#3b82f6', '<circle cx="-1" cy="2" r="7.500" fill="#fff"/><path d="M4-4L8-9" stroke="#fff" stroke-width="3" stroke-linecap="round"/>'],
  remote: ['#a855f7', `<path d="M-4-4V-11" stroke="#fff" stroke-width="3" stroke-linecap="round"/><rect x="-7" y="-5" width="14" height="16" rx="3.500" fill="#facc15" stroke="${LINE}" stroke-width="1.500"/><circle cy="1" r="3.500" fill="#ef2222"/><path d="M-3.500 7.500h7" stroke="${LINE}" stroke-width="1.800"/>`],
};
for (const [name, [color, icon]] of Object.entries(PICKUPS)) {
  await save(`pickup-${name}`, `<g transform="translate(24 24)"><rect x="-18" y="-19" width="36" height="36" rx="11" fill="${color}" stroke="${LINE}" stroke-width="3"/>
    <path d="M-10-14.500H3" stroke="#fff" stroke-width="2.500" opacity=".6" stroke-linecap="round"/><g transform="translate(0 -.5) scale(1.050)">${icon}</g></g>`);
}
// ── Hats: 48 wide, standing on the bottom edge ──
const HATS = {
  crown: `<path d="M9 34V13l8 8 7-13 7 13 8-8v21z" fill="#ffc928" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/><path d="M10.500 29h27" stroke="#d98e00" stroke-width="3"/><circle cx="24" cy="21" r="3" fill="#ff3d5e"/><circle cx="15" cy="25" r="2" fill="#3d8bff"/><circle cx="33" cy="25" r="2" fill="#3d8bff"/>`,
  party: `<path d="M12 35L24 6l12 29z" fill="#ff5c8a" stroke="${LINE}" stroke-width="3" stroke-linejoin="round"/><path d="M20 17l8 5M16.500 25l14 7.500" stroke="#ffe14a" stroke-width="3.500"/><circle cx="24" cy="6" r="4.500" fill="#fff" stroke="${LINE}" stroke-width="2"/>`,
  halo: `<ellipse cx="24" cy="16" rx="15" ry="5" fill="none" stroke="${LINE}" stroke-width="7.500"/><ellipse cx="24" cy="16" rx="15" ry="5" fill="none" stroke="#ffe14a" stroke-width="4"/>`,
  bow: `<g stroke="${LINE}" stroke-width="3" stroke-linejoin="round" fill="#ff4d6d"><path d="M24 26L8 17v18z"/><path d="M24 26l16-9v18z"/><circle cx="24" cy="26" r="5" fill="#ff8aa0"/></g>`,
};
for (const [name, body] of Object.entries(HATS)) await save(`hat-${name}`, body, { h: 38 });
await save('shadow', `<ellipse cx="24" cy="8" rx="22" ry="7" fill="${LINE}" opacity=".32"/>`, { h: 16 });
console.log('art drawn');
