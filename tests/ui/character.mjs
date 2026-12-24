// The character settings: name, character, outfit, hat and border, in the panel and in the match.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const site = await serve();
const browser = await chromium.launch();

try {
  for (const [name, width, height, computer] of [['phone', 390, 664, false], ['small', 360, 560, false], ['sideways', 750, 331, false], ['laptop', 1366, 650, true]]) {
    const page = await browser.newPage({ viewport: { width, height }, isMobile: !computer, hasTouch: !computer, deviceScaleFactor: 2 });
    const errors = [], loaded = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { loaded.push(r.url()); if (r.status() >= 400) errors.push(r.url()); });
    await page.addInitScript(() => {
      const assign = Object.assign;
      Object.assign = function (target, ...from) {
        if (from[0]?.arena && 'screenShake' in from[0]) window.game = target;
        return assign.call(this, target, ...from);
      };
    });
    const shot = what => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/me-${name}-${what}.png` });
    const start = page.getByText('▶  START');
    const pictures = () => page.evaluate(() => [...document.querySelectorAll('img')].map(i => i.src.split('/').pop()).join(' '));
    await page.goto(site.url);
    await start.waitFor();
    assert.ok(!loaded.some(u => /ruby|border-|\/gold-/.test(u)), 'pictures nobody chose are not downloaded');
    assert.doesNotMatch(await pictures(), /border-/, 'no border unless chosen');

    await page.getByRole('button', { name: 'My character' }).click();
    // P and Space are keys of the game, but here they are letters.
    const input = page.getByRole('textbox', { name: 'Your name' });
    await input.click();
    await page.keyboard.type('Pip W');
    assert.equal(await input.inputValue(), 'Pip W');
    for (const choice of ['Little Witch', 'Ruby', 'Crown', 'Gold border']) {
      const radio = page.getByRole('radio', { name: choice, exact: true });
      await radio.click();
      assert.equal(await radio.getAttribute('aria-checked'), 'true');
    }
    const done = await page.getByRole('button', { name: 'DONE' }).boundingBox();
    assert.ok(done.y >= 0 && done.y + done.height <= height, `${name}: DONE is off screen`);
    const typed = await input.boundingBox();
    assert.ok(typed.y >= 0 && typed.y + typed.height <= done.y, `${name}: the profile stays in sight`);
    await page.waitForTimeout(300);
    await shot('panel');
    await page.getByRole('button', { name: 'DONE' }).click();
    await page.reload(); // everything is kept
    await start.waitFor();
    await page.waitForTimeout(200);
    await page.getByText('Pip W').waitFor();
    await shot('home');

    await start.click();
    await page.waitForFunction(() => window.game?.status === 'PLAYING', null, { timeout: 9000 });
    await page.waitForTimeout(300);
    await shot('match');
    const inMatch = await pictures();
    for (const part of ['ruby-', 'border-gold', 'hat-crown']) assert.match(inMatch, new RegExp(part));
    assert.deepEqual(await page.evaluate(() => { const { characterId, speed, maxBombs, bombRange, health } = game.player; return { characterId, speed, maxBombs, bombRange, health }; }),
      { characterId: 'little-witch', speed: 5, maxBombs: 1, bombRange: 2, health: 3 });
    await page.evaluate(() => { game.enemies[0].speed = 0; game.enemies[0].maxBombs = 0; game.player.health = 1; game.explosions.push({ id: 'x', duration: 500, owner: 'enemy', position: { x: 1, y: 1 } }); });
    await page.getByText('Pip W 0 – 1 Enemy').waitFor();
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('ok: name, character, outfit, hat and border are used and kept');
} finally {
  await browser.close();
  site.close();
}
