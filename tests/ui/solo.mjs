// The solo run: from the home screen through breaks to the end, leaving it, and the normal match left alone.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const site = await serve();
const browser = await chromium.launch();
const shots = process.env.SHOTS;
async function open(width, height, phone, saved = {}) {
  const context = await browser.newContext({ viewport: { width, height }, ...(phone ? { hasTouch: true, isMobile: true } : {}) });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(String(e)));
  await page.addInitScript(saved => {
    if (!sessionStorage.seeded) { sessionStorage.seeded = 1; for (const k in saved) localStorage.setItem(k, saved[k]); }
    const assign = Object.assign;
    Object.assign = function (target, ...from) {
      if (from[0]?.arena && 'screenShake' in from[0]) window.game = target;
      return assign.call(this, target, ...from);
    };
  }, saved);
  await page.goto(site.url);
  await page.getByText('START').waitFor();
  return { context, page, errors, shot: name => shots && page.screenshot({ path: `${shots}/solo-${name}-${width}x${height}.png` }) };
}
const inside = async (page, locator, what) => {
  const b = await locator.boundingBox();
  const { width, height } = page.viewportSize();
  assert.ok(b && b.x >= -1 && b.y >= -1 && b.x + b.width <= width + 1 && b.y + b.height <= height + 1, `${what} is on the screen: ${JSON.stringify(b)}`);
};
const playing = page => page.waitForFunction(() => window.game?.status === 'PLAYING', null, { timeout: 9000 });
const text = page => page.locator('body').innerText();
const solo = page => page.getByRole('button', { name: 'Solo run' });
/** Stops the enemies, then reaches the goal. */
const clear = page => page.evaluate(() => {
  game.player.invulnerableUntil = Infinity;
  const { goal, need } = game.solo;
  if (goal === 'crates') game.tally.crates = need;
  else if (goal === 'pickups') game.tally.pickups = need;
  else if (goal === 'survive') game.tally.ms = need * 1000;
  else game.enemies.forEach(e => { e.health = 0; e.isDead = true; });
});
const saved = (page, key) => page.evaluate(k => JSON.parse(localStorage.getItem(`bomb-duel:${k}`)), key);

