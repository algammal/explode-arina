// On a slow connection the player must be visible in every frame, from the countdown on
// and through the first step in each direction. Uses dist/ like match.mjs, or URL=...
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { chromium } from 'playwright';

const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp' };
const server = createServer(async (req, res) => {
  const name = req.url === '/' ? '/index.html' : decodeURIComponent(req.url.split('?')[0]);
  try {
    const body = await readFile(path.join(process.env.SITE ?? 'dist', path.normalize(name)));
    if (name.endsWith('.webp')) await new Promise(r => setTimeout(r, 1500)); // slow pictures
    res.writeHead(200, { 'content-type': TYPES[path.extname(name)] ?? 'application/octet-stream', 'cache-control': 'max-age=3600' }).end(body);
  } catch { res.writeHead(404).end(); }
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });

// The corner the player starts in (5 x 5 tiles): does the picture hold any ninja-coloured pixels?
async function playerVisible() {
  const png = (await page.screenshot({ clip: { x: 38, y: 122, width: 178, height: 178 } })).toString('base64');
  return page.evaluate(async src => {
    const img = new Image(); img.src = `data:image/png;base64,${src}`; await img.decode();
    const c = document.createElement('canvas'); c.width = img.width; c.height = img.height;
    const g = c.getContext('2d'); g.drawImage(img, 0, 0);
    const d = g.getImageData(0, 0, c.width, c.height).data; let n = 0;
    for (let i = 0; i < d.length; i += 4) if (d[i + 2] > d[i] + 15) n++; // the ninja is blue-green, the floor brown
    return n > 40;
  }, png);
}

try {
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.getByText('START').click({ timeout: 15000 });
  await page.waitForTimeout(150);
  const missing = [];
  const look = async (label, ms) => {
    const end = Date.now() + ms;
    let total = 0, gone = 0;
    while (Date.now() < end) { total++; if (!(await playerVisible())) gone++; }
    console.log(label, `${gone} of ${total} pictures without the player`);
    if (gone) missing.push(label);
  };
  await look('countdown', 3000);
  await page.waitForTimeout(400);
  const step = async (label, dx, dy) => {
    await page.mouse.move(118, 696); await page.mouse.down(); await page.mouse.move(118 + dx, 696 + dy);
    await look(label, 250); await page.mouse.up(); await look(`${label}, standing`, 300);
  };
  await step('right', 30, 0);
  await step('left', -30, 0);
  await step('down', 0, 30);
  await step('up', 0, -30);
  assert.deepEqual(missing, []);
  console.log('ok: player always visible on a slow connection');
} finally {
  await browser.close();
  server.close();
}
