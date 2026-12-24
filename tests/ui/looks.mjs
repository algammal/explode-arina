// The settings panel: pick a look, see it in the game, keep it after a refresh.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const site = await serve();
const browser = await chromium.launch();
const floors = page => page.evaluate(() => [...document.querySelectorAll('img')].map(i => i.src).filter(s => /floor-/.test(s)));

try {
  for (const [name, width, height, computer] of [['phone', 390, 664, false], ['small', 360, 560, false], ['sideways', 844, 390, false], ['laptop', 1366, 650, true]]) {
    const page = await browser.newPage({ viewport: { width, height }, isMobile: !computer, hasTouch: !computer, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => r.status() >= 400 && errors.push(r.url()));
    await page.addInitScript(() => {
      localStorage.setItem('bomb-duel:progress', '{"level":20,"xp":0}');
      const assign = Object.assign;
      Object.assign = function (target, ...from) {
        if (from[0]?.arena && 'screenShake' in from[0]) window.game = target;
        return assign.call(this, target, ...from);
      };
    });
    const shot = what => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/look-${name}-${what}.png` });
    const start = page.getByText('▶  START');
    await page.goto(site.url);
    await start.waitFor();
    await shot('home');

    for (const look of ['Grass', 'Sand', 'Cyber City', 'Volcanic Arena']) {
      await page.getByRole('button', { name: 'Settings' }).click();
      await page.getByRole('tab', { name: 'Arena' }).click();
      const card = page.getByRole('radio', { name: look });
      await card.click();
      assert.equal(await card.getAttribute('aria-checked'), 'true');
      assert.equal(await page.getByRole('radio', { checked: true }).count(), 2, 'one arena and one bomb');
      const done = page.getByRole('button', { name: 'DONE' });
      const box = await done.boundingBox();
      assert.ok(box.y >= 0 && box.y + box.height <= height, `${name}: DONE is off screen`);
      await shot(`settings-${look}`);
      if (computer) {
        await page.keyboard.press('Escape');
      } else await done.click();
      await done.waitFor({ state: 'detached' });
      await page.reload(); // the choice is kept
      await start.click();
      await page.waitForFunction(() => window.game?.status === 'PLAYING', null, { timeout: 9000 });
      const key = { 'Cyber City': 'cyber', 'Volcanic Arena': 'volcano' }[look] ?? look.toLowerCase();
      const boardFloor = await page.evaluate(w => [...document.querySelectorAll('img')].filter(i => i.src.includes(`floor-${w}`)).length, key);
      const otherFloor = await page.evaluate(w => [...document.querySelectorAll('img')].filter(i => /floor-/.test(i.src) && !i.src.includes(`floor-${w}`)).length, key);
      assert.ok(boardFloor > otherFloor, `${name}: the board must use ${look}: ${await floors(page)}`);
      if (process.env.SHOTS) {
        // A busy moment, for looking at.
        await page.evaluate(() => {
          game.arena[1][3] = game.arena[1][4] = game.arena[1][5] = game.arena[2][3] = game.arena[3][3] = game.arena[5][5] = game.arena[5][6] = game.arena[5][4] = game.arena[4][5] = game.arena[6][5] = game.arena[7][7] = 0;
          Object.assign(game.player, { position: { x: 3, y: 1 }, targetPosition: { x: 3, y: 1 }, invulnerableUntil: Infinity });
          Object.assign(game.enemies[0], { speed: 0, maxBombs: 0 });
          game.bombs.push(...[[1, 1, 2900], [3, 3, 1500], [7, 7, 900]].map(([x, y, timer], i) => ({ id: `s${i}`, position: { x, y }, timer, controlled: true, owner: 'enemy', ownerId: '', explosionRange: 1 })));
          ['EXTRA_LIFE', 'BOMB_RANGE', 'SPEED', 'EXTRA_BOMB', 'BOMB_CONTROL'].forEach((type, i) => { game.arena[9][1 + 2 * i] = 0; game.pickups.push({ id: `q${i}`, type, position: { x: 1 + 2 * i, y: 9 }, spawnedAt: 0 }); });
          game.explosions.push(...[[5, 5], [4, 5], [6, 5], [5, 4], [5, 6]].map(([x, y], i) => ({ id: `f${i}`, position: { x, y }, duration: 500, owner: 'enemy' })));
        });
        await page.waitForTimeout(120);
        await shot(`game-${look}`);
      }
      await page.getByRole('button', { name: 'Pause' }).click();
      await page.getByRole('button', { name: 'EXIT MATCH' }).click();
      await start.waitFor();
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('ok: all looks can be chosen, are used and are kept');
} finally {
  await browser.close();
  site.close();
}