try {
  for (const [w, h, phone] of [[390, 844, true], [320, 568, true], [844, 390, true], [280, 653, true], [1280, 720, false]]) {
    const { context, page, errors, shot } = await open(w, h, phone);
    const [start, second] = [await page.getByText('START').boundingBox(), await solo(page).boundingBox()];
    assert.ok(second.x >= start.x + start.width || second.y >= start.y + start.height, 'the two buttons do not overlap');
    await inside(page, solo(page), `${w}x${h} solo button`);
    await shot('home');
    await solo(page).click();
    await inside(page, page.getByText('GO', { exact: false }).last(), 'GO');
    assert.equal(await page.getByRole('radio').count(), 5);
    assert.equal(await page.getByRole('radio', { name: /locked/ }).count(), 4);
    await page.getByRole('button', { name: /GO/ }).waitFor();
    await shot('panel');
    await page.getByRole('button', { name: /GO/ }).click();
    for (let stage = 1; stage <= 5; stage++) {
      await page.waitForFunction(() => game?.status === 'COUNTDOWN' && game.solo);
      await page.getByText(`STAGE ${stage}/5`).waitFor();
      if (stage === 1 || stage === 4 || stage === 5) await shot(`count${stage}`);
      await playing(page);
      if (stage === 3) await page.evaluate(() => { game.player.health = 2; game.player.maxBombs = 3; });
      if (stage === 4) assert.equal(await page.evaluate(() => game.player.maxBombs >= 3), true, 'power-ups come along');
      if (stage === 5) { await page.waitForTimeout(300); await shot('boss'); }
      if (stage === 2) await page.evaluate(() => { game.player.invulnerableUntil = Infinity; game.tally.ms = game.solo.limitMs - 200; }); // too slow
      else await clear(page);
      if (stage === 5) break;
      await page.getByText(stage === 2 ? "TIME'S UP  −1" : 'STAGE CLEARED!').waitFor();
      const offers = page.getByTestId('upgrade');
      assert.equal(await offers.count(), 3);
      await inside(page, offers.last(), `${w}x${h} last offer`);
      await inside(page, page.getByRole('button', { name: 'EXIT RUN' }), 'EXIT RUN');
      if (stage === 2) assert.equal(await page.getByLabel(/^Hearts: 2 of 3/).count(), 1);
      if (stage === 3) await page.getByRole('button', { name: 'Heal' }).waitFor();
      { const b = await page.getByText('Next, stage').boundingBox(), e = await page.getByRole('button', { name: 'EXIT RUN' }).boundingBox(); assert.ok(b.y + b.height <= e.y + 1, 'everything in the break is seen without scrolling'); }
      await shot(`break${stage}`);
      if (phone) await offers.first().click(); else await page.keyboard.press('1');
    }
    await page.getByText('RUN FINISHED!').waitFor();
    for (const words of ['NEW BEST SCORE', 'Normal is open now', '4 of 5 stages cleared']) assert.ok((await text(page)).includes(words), words);
    await inside(page, page.getByText('RUN AGAIN'), 'RUN AGAIN');
    await shot('end');
    assert.deepEqual({ ...(await saved(page, 'solo')), best: 0 }, { best: 0, bestStage: 4, runs: 1, finished: 1 });
    assert.equal(await saved(page, 'lifetime-stats'), null, 'a solo run is no match');
    assert.equal((await saved(page, 'career')).games, 0);

    // Again, and out in the middle of a stage.
    await page.getByText('RUN AGAIN').click();
    await playing(page);
    await page.getByRole('button', { name: 'Pause' }).click();
    assert.ok((await text(page)).includes('You can leave at any time'));
    await page.getByRole('button', { name: 'EXIT RUN' }).click();
    await page.getByText('best 4/5').waitFor();
    await shot('home-after');
    assert.equal(await page.getByText('LEFT THE MATCH').count(), 0);

    // The normal match is what it was.
    await page.getByText('START').click();
    await page.getByText('First to 2 wins takes the match').waitFor();
    assert.deepEqual(await page.evaluate(() => [game.solo, game.enemies.length]), [null, 1]);
    assert.ok(/ROUND 1 · GAME 1|R1 · GAME 1/.test(await text(page)));
    assert.deepEqual(errors, []);
    await context.close();
    console.log(`ok: ${w}x${h}`);
  }

  // Knocked out: the run is over, the score so far counts; leaving in a break; a double tap takes one thing.
  const { context, page } = await open(390, 664, true, { 'bomb-duel:solo': '{"best":99999,"bestStage":5,"runs":3,"finished":2}' });
  await solo(page).click();
  assert.equal(await page.getByRole('radio', { name: 'Hard' }).getAttribute('aria-checked'), 'true');
  await page.getByRole('radio', { name: 'Easy' }).click();
  await page.getByRole('button', { name: /GO/ }).click();
  await playing(page);
  await clear(page);
  await page.getByTestId('upgrade').first().dblclick();
  await page.getByText('STAGE 2/5').waitFor();
  await playing(page);
  await page.evaluate(() => { game.player.health = 1; game.player.lives = 1; game.player.invulnerableUntil = 0; const { x, y } = game.player.position; game.explosions.push({ id: 'x', position: { x, y }, duration: 300, owner: 'enemy' }); });
  await page.getByText('RUN OVER').waitFor();
  assert.ok((await text(page)).includes('Best score 99999'));
  await page.getByRole('button', { name: 'HOME' }).click();
  await page.getByText('START').waitFor();
  assert.equal(await page.getByText('SOLO RUN').count(), 0, 'the panel is closed');
  await solo(page).click();
  await page.getByRole('button', { name: /GO/ }).click();
  await playing(page);
  await clear(page);
  await page.getByRole('button', { name: 'EXIT RUN' }).click();
  await page.getByText('START').waitFor();
  assert.equal((await saved(page, 'solo')).runs, 5);
  await context.close();
  console.log('ok: losing, leaving in a break, double tap');
} finally {
  await browser.close();
  site.close();
}
