// What the game tester asked for: help, clear XP, visible bombs, and a scoreboard that is right at once.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const site = await serve();
const browser = await chromium.launch();
const shots = process.env.SHOTS;
async function open(width, height, phone = true) {
  const context = await browser.newContext({ viewport: { width, height }, ...(phone ? { hasTouch: true, isMobile: true } : {}) });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(() => {
    const assign = Object.assign;
    Object.assign = function (target, ...from) {
      if (from[0]?.arena && 'screenShake' in from[0]) window.game = target;
      return assign.call(this, target, ...from);
    };
  });
  await page.goto(site.url);
  await page.getByText('START').waitFor();
  const shot = name => shots && page.screenshot({ path: `${shots}/${name}-${width}x${height}.png` });
  return { context, page, errors, shot };
}
const inside = async (page, locator, what) => {
  const b = await locator.boundingBox();
  const { width, height } = page.viewportSize();
  assert.ok(b && b.x >= -1 && b.y >= -1 && b.x + b.width <= width + 1 && b.y + b.height <= height + 1, `${what} is on the screen: ${JSON.stringify(b)}`);
};
const playing = page => page.waitForFunction(() => window.game?.status === 'PLAYING', null, { timeout: 9000 });

try {
  for (const [w, h, phone] of [[390, 844, true], [360, 640, true], [320, 568, true], [844, 390, true], [280, 653, true], [1280, 720, false]]) {
    const { context, page, errors, shot } = await open(w, h, phone);
    await shot('home');
    await inside(page, page.getByText('START'), `${w}x${h} START`);
    const help = page.getByRole('button', { name: 'How to play' });
    await inside(page, help, `${w}x${h} help button`);
    await help.click();
    await page.getByText('HOW TO PLAY', { exact: true }).waitFor();
    for (const words of ['Extra bomb', 'Bigger blast', 'Speed', 'Remote', 'Extra life']) assert.equal(await page.getByText(words, { exact: true }).count(), 1, words);
    await inside(page, page.getByText('DONE'), `${w}x${h} DONE`);
    await shot('help');
    await page.getByText('DONE').click();
    await page.getByText('HOW TO PLAY', { exact: true }).waitFor({ state: 'detached' });

    await page.getByText('START').click();
    await page.getByText('First to 2 wins takes the match').waitFor();
    if (phone) await page.getByRole('button', { name: 'BOMB' }).tap(); else await page.keyboard.press('Space');
    await page.getByText('Bombs work after FIGHT!').waitFor({ timeout: 1000 });
    await shot('countdown');
    await playing(page);
    assert.equal(await page.evaluate(() => game.bombs.length), 0, 'an early press lays no bomb');

    // The enemy's bomb is marked, and a bomb is in front of whoever stands on it.
    await page.evaluate(() => {
      const [e] = game.enemies; e.maxBombs = 0; e.speed = 0; e.position = { x: 5, y: 3 }; e.targetPosition = { x: 5, y: 3 };
      game.arena = game.arena.map((r, y) => r.map((c, x) => (c === 2 || (x < 10 && y < 12 && x && y && (x % 2 || y % 2)) ? 0 : c)));
      game.player.hasBombControl = true; game.player.position = { x: 3, y: 5 }; game.player.targetPosition = { x: 3, y: 5 };
      game.bombs.push({ id: 'theirs', position: { x: 5, y: 3 }, timer: 3000, explosionRange: 1, owner: 'enemy', ownerId: e.id, controlled: false });
      game.bombs.push({ id: 'mine', position: { x: 3, y: 5 }, timer: 3000, explosionRange: 1, owner: 'player', ownerId: 'player-1', controlled: true });
      game.pickups.push({ id: 'p', position: { x: 3, y: 5 }, type: 'BOMB_CONTROL', spawnedAt: 0 });
    });
    await page.getByText('Your bombs wait until you press BOOM').waitFor();
    assert.equal(await page.getByTestId('enemy-bomb').count(), 1, 'only the bomb of the enemy is marked');
    await page.waitForTimeout(250);
    await shot('bombs');
    const boom = page.getByRole('button', { name: 'BOOM' });
    const [a, b, c] = [await page.getByTestId('joystick').boundingBox(), await boom.locator('> *').first().boundingBox(), await page.getByRole('button', { name: 'BOMB' }).locator('> *').first().boundingBox()];
    if (phone && w >= 320) assert.ok(a.x + a.width <= b.x + 1 && b.x + b.width <= c.x + 1, `${w}x${h}: controls apart ${JSON.stringify([a, b, c])}`);

    // A lost heart is seen, and after the last one the circle fills at once.
    await page.evaluate(() => { game.bombs = []; game.player.health = 2; });
    await page.evaluate(() => { game.explosions.push({ id: 'x', position: { x: 3, y: 5 }, duration: 300, owner: 'enemy' }); });
    await page.getByTestId('lost-heart').waitFor({ timeout: 1000 });
    await shot('hit');
    await page.waitForTimeout(1900);
    await page.evaluate(() => { game.explosions.push({ id: 'y', position: { x: 3, y: 5 }, duration: 300, owner: 'enemy' }); });
    await page.getByText('CONTINUE').waitFor();
    await inside(page, page.getByText('CONTINUE'), `${w}x${h} CONTINUE`);
    assert.equal(await page.getByTestId('xp-gained').count(), 1, 'the new XP is marked on the bar');
    assert.match(await page.locator('body').innerText(), /0 → \d+ \/ 700 XP/);
    assert.match(await page.locator('body').innerText(), /Fighting on \d/);
    await shot('result');
    await page.getByText('CONTINUE').click();
    await page.getByText('win this one to stay in the match').waitFor();
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`ok: ${w}x${h}`);
  }
} finally {
  await browser.close();
  site.close?.();
}
