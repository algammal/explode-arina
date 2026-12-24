// The characters with front and back views of our own: chosen in the settings, seen from every side in a match.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const site = await serve();
const browser = await chromium.launch();
try {
  const heroes = [['Ember Knight', 'knight', 'ember-knight', 'One extra heart'], ['Jade Alchemist', 'alchemist', 'jade-alchemist', 'One extra bomb'], ['Azure Rogue', 'rogue', 'azure-rogue', 'Starts with the remote'], ['Granite Boss', 'boss', 'granite-boss', 'Extra bomb and wider blast']];
  const screens = [['phone', 390, 664], ['small', 360, 560], ['laptop', 1366, 650]];
  for (const [hero, key, id, strength] of heroes) for (const [name, width, height] of screens) {
    const page = await browser.newPage({ viewport: { width, height }, deviceScaleFactor: 2 });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => { if (r.status() >= 400) errors.push(r.url()); });
    await page.addInitScript(() => {
      localStorage.setItem('bomb-duel:progress', '{"level":10,"xp":0}');
      const assign = Object.assign;
      Object.assign = function (target, ...from) {
        if (from[0]?.arena && 'screenShake' in from[0]) window.game = target;
        return assign.call(this, target, ...from);
      };
    });
    const shot = what => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${key}-${name}-${what}.png` });
    const pictures = () => page.evaluate(() => [...document.querySelectorAll('img')].map(i => i.src).join(' '));
    await page.goto(site.url);
    await page.getByRole('button', { name: 'My character' }).click();
    const names = await page.getByRole('radio').evaluateAll(all => all.slice(0, 6).map(r => r.getAttribute('aria-label')));
    assert.deepEqual(names, ['Shadow Ninja', 'Ember Knight', 'Little Witch', 'Jade Alchemist', 'Azure Rogue', 'Granite Boss']);
    for (const outfit of ['Ruby', 'Ocean', 'Gold', 'Classic']) {
      await page.getByRole('radio', { name: hero }).click();
      await page.getByRole('radio', { name: outfit, exact: true }).click();
      await page.waitForTimeout(350);
      await shot(`outfit-${outfit}`);
    }
    const says = page.getByText(strength);
    await says.waitFor();
    const line = await says.boundingBox();
    assert.ok(line.x >= 0 && line.x + line.width <= width, 'the strength fits');
    await page.getByRole('radio', { name: 'Crown' }).click();
    await page.waitForTimeout(300);
    await shot('crown');
    await page.getByRole('radio', { name: 'No hat' }).click();
    await page.getByRole('button', { name: 'DONE' }).click();
    await page.reload();
    await page.getByText('▶  START').click();
    await page.waitForFunction(() => window.game?.status === 'PLAYING', null, { timeout: 9000 });
    await page.evaluate(() => { game.enemies[0].speed = 0; game.enemies[0].maxBombs = 0; });
    assert.equal(await page.evaluate(() => game.player.characterId), id);
    assert.equal(await page.getByRole('button', { name: 'BOOM' }).count(), key === 'rogue' ? 1 : 0, 'only the rogue starts with the remote button');
    for (const [arrow, side] of [['ArrowRight', 'right'], ['ArrowLeft', 'right'], ['ArrowDown', 'down'], ['ArrowUp', 'up']]) {
      await page.keyboard.down(arrow);
      await page.waitForTimeout(140);
      await shot(arrow);
      assert.equal(await page.evaluate(() => game.player.facingDirection), arrow.slice(5).toUpperCase(), side);
      assert.match(await pictures(), new RegExp(`${key}/classic-(walk|idle)-${side}`));
      await page.keyboard.up(arrow);
      await page.waitForTimeout(350);
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('ok: knight, alchemist, rogue and boss can be chosen, keep their outfit and walk in every direction');
} finally {
  await browser.close();
  site.close();
}
