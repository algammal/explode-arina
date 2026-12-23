// The Ember Knight is the second character: chosen in the settings, seen from every side in a match.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const site = await serve();
const browser = await chromium.launch();
try {
  for (const [name, width, height] of [['phone', 390, 664], ['small', 360, 560], ['laptop', 1366, 650]]) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
    await page.addInitScript(() => {
      const assign = Object.assign;
      Object.assign = function (target, ...from) {
        if (from[0]?.arena && 'screenShake' in from[0]) window.game = target;
        return assign.call(this, target, ...from);
      };
    });
    const shot = what => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/knight-${name}-${what}.png` });
    const pictures = () => page.evaluate(() => [...document.querySelectorAll('img')].map(i => i.src).join(' '));
    await page.goto(site.url);
    await page.getByRole('button', { name: 'My character' }).click();
    const names = await page.getByRole('radio').evaluateAll(all => all.slice(0, 3).map(r => r.getAttribute('aria-label')));
    assert.deepEqual(names, ['Shadow Ninja', 'Ember Knight', 'Little Witch']);
    for (const outfit of ['Ruby', 'Ocean', 'Gold', 'Classic']) {
      await page.getByRole('radio', { name: 'Ember Knight' }).click();
      await page.getByRole('radio', { name: outfit, exact: true }).click();
      await page.waitForTimeout(350);
      await shot(`outfit-${outfit}`);
    }
    await page.getByRole('radio', { name: 'Crown' }).click();
    await page.waitForTimeout(300);
    await shot('crown');
    await page.getByRole('radio', { name: 'No hat' }).click();
    await page.getByRole('button', { name: 'DONE' }).click();
    await page.reload();
    await page.getByText('▶  START').click();
    await page.waitForFunction(() => window.game?.status === 'PLAYING', null, { timeout: 9000 });
    await page.evaluate(() => { game.enemies[0].speed = 0; game.enemies[0].maxBombs = 0; });
    assert.equal(await page.evaluate(() => game.player.characterId), 'ember-knight');
    for (const [key, side] of [['ArrowRight', 'right'], ['ArrowLeft', 'right'], ['ArrowDown', 'down'], ['ArrowUp', 'up']]) {
      await page.keyboard.down(key);
      await page.waitForTimeout(140);
      await shot(key);
      assert.equal(await page.evaluate(() => game.player.facingDirection), key.slice(5).toUpperCase(), side);
      assert.match(await pictures(), new RegExp(`knight/classic-(walk|idle)-${side}`));
      await page.keyboard.up(key);
      await page.waitForTimeout(350);
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('ok: the knight is second, keeps his outfit and walks in every direction');
} finally {
  await browser.close();
  site.close();
}
