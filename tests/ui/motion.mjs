// Animations: they run, they stand still on pause, and a slow device setting removes shake and flash.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const site = await serve();
const browser = await chromium.launch();

async function play(reducedMotion) {
  const context = await browser.newContext({ viewport: { width: 1366, height: 650 }, reducedMotion });
  await context.addInitScript(() => {
    const assign = Object.assign;
    Object.assign = function (target, ...from) {
      if (from[0]?.arena && 'screenShake' in from[0]) window.game = target;
      return assign.call(this, target, ...from);
    };
  });
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  await page.goto(site.url);
  await page.getByText('▶  START').click();
  await page.waitForFunction(() => window.game?.status === 'PLAYING', null, { timeout: 9000 });
  await page.evaluate(() => {
    for (const [x, y] of [[1, 1], [2, 1], [3, 1], [4, 1], [5, 1], [1, 2], [1, 3], [3, 2], [3, 3], [5, 2]]) game.arena[y][x] = 0;
    game.arena[1][6] = 2; game.arena[3][3] = 2;
    Object.assign(game.enemies[0], { speed: 0, maxBombs: 0, position: { x: 5, y: 1 }, targetPosition: { x: 5, y: 1 }, health: 1 });
    game.pickups.push({ id: 'p', type: 'SPEED', position: { x: 1, y: 3 }, spawnedAt: 0 });
  });
  return page;
}
const top = { x: 419, y: 17, width: 336, height: 200 };
const film = async (page, name, count, gap) => {
  for (let i = 0; i < count; i++) {
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/film-${name}-${i}.png`, clip: top });
    await page.waitForTimeout(gap);
  }
};
/** Watches how far the board moves away from its place, and whether it lights up. */
const watchBlast = page => page.evaluate(() => new Promise(done => {
  const el = [...document.querySelectorAll('div')].find(e => getComputedStyle(e).overflow === 'hidden' && Math.abs(e.offsetWidth / e.offsetHeight - 11 / 13) < 0.02 && e.offsetHeight > 150);
  let far = 0, flash = false;
  const from = performance.now();
  const look = () => {
    const m = new DOMMatrix(getComputedStyle(el).transform);
    far = Math.max(far, Math.abs(m.e), Math.abs(m.f));
    flash ||= [...el.children].some(c => getComputedStyle(c).backgroundColor === 'rgb(255, 246, 216)');
    performance.now() - from < 900 ? requestAnimationFrame(look) : done({ far, flash, rest: Math.abs(m.e) + Math.abs(m.f) });
  };
  look();
}));

try {
  let page = await play('no-preference');

  // Paused: nothing on the board moves (the characters' own blinking pictures aside).
  await page.keyboard.press('Space');
  await page.waitForTimeout(250);
  await page.keyboard.press('Escape');
  await page.getByText('PAUSED').waitFor();
  const looks = () => page.evaluate(() => [...document.querySelectorAll('div')].map(e => e.style.transform).filter(t => /scale|rotate/.test(t)).join('|'));
  const before = await looks();
  await page.waitForTimeout(500);
  assert.equal(await looks(), before, 'a pause must freeze the animations');
  await page.keyboard.press('Escape');
  await page.waitForTimeout(300);
  assert.notEqual(await looks(), before, 'and they go on afterwards');

  // The player's own bomb: hit, but alive.
  await page.evaluate(() => { game.bombs[0].timer = 60; game.bombs[0].explosionRange = 1; game.player.health = 3; });
  const [blast] = await Promise.all([watchBlast(page), film(page, 'hit', 6, 40)]);
  assert.ok(blast.far > 1 && blast.far < 10, `the board shakes a little: ${blast.far}`);
  assert.equal(blast.rest, 0, 'and comes to rest');
  assert.ok(blast.flash);
  assert.equal(await page.evaluate(() => game.player.health), 2);

  // Take the power-up, then a bomb that kills the enemy and breaks a crate.
  await page.keyboard.down('ArrowDown'); await page.waitForFunction(() => game.pickups.length === 0); await page.keyboard.up('ArrowDown');
  await film(page, 'pickup', 3, 40);
  await page.evaluate(() => {
    game.player.invulnerableUntil = Infinity; game.player.damageFlashUntil = 0;
    game.bombs.push({ id: 'k', position: { x: 4, y: 1 }, timer: 300, controlled: false, owner: 'player', ownerId: 'player-1', explosionRange: 3 },
      { id: 'c', position: { x: 3, y: 2 }, timer: 300, controlled: false, owner: 'player', ownerId: 'player-1', explosionRange: 1 });
  });
  await page.waitForFunction(() => game.status === 'VICTORY');
  assert.ok(!(await page.getByText('GAME WON!').isVisible()), 'the fall is seen before the board goes dark');
  await film(page, 'kill', 8, 60);
  await page.getByRole('button', { name: 'CONTINUE' }).waitFor();
  assert.deepEqual(page.errors, []);
  await page.context().close();

  page = await play('reduce');
  await page.keyboard.press('Space');
  await page.waitForFunction(() => game.bombs.length === 1);
  await page.evaluate(() => { game.bombs[0].timer = 60; });
  const calm = await watchBlast(page);
  assert.deepEqual([calm.far, calm.flash], [0, false], 'no shake or flash when the player asked for less movement');
  await page.context().close();
  console.log('ok: animations run, freeze on pause, and respect "reduce motion"');
} finally {
  await browser.close();
  site.close();
}
