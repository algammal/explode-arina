// The joystick jumps to the thumb anywhere in the lower left, and a gamepad plays the whole game.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const site = await serve();
const browser = await chromium.launch();
const near = (a, b, what) => assert.ok(Math.abs(a - b) <= 2, `${what}: ${a} is not ${b}`);
const spy = () => {
  const assign = Object.assign;
  Object.assign = function (target, ...from) {
    if (from[0]?.arena && 'screenShake' in from[0]) window.game = target;
    return assign.call(this, target, ...from);
  };
};
const playing = page => page.waitForFunction(() => window.game?.status === 'PLAYING', null, { timeout: 9000 });
const calm = page => page.evaluate(() => { game.enemies[0].speed = 0; game.enemies[0].maxBombs = 0; });

try {
  for (const [name, width, height] of [['phone', 390, 664], ['small', 360, 560], ['sideways', 750, 331]]) {
    const context = await browser.newContext({ viewport: { width, height }, hasTouch: true, isMobile: true });
    const page = await context.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    await page.addInitScript(spy);
    await page.goto(site.url);
    await page.getByText('START').tap();
    await playing(page);
    await calm(page);
    const cdp = await context.newCDPSession(page);
    const touch = (type, ...touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints });
    const centre = async () => { const b = await page.getByTestId('joystick').boundingBox(); return [b.x + b.width / 2, b.y + b.height / 2]; };
    const home = await centre();
    const zone = await page.getByTestId('stick-zone').boundingBox();
    near(zone.x, 0, 'zone left'); near(zone.y + zone.height, height, 'zone bottom');
    const pause = await page.getByRole('button', { name: 'Pause' }).boundingBox();
    assert.ok(pause.y + pause.height <= zone.y || pause.x >= zone.x + zone.width, `${name}: the zone covers the pause button`);

    for (const [x, y] of [[zone.x + 30, zone.y + 12], [zone.width * 0.55, height - 70], [40, height - 20]]) {
      await page.waitForTimeout(500); // the last swipe is remembered for 250 ms, and its step has to end
      await page.evaluate(() => { game.player.position = { x: 1, y: 1 }; game.player.targetPosition = { x: 1, y: 1 }; });
      await touch('touchStart', { x, y, id: 1 });
      await page.waitForFunction(([x, y]) => {
        const b = document.querySelector('[data-testid="joystick"]').getBoundingClientRect();
        return Math.hypot(b.x + b.width / 2 - x, b.y + b.height / 2 - y) < 3;
      }, [x, y], { timeout: 1000 });
      const [cx, cy] = await centre();
      near(cx, x, `${name} stick x`); near(cy, y, `${name} stick y`);
      assert.equal(await page.evaluate(() => game.player.movingDirection), null, 'a resting thumb stands still');
      // Chrome itself holds back the first 15 pixels of a touch; after that every small move counts.
      await touch('touchMove', { x: x + 18, y, id: 1 });
      await page.waitForFunction(() => game.player.facingDirection === 'RIGHT' && game.player.position.x > 1);
      await touch('touchMove', { x, y: y + 9, id: 1 });
      await page.waitForFunction(() => game.player.facingDirection === 'DOWN');
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/stick-${name}.png` });
      await touch('touchEnd');
      await page.waitForTimeout(80);
      const back = await centre();
      near(back[0], home[0], 'home x'); near(back[1], home[1], 'home y');
    }
    // Both buttons work inside and beside the zone while the other thumb steers.
    await page.evaluate(() => { game.player.hasBombControl = true; });
    const boom = page.getByRole('button', { name: 'BOOM' });
    await boom.waitFor();
    for (const button of [boom, page.getByRole('button', { name: 'BOMB' })]) {
      const b = await button.boundingBox();
      assert.ok(await page.evaluate(([x, y]) => !document.elementFromPoint(x, y).closest('[data-testid="stick-zone"]'), [b.x + b.width / 2, b.y + b.height / 2]), 'buttons lie above the zone');
    }
    assert.deepEqual(errors, []);
    await context.close();
  }
  console.log('ok: the joystick comes to the thumb and goes home again');

  const page = await browser.newPage({ viewport: { width: 1366, height: 650 } });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(spy);
  await page.addInitScript(() => {
    const pad = window.pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false })) };
    navigator.getGamepads = () => [null, pad];
  });
  const press = async (button, ms = 60) => {
    await page.evaluate(b => { pad.buttons[b].pressed = true; }, button);
    await page.waitForTimeout(ms);
    await page.evaluate(b => { pad.buttons[b].pressed = false; }, button);
    await page.waitForTimeout(60);
  };
  await page.goto(site.url);
  await page.getByText('START').waitFor();
  await page.waitForTimeout(500);
  await press(0); // A starts
  await playing(page);
  await calm(page);
  assert.equal(await page.getByTestId('stick-zone').count(), 0, 'computers keep the joystick in place');
  await page.evaluate(() => { game.arena = game.arena.map(r => r.map(c => (c === 2 || c === 'BLOCK' ? 0 : c))); });
  await page.evaluate(() => { pad.axes[0] = 0.12; });
  await page.waitForTimeout(200);
  assert.equal(await page.evaluate(() => game.player.position.x), 1, 'a worn stick does nothing');
  await page.evaluate(() => { pad.axes[0] = 0.9; });
  await page.waitForFunction(() => game.player.position.x > 1);
  await page.evaluate(() => { pad.axes[0] = 0; });
  await page.waitForTimeout(400);
  await press(14, 500); // arrow left
  assert.equal(await page.evaluate(() => Math.round(game.player.position.x)), 1);
  await press(0);
  assert.equal(await page.evaluate(() => game.bombs.length), 1, 'A drops one bomb');
  await press(9);
  await page.getByText('PAUSED').first().waitFor();
  await press(0);
  assert.ok(await page.getByText('PAUSED').first().isVisible(), 'A does not leave the pause screen');
  await press(9);
  await page.getByText('PAUSED').first().waitFor({ state: 'hidden' });
  await page.evaluate(() => { game.bombs.length = 0; game.player.health = 1; game.explosions.push({ id: 'x', duration: 500, owner: 'enemy', position: { x: 1, y: 1 } }); });
  await page.getByRole('button', { name: 'CONTINUE' }).waitFor();
  for (let i = 0; i < 4; i++) await press(0);
  assert.ok(await page.getByRole('button', { name: 'CONTINUE' }).isVisible(), 'bombing on does not skip the result');
  await press(9);
  await page.getByText('ROUND 1 · GAME 2').waitFor();
  assert.deepEqual(errors, []);
  console.log('ok: a gamepad starts, walks, bombs, pauses and continues');
} finally {
  await browser.close();
  site.close();
}
