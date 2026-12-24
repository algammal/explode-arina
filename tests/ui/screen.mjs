// The joystick lets go when it should, controls sit under the thumbs, and nothing hides under a notch.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const site = await serve();
const browser = await chromium.launch();
async function match(width, height, insets) {
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.addInitScript(() => {
    const assign = Object.assign;
    Object.assign = function (target, ...from) {
      if (from[0]?.arena && 'screenShake' in from[0]) window.game = target;
      return assign.call(this, target, ...from);
    };
  });
  const cdp = await context.newCDPSession(page);
  if (insets) await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets });
  await page.goto(site.url);
  await page.getByText('START').tap();
  await page.waitForFunction(() => window.game?.status === 'PLAYING', null, { timeout: 9000 });
  await page.evaluate(() => {
    game.enemies[0].speed = 0; game.enemies[0].maxBombs = 0;
    game.arena = game.arena.map((r, y) => r.map((c, x) => (x && y && x < 10 && y < 12 ? 0 : c))); // open floor
  });
  const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
  return { context, page, touch };
}
const centre = async locator => { const b = await locator.boundingBox(); return { x: b.x + b.width / 2, y: b.y + b.height / 2 }; };
const standsStill = async page => {
  await page.waitForTimeout(350); // finish the step under way
  const at = () => page.evaluate(() => JSON.stringify(game.player.position));
  const before = await at();
  await page.waitForTimeout(500);
  return before === await at();
};

try {
  for (const [name, letGo] of [
    ['pause', async page => {
      await page.evaluate(() => window.dispatchEvent(new Event('blur')));
      await page.getByText('PAUSED').first().waitFor();
      await page.getByRole('button', { name: 'RESUME' }).click(); // a mouse, so the finger stays down
      await page.getByText('PAUSED').first().waitFor({ state: 'detached' });
    }],
    ['turning the phone', page => page.setViewportSize({ width: 664, height: 390 })],
  ]) {
    const { context, page, touch } = await match(390, 664);
    const home = await centre(page.getByTestId('joystick'));
    await touch('touchStart', { x: 150, y: 560, id: 1 });
    await touch('touchMove', { x: 150, y: 590, id: 1 });
    await page.waitForFunction(() => game.player.position.y > 1.2);
    await letGo(page); // the finger never reports leaving
    assert.ok(await standsStill(page), `${name}: the character keeps walking`);
    if (name === 'pause') assert.deepEqual(await centre(page.getByTestId('joystick')), home, 'the joystick goes home');
    await context.close();
  }
  console.log('ok: the joystick lets go on pause and when the phone turns');

  for (const [w, h] of [[390, 664], [800, 1280], [1180, 820], [1024, 768], [844, 390]]) {
    const { context, page } = await match(w, h);
    const stick = await centre(page.getByTestId('joystick'));
    const bomb = await centre(page.getByRole('button', { name: 'BOMB' }));
    assert.ok(stick.x <= 90 && w - bomb.x <= 90, `${w}x${h}: stick ${stick.x}, bomb ${w - bomb.x} from the edge`);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/screen-${w}x${h}.png` });
    const action = await page.evaluate(() => {
      for (let e = document.querySelector('img[src*="floor"], img'); e; e = e.parentElement) if (getComputedStyle(e).touchAction === 'none') return true;
      return false;
    });
    assert.ok(action, 'swiping on the board does not move the page');
    await context.close();
  }
  console.log('ok: controls sit in the corners on every screen');

  for (const [w, h, insets] of [
    [390, 844, { top: 47, bottom: 34, left: 0, right: 0 }],
    [844, 390, { top: 0, bottom: 21, left: 47, right: 47 }],
  ]) {
    const { context, page } = await match(w, h, insets);
    const inside = async (locator, what) => {
      const b = await locator.boundingBox();
      assert.ok(b.x >= insets.left - 0.5 && b.y >= insets.top - 0.5 && b.x + b.width <= w - insets.right + 0.5 && b.y + b.height <= h - insets.bottom + 0.5,
        `${w}x${h}: ${what} is under the notch or home bar ${JSON.stringify(b)}`);
    };
    await inside(page.getByTestId('joystick'), 'joystick');
    await inside(page.getByRole('button', { name: 'BOMB' }).locator('> *').first(), 'BOMB');
    await inside(page.getByRole('button', { name: 'Pause' }), 'pause');
    const zone = await page.getByTestId('stick-zone').boundingBox();
    assert.ok(Math.abs(zone.x) < 1 && Math.abs(zone.y + zone.height - h) < 1, 'the stick still works from the very corner');
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/notch-${w}x${h}.png` });
    await page.getByRole('button', { name: 'Pause' }).tap();
    await inside(page.getByRole('button', { name: 'RESUME' }), 'RESUME');
    await inside(page.getByRole('button', { name: 'EXIT MATCH' }), 'EXIT MATCH');
    await context.close();
  }
  console.log('ok: everything stays clear of the notch and the home bar');
} finally {
  await browser.close();
  site.close();
}
