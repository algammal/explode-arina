// Regression tests for bugs found in QA: every screen shape, Back, refresh, messages.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const site = await serve();
const browser = await chromium.launch();

/** The page exposes the live game state as window.game, caught when a new game is built. */
function exposeGame() {
  const assign = Object.assign;
  Object.assign = function (target, ...from) {
    if (from[0]?.arena && 'screenShake' in from[0]) window.game = target;
    return assign.call(this, target, ...from);
  };
}
async function match(width, height, init, computer = false) {
  const context = await browser.newContext({ viewport: { width, height }, isMobile: !computer, hasTouch: !computer });
  await context.addInitScript(exposeGame);
  if (init) await context.addInitScript(init);
  const page = await context.newPage();
  await page.goto('about:blank');
  await page.goto(site.url);
  await page.getByText('START').click();
  await page.waitForFunction(() => window.game?.status === 'PLAYING', null, { timeout: 9000 });
  return page;
}
const text = page => page.evaluate(() => document.body.innerText);
const give = (page, type) => page.evaluate(t => {
  const { x, y } = game.player.position;
  game.pickups.push({ id: `test-${t}`, type: t, position: { x: Math.round(x), y: Math.round(y) }, spawnedAt: 0 });
}, type);
const overlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

async function checkLayout(page, name) {
  const { width, height } = page.viewportSize();
  const boxes = await page.evaluate(() => {
    const box = e => { const r = e.getBoundingClientRect(); return { x: r.x, y: r.y, width: r.width, height: r.height }; };
    const label = n => document.querySelector(`[aria-label="${n}"]`);
    const all = [...document.querySelectorAll('div')];
    return {
      board: box(all.filter(e => getComputedStyle(e).overflow === 'hidden' && Math.abs(e.offsetWidth / e.offsetHeight - 11 / 13) < 0.02 && e.offsetHeight > 150)[0]),
      bomb: box(label('BOMB').firstChild), boom: box(label('BOOM').firstChild), pause: box(label('Pause')),
      stick: box(document.querySelector('[data-testid="joystick"]')),
    };
  });
  const names = Object.keys(boxes);
  for (const n of names) {
    const b = boxes[n];
    assert.ok(b.x >= -0.5 && b.y >= -0.5 && b.x + b.width <= width + 0.5 && b.y + b.height <= height + 0.5, `${name}: ${n} off screen ${JSON.stringify(b)}`);
    for (const m of names) if (m > n) assert.ok(!overlap(b, boxes[m]), `${name}: ${n} covers ${m}`);
  }
  return boxes;
}

try {
  for (const [name, w, h, computer] of [
    ['iPhone SE Safari', 375, 553], ['small Android', 360, 560], ['iPhone Safari', 393, 659], ['tall phone', 390, 844],
    ['sideways small', 667, 331], ['sideways', 750, 331], ['sideways Android', 844, 390], ['sideways large', 932, 430],
    ['tablet', 800, 1200], ['tablet sideways', 1280, 720], ['laptop', 1366, 650, true], ['large screen', 1920, 950, true],
    ['small laptop', 1024, 640, true], ['narrow window', 700, 900, true], ['tiny window', 480, 600, true], ['phone-size window', 390, 664, true], ['low window', 844, 390, true],
  ]) {
    const page = await match(w, h, undefined, computer);
    const before = await page.getByRole('button', { name: 'BOMB' }).boundingBox();
    await page.evaluate(() => { Object.assign(game.player, { hasBombControl: true, lives: 5, maxHealth: 5, health: 5, speed: 10, maxBombs: 5 }); });
    await page.getByRole('button', { name: 'BOOM' }).waitFor();
    await checkLayout(page, name);
    assert.deepEqual(await page.getByRole('button', { name: 'BOMB' }).boundingBox(), before, `${name}: BOMB must not move`);
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/fit-${w}x${h}.png` });
    // The remote really works from its button.
    await page.getByRole('button', { name: 'BOMB' }).click();
    await page.waitForFunction(() => game.bombs.some(b => b.controlled));
    await page.getByRole('button', { name: 'BOOM' }).click();
    await page.waitForFunction(() => !game.bombs.some(b => b.controlled));
    // So does the pause screen.
    await page.getByRole('button', { name: 'Pause' }).click();
    for (const label of ['RESUME', 'SOUND ON', 'EXIT MATCH']) {
      const b = await page.getByRole('button', { name: label }).boundingBox();
      assert.ok(b.x >= 0 && b.y >= 0 && b.x + b.width <= w && b.y + b.height <= h, `${name}: ${label} is off screen`);
    }
    if (process.env.SHOTS) await page.screenshot({ path: `${process.env.SHOTS}/pause-${w}x${h}.png` });
    await page.context().close();
  }
  console.log('ok: everything fits and works on 17 screen shapes');

  // Turning the phone keeps the same game going.
  let page = await match(390, 664);
  await page.evaluate(() => { game.player.bombRange = 4; game.player.hasBombControl = true; });
  for (const [w, h] of [[844, 390], [390, 664], [750, 331]]) {
    await page.setViewportSize({ width: w, height: h });
    await page.waitForTimeout(200);
    await checkLayout(page, `turned to ${w}x${h}`);
  }
  assert.equal(await page.evaluate(() => game.player.bombRange), 4);
  await page.context().close();
  console.log('ok: turning the phone keeps the game');

  // Back pauses; after leaving the match, Back leaves the site as usual.
  page = await match(390, 664);
  await page.evaluate(() => history.back());
  await page.getByText('PAUSED').waitFor();
  assert.equal(page.url(), site.url);
  await page.getByRole('button', { name: 'RESUME' }).click();
  await page.evaluate(() => window.dispatchEvent(new Event('blur')));
  await page.getByText('PAUSED').waitFor();
  await page.getByRole('button', { name: 'EXIT MATCH' }).click();
  await page.getByText('START').waitFor();
  await page.waitForTimeout(200);
  await page.goBack();
  assert.equal(page.url(), 'about:blank');
  await page.context().close();
  console.log('ok: Back and switching windows pause the match');

  // XP survives a refresh; two messages at once are both readable.
  page = await match(390, 664);
  await page.evaluate(() => { game.progression.xp = 685; });
  await give(page, 'SPEED');
  await page.waitForFunction(() => /You walk faster[\s\S]*Level Up!/.test(document.body.innerText));
  await page.reload();
  await page.getByText('LV 2').waitFor();
  assert.match(await text(page), /5 \/ 1400 XP/);
  await page.context().close();
  console.log('ok: XP survives a refresh, both messages show');

  // A damaged save never shows nonsense.
  page = await match(390, 664, () => localStorage.setItem('explode-arena:lifetime-stats', '{"matchesWon":-5,"matchesLost":"x"}'));
  await page.getByRole('button', { name: 'Pause' }).click();
  await page.getByRole('button', { name: 'EXIT MATCH' }).click();
  await page.getByText('START').waitFor();
  assert.doesNotMatch(await text(page), /-5|NaN|undefined/);
  await page.context().close();
  console.log('ok: damaged save');
} finally {
  await browser.close();
  site.close();
}
