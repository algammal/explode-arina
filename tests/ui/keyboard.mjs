// Plays on a laptop with the keyboard only, then with the mouse on the joystick.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const site = await serve();
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1366, height: 650 } });
const errors = [];
page.on('pageerror', e => errors.push(e.message));
page.on('console', m => m.type() === 'error' && errors.push(m.text()));
await page.addInitScript(() => {
  const assign = Object.assign;
  Object.assign = function (target, ...from) {
    if (from[0]?.arena && 'screenShake' in from[0]) window.game = target;
    return assign.call(this, target, ...from);
  };
});
const shot = name => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}.png` });
const key = page.keyboard;
const until = (fn, arg) => page.waitForFunction(fn, arg, { timeout: 5000 });
const tile = () => page.evaluate(() => [Math.round(game.player.position.x), Math.round(game.player.position.y)]);
const paused = () => page.getByText('PAUSED').isVisible();
/** Open floor, a harmless enemy, and the player back in the corner. */
const reset = () => page.evaluate(() => {
  game.arena.forEach(row => row.forEach((c, x) => { if (c === 2) row[x] = 0; }));
  game.enemies[0].speed = 0;
  game.enemies[0].maxBombs = 0;
  game.bombs.length = 0;
  Object.assign(game.player, { position: { x: 1, y: 1 }, targetPosition: { x: 1, y: 1 }, health: 3, activeBombs: 0 });
});

try {
  await page.goto(site.url);
  await page.getByText('▶  START').waitFor();
  await shot('keys-home');
  await key.press('Enter');
  await until(() => window.game?.status === 'PLAYING');
  assert.equal(await page.evaluate(() => [0, 1, 2].every(v => game.arena.flat().includes(v))), true, 'cell values 0, 1, 2');
  await reset();
  await shot('keys-playing');

  // Arrows and WASD, also when the letters are Arabic (only the key position counts).
  for (const [right, down, left, up] of [['ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowUp'], ['KeyD', 'KeyS', 'KeyA', 'KeyW']]) {
    await key.down(right); await until(() => game.player.position.x >= 3); await key.up(right);
    await key.down(left); await until(() => game.player.position.x === 1); await key.up(left);
    await key.down(down); await until(() => game.player.position.y >= 3); await key.up(down);
    await key.down(up); await until(() => game.player.position.y === 1); await key.up(up);
    await page.waitForTimeout(300);
    assert.deepEqual(await tile(), [1, 1]);
  }
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keydown', { key: 'ي', code: 'KeyD' })));
  await until(() => game.player.position.x >= 2);
  await page.evaluate(() => window.dispatchEvent(new KeyboardEvent('keyup', { key: 'ي', code: 'KeyD' })));

  // One Space, one bomb, even when held; Shift only works with the remote.
  await page.waitForTimeout(400);
  await reset();
  await page.evaluate(() => { game.player.maxBombs = 5; });
  await key.down('Space'); await key.down('Space'); await key.down('Space'); await key.up('Space');
  await until(() => game.bombs.length === 1);
  await key.press('ShiftLeft');
  await page.waitForTimeout(100);
  assert.equal(await page.evaluate(() => game.bombs.length), 1);
  await page.evaluate(() => { game.bombs.length = 0; game.player.activeBombs = 0; game.player.hasBombControl = true; });
  for (const code of ['ShiftLeft', 'ShiftRight', 'KeyE']) {
    await key.press('Space');
    await until(() => game.bombs.some(b => b.controlled));
    if (code === 'ShiftLeft') await shot('keys-remote');
    await page.evaluate(() => { game.player.health = 3; });
    await key.press(code);
    await until(() => game.bombs.length === 0);
  }

  // Esc and P pause and go on. Space on the pause screen does nothing, Enter resumes.
  await page.waitForTimeout(700);
  await reset();
  for (const code of ['Escape', 'KeyP']) {
    await key.press(code); await page.getByText('PAUSED').waitFor();
    await key.press(code); await page.getByText('PAUSED').waitFor({ state: 'detached' });
  }
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByText('PAUSED').waitFor();
  await key.press('Space');
  await key.press('ArrowRight');
  await page.waitForTimeout(200);
  assert.ok(await paused(), 'Space must not resume');
  await key.press('Enter');
  await page.getByText('PAUSED').waitFor({ state: 'detached' });
  await page.waitForTimeout(300);
  assert.deepEqual(await tile(), [1, 1]);
  assert.equal(await page.evaluate(() => game.bombs.length), 0);
  await key.press('Space');
  await until(() => game.bombs.length === 1);
  assert.ok(!(await paused()), 'Space drops a bomb after Pause was clicked');

  // A held key is let go when the window loses focus.
  await reset();
  await key.down('ArrowRight');
  await until(() => game.player.position.x > 1);
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.getByText('PAUSED').waitFor();
  await key.press('Enter');
  await page.waitForTimeout(400);
  const stopped = await tile();
  await page.waitForTimeout(400);
  assert.deepEqual(await tile(), stopped);
  await key.up('ArrowRight');

  // The mouse on the joystick still works.
  await reset();
  const stick = await page.getByTestId('joystick').boundingBox();
  const [x, y] = [stick.x + stick.width / 2, stick.y + stick.height / 2];
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y + 40, { steps: 4 });
  await until(() => game.player.position.y >= 3);
  await page.mouse.up();

  // The result screen survives bombing on, and Enter continues.
  await page.evaluate(() => { game.player.health = 1; game.player.lives = 1; game.explosions.push({ id: 'x', duration: 500, owner: 'enemy', position: { x: Math.round(game.player.position.x), y: Math.round(game.player.position.y) } }); });
  await page.getByText('GAME LOST').first().waitFor();
  await page.getByRole('button', { name: 'CONTINUE' }).waitFor();
  for (let i = 0; i < 5; i++) await key.press('Space');
  assert.ok(await page.getByRole('button', { name: 'CONTINUE' }).isVisible(), 'Space must not skip the result');
  await key.press('Enter');
  await page.getByText('ROUND 1 · GAME 2').waitFor();

  // Browser shortcuts stay free.
  assert.equal(await page.evaluate(() => {
    const e = new KeyboardEvent('keydown', { code: 'KeyS', ctrlKey: true, cancelable: true });
    window.dispatchEvent(e);
    return e.defaultPrevented;
  }), false);
  assert.deepEqual(errors, []);
  console.log('ok: keyboard, pause keys, result screen, joystick with the mouse');
} finally {
  await browser.close();
  site.close();
}
