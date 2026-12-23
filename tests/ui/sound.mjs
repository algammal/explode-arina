// Sound in the browser: silent until the first touch, the right sound at the right moment, and mute.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const site = await serve();
const browser = await chromium.launch();
const LENGTHS = { click: 0.06, place: 0.18, boom: 1.1, pickup: 0.36, hit: 0.32, strike: 0.2, tick: 0.16, go: 0.5, win: 1.25, lose: 1.2 };

try {
  for (const computer of [true, false]) {
    const page = await browser.newPage({ viewport: computer ? { width: 1366, height: 650 } : { width: 390, height: 664 }, isMobile: !computer, hasTouch: !computer });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', r => r.status() >= 400 && errors.push(r.url()));
    await page.addInitScript(lengths => {
      window.heard = [];
      window.contexts = [];
      const Real = window.AudioContext;
      window.AudioContext = class extends Real { constructor(...a) { super(...a); window.contexts.push(this); } };
      const start = AudioBufferSourceNode.prototype.start;
      AudioBufferSourceNode.prototype.start = function (...a) {
        window.heard.push(Object.keys(lengths).find(k => Math.abs(lengths[k] - this.buffer.duration) < 0.005) ?? this.buffer.duration);
        return start.apply(this, a);
      };
      const assign = Object.assign;
      Object.assign = function (target, ...from) {
        if (from[0]?.arena && 'screenShake' in from[0]) window.game = target;
        return assign.call(this, target, ...from);
      };
    }, LENGTHS);
    const button = name => page.getByRole('button', { name });
    const press = async name => (computer ? button(name).click() : button(name).tap());
    const heard = (...ids) => page.waitForFunction(want => want.every(id => heard.includes(id)), ids, { timeout: 5000 });
    const clear = () => page.evaluate(() => { heard.length = 0; });
    const list = () => page.evaluate(() => heard);

    await page.goto(site.url);
    await page.getByText('▶  START').waitFor();
    await page.waitForTimeout(500);
    assert.equal(await page.evaluate(() => contexts.length), 0, 'nothing happens before the first touch');
    await (computer ? page.getByText('▶  START').click() : page.getByText('▶  START').tap());
    await heard('click', 'tick', 'go');
    assert.deepEqual((await list()).filter(s => s === 'tick').length, 3);
    assert.equal(await page.evaluate(() => contexts[0].state), 'running');
    await clear();
    if (computer) await page.keyboard.press('Space'); else await button('BOMB').tap();
    await heard('place');
    await page.evaluate(() => { game.enemies[0].speed = 0; game.enemies[0].maxBombs = 0; game.bombs[0].timer = 50; });
    await heard('boom', 'hit');
    await page.evaluate(() => game.pickups.push({ id: 's', type: 'SPEED', position: { x: 1, y: 1 }, spawnedAt: 0 }));
    await heard('pickup');

    // Mute on the pause screen: silence, and it is remembered.
    await press('Pause');
    await press('SOUND ON');
    await button('SOUND OFF').waitFor();
    await press('RESUME');
    await clear();
    if (computer) await page.keyboard.press('Space'); else await button('BOMB').tap();
    await page.waitForFunction(() => game.bombs.length > 0);
    await page.waitForTimeout(200);
    assert.deepEqual(await list(), []);
    if (computer) {
      await page.keyboard.press('m');
      await heard('click');
      await page.evaluate(() => { game.player.invulnerableUntil = Infinity; game.enemies[0].health = 1; game.explosions.push({ id: 'w', duration: 500, owner: 'player', position: { x: Math.round(game.enemies[0].position.x), y: Math.round(game.enemies[0].position.y) } }); });
      await heard('boom', 'strike', 'win');
    } else {
      await page.reload();
      await button('Turn sound on').tap();
      await heard('click');
      await button('Settings').tap();
      await page.getByRole('tab', { name: 'Sound' }).tap();
      assert.equal(await page.getByRole('radio', { name: 'Medium' }).getAttribute('aria-checked'), 'true');
      await page.getByRole('radio', { name: 'Low' }).tap();
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/sound-tab.png` });
      await page.getByRole('radio', { name: 'Off' }).tap();
      await clear();
      await button('DONE').tap();
      await button('Turn sound on').waitFor();
      if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/sound-home.png` });
      assert.deepEqual(await list(), []);
      // M is a letter while typing a name.
      await button('My character').tap();
      await page.getByRole('textbox').tap();
      await page.keyboard.type('mm');
      await button('DONE').tap();
      await button('Turn sound on').waitFor();
    }
    assert.deepEqual(errors, []);
    await page.close();
  }
  console.log('ok: silent before the first touch, every sound at its moment, mute is kept');
} finally {
  await browser.close();
  site.close();
}
