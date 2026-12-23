// Plays the built web version (dist/) with two real fingers. Run `npm run build:web` first.
// Needs a browser once: npx playwright install chromium-headless-shell
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const site = await serve();
const browser = await chromium.launch();
const context = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const page = await context.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => m.type() === 'error' && errors.push(m.text()));
const shots = process.env.SHOTS;
const shot = name => shots && page.screenshot({ path: `${shots}/${name}.png` });
const bombs = () => page.evaluate(() => document.body.innerText.match(/\b\d\/\d\b/)?.[0]);
const waitBombs = text => page.waitForFunction(t => document.body.innerText.includes(t), text, { timeout: 5000 });

try {
  // Start with saved progress: it must show up in the match.
  await context.addInitScript(() => localStorage.setItem('explode-arena:progress', '{"level":2,"xp":30}'));
  await page.goto(site.url);
  await page.getByText('START').tap();
  await page.getByText('LV 2').waitFor();
  await page.waitForTimeout(3600);
  await shot('start');

  const cdp = await context.newCDPSession(page);
  const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  const box = await page.getByRole('button', { name: 'BOMB' }).boundingBox();
  const bomb = { x: box.x + box.width / 2, y: box.y + box.height / 2, id: 2 };
  const stick = { x: 118, y: bomb.y, id: 1 };
  const pushed = { ...stick, x: stick.x + 30 };

  // Thumb one holds the joystick right, thumb two drops a bomb.
  await touch('touchStart', [stick]);
  await touch('touchMove', [pushed]);
  await page.waitForTimeout(250);
  assert.equal(await bombs(), '0/1');
  await touch('touchStart', [pushed, bomb]);
  await touch('touchEnd', [pushed]);
  await waitBombs('1/1');
  await shot('bomb-while-moving');
  await touch('touchEnd', []);
  await waitBombs('0/1');

  // Very quick taps count too.
  await page.touchscreen.tap(bomb.x, bomb.y);
  await waitBombs('1/1');
  assert.deepEqual(errors, []);
  console.log('ok: saved level shown, bomb while moving, quick tap, no errors');
} finally {
  await browser.close();
  site.close();
}
