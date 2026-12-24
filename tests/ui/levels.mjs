// Levels, unlocks, challenges and trophies, as a new player and as somebody who played before.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const site = await serve();
const browser = await chromium.launch();
const saved = (page, what) => page.evaluate(w => JSON.parse(localStorage.getItem(`bomb-duel:${w}`)), what);
const open = async ([width, height], before = {}) => {
  const context = await browser.newContext({ viewport: { width, height }, deviceScaleFactor: 2 });
  const page = await context.newPage();
  page.errors = [];
  page.on('pageerror', e => page.errors.push(e.message));
  page.on('console', m => m.type() === 'error' && page.errors.push(m.text()));
  page.on('response', r => r.status() >= 400 && page.errors.push(r.url()));
  await page.addInitScript(values => {
    if (!localStorage.getItem('seeded')) {
      localStorage.setItem('seeded', '1');
      for (const [k, v] of Object.entries(values)) localStorage.setItem(k, typeof v === 'string' ? v : JSON.stringify(v));
    }
    const assign = Object.assign;
    Object.assign = function (target, ...from) {
      if (from[0]?.arena && 'screenShake' in from[0]) window.game = target;
      return assign.call(this, target, ...from);
    };
  }, before);
  await page.goto(site.url);
  await page.getByText('▶  START').waitFor();
  return page;
};
const shot = (page, what) => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/levels-${what}.png` });
const inside = async (page, locator, what) => {
  const box = await locator.boundingBox(), { width, height } = page.viewportSize();
  assert.ok(box && box.x >= 0 && box.y >= 0 && box.x + box.width <= width + 0.5 && box.y + box.height <= height + 0.5, `${what} is off screen: ${JSON.stringify(box)}`);
};
const playing = page => page.waitForFunction(() => window.game?.status === 'PLAYING', null, { timeout: 9000 });
/** Ends the running game: the loser stands on a bomb of the winner. */
const end = async (page, won, first = () => {}) => {
  await playing(page);
  await page.evaluate(first);
  await page.evaluate(w => {
    const e = game.enemies[0], loser = w ? e : game.player;
    Object.assign(e, { speed: 0, maxBombs: 0 });
    Object.assign(loser, { health: 1, invulnerableUntil: 0 });
    Object.assign(w ? game.player : e, { invulnerableUntil: Infinity });
    game.bombs.push({ id: 'end', position: { x: Math.round(loser.position.x), y: Math.round(loser.position.y) }, timer: 30, controlled: false, owner: w ? 'player' : 'enemy', ownerId: '', explosionRange: 1 });
  }, won);
  await page.getByRole('button', { name: 'CONTINUE' }).waitFor({ timeout: 6000 }).catch(async e => {
    console.log(page.viewportSize(), await page.evaluate(() => JSON.stringify({ status: game.status, bombs: game.bombs, player: game.player, enemy: game.enemies[0] })), page.errors);
    throw e;
  });
};
const next = page => page.getByRole('button', { name: 'CONTINUE' }).click();

try {
  const sizes = [['phone', 390, 664], ['small', 320, 480], ['sideways', 740, 331], ['laptop', 1366, 650]];
  for (const [name, ...size] of sizes) {
    // A new player
    let page = await open(size);
    await shot(page, `${name}-home`);
    for (const words of ['BOMB DUEL', '▶  START']) await inside(page, page.getByText(words), words);
    const title = await page.getByText('BOMB DUEL').boundingBox(), face = await page.getByRole('button', { name: 'My character' }).boundingBox();
    assert.ok(title.x >= face.x + face.width || title.y >= face.y + face.height, 'the title is not behind the picture');
    await page.getByText('🎯 Win a game').waitFor();
    await page.getByRole('button', { name: 'My progress' }).click();
    await page.getByText('NEXT, AT LEVEL 2').waitFor();
    await shot(page, `${name}-progress`);
    await inside(page, page.getByRole('button', { name: 'DONE' }), 'DONE');
    await page.getByRole('tab', { name: 'Trophies 0/12' }).click();
    await page.getByText('Top of the Town').scrollIntoViewIfNeeded();
    await shot(page, `${name}-trophies`);
    await page.keyboard.press('Escape');
    await page.getByText('NEXT, AT LEVEL 2').waitFor({ state: 'detached' });

    await page.getByRole('button', { name: 'My character' }).click();
    for (const [hero, level] of [['Jade Alchemist', 3], ['Azure Rogue', 6], ['Granite Boss', 10]]) {
      const card = page.getByRole('radio', { name: `${hero}, locked until level ${level}` });
      await card.click({ force: true });
      assert.equal(await card.getAttribute('aria-checked'), 'false');
    }
    await shot(page, `${name}-locked`);
    await page.getByRole('radio', { name: 'Rainbow border, locked until level 20' }).scrollIntoViewIfNeeded();
    await shot(page, `${name}-locked-end`);
    const places = [];
    for (const tab of ['Sound', 'Character', 'Arena']) {
      await page.getByRole('tab', { name: tab }).click();
      places.push(JSON.stringify([await page.getByRole('tab', { name: 'Sound' }).boundingBox(), await page.getByRole('button', { name: 'DONE' }).boundingBox()]));
    }
    assert.equal(new Set(places).size, 1, `tabs and DONE stay in place: ${places}`);
    for (const what of ['Cyber City, locked until level 4', 'Volcanic Arena, locked until level 8', 'Ice bomb, locked until level 5']) await page.getByRole('radio', { name: what }).click({ force: true });
    await shot(page, `${name}-arena`);
    await page.getByRole('button', { name: 'DONE' }).click();
    assert.equal((await saved(page, 'settings'))?.dress?.character ?? 'ninja', 'ninja');

    await page.getByText('▶  START').click();
    await page.getByText('YOU', { exact: true }).nth(1).waitFor();
    await page.waitForTimeout(500);
    await shot(page, `${name}-countdown`);
    await end(page, true, () => { game.progression.xp = 690; });
    for (const words of ['LEVEL UP', 'You are level 2', 'Top hat', 'CHALLENGE DONE  ·  +400 XP', 'First Bang']) assert.equal(await page.getByText(words, { exact: true }).count(), 1, words);
    await shot(page, `${name}-rewards`);
    await inside(page, page.getByRole('button', { name: 'CONTINUE' }), 'CONTINUE');
    await next(page);
    await page.getByText('🎯 Break 10 crates in one game').waitFor();
    await end(page, true, () => { game.tally.crates = 9; });
    assert.equal(await page.getByText('CHALLENGE DONE').count(), 0, '9 crates are not 10');
    for (const trophy of ['Champion', 'Untouchable']) assert.equal(await page.getByText(trophy, { exact: true }).count(), 1, trophy);
    await next(page);
    await page.getByText('▶  START').waitFor();
    for (const words of ['BOMB DUEL', 'YOU WON THE MATCH!', '▶  START']) await inside(page, page.getByText(words), words);
    await shot(page, `${name}-home-after`);
    const career = await saved(page, 'career');
    assert.deepEqual([career.veteran, career.challenges, career.games, career.gamesWon, career.matchesWon, career.seenLevel], [false, 1, 2, 2, 1, 2]);
    await page.reload();
    await page.getByText('🎯 Break 10 crates in one game').waitFor();
    await page.getByRole('button', { name: 'My character' }).click();
    await page.getByRole('radio', { name: 'Top hat', exact: true }).click();
    await page.getByRole('radio', { name: 'Azure Rogue, locked until level 6' }).waitFor();
    await page.getByRole('button', { name: 'DONE' }).click();
    assert.equal((await saved(page, 'settings')).dress.hat, 'tophat');
    assert.deepEqual(page.errors, []);
    await page.context().close();

    // Somebody who played before, as the boss
    page = await open(size, { 'bomb-duel:progress': { level: 2, xp: 0 }, 'bomb-duel:lifetime-stats': { matchesWon: 3, matchesLost: 1 }, 'bomb-duel:settings': { dress: { character: 'boss' } } });
    await page.getByText('LV 2').waitFor();
    await page.getByRole('button', { name: 'My character' }).click();
    assert.equal(await page.getByRole('radio', { name: 'Granite Boss', exact: true }).getAttribute('aria-checked'), 'true');
    assert.equal(await page.getByRole('radio', { name: /Alchemist|Rogue|Boss/ }).filter({ hasText: 'LV' }).count(), 0);
    await page.getByRole('button', { name: 'DONE' }).click();
    await page.getByText('▶  START').click();
    await end(page, false, () => { game.progression.xp = 1395; });
    assert.equal(await page.getByText('TROPHY').count(), 0, 'old wins count without a fuss');
    assert.equal(await page.getByText('NEW', { exact: true }).count(), 0, 'level 3 gives an old player nothing new: the alchemist is there already');
    await shot(page, `${name}-veteran-loss`);
    assert.deepEqual(page.errors, []);
    await page.context().close();
  }

  // The top bar, the counter, the remote bomb, the tinted tiles and leaving
  for (const [name, ...size] of [...sizes, ['narrow', 280, 653], ['tablet', 768, 1024]]) {
    const page = await open(size, { 'bomb-duel:progress': { level: 2, xp: 0 }, 'bomb-duel:career': { veteran: false, seenLevel: 2, challenges: 1, streak: 2, games: 1, gamesWon: 1 }, 'bomb-duel:settings': { dress: { character: 'knight' } } });
    await page.getByText('▶  START').click();
    await page.getByRole('button', { name: 'Pause' }).click();
    await page.getByText(/exit freely/).waitFor();
    await page.getByRole('button', { name: 'EXIT MATCH' }).click();
    assert.equal(await page.getByText('YOU LEFT THE MATCH').count(), 0, 'nothing was played yet');
    await page.getByText('▶  START').click();
    await playing(page);
    await page.evaluate(() => {
      Object.assign(game.enemies[0], { speed: 0, maxBombs: 0, health: 2 });
      game.tally.crates = 7;
      for (const [x, y] of [[3, 1], [4, 1], [5, 1], [3, 2], [3, 3]]) game.arena[y][x] = 0;
      game.bombs.push(...[[3, 1, true], [3, 3, false]].map(([x, y, controlled], i) => ({ id: `r${i}`, position: { x, y }, timer: 2900, controlled, owner: 'player', ownerId: '', explosionRange: 1 })));
    });
    await page.waitForTimeout(150);
    await page.getByText('🎯 📦 7/10').waitFor();
    assert.equal(await page.getByLabel('Enemy hearts: 2 of 3').innerText(), '💜💜🖤');
    for (const what of [/^Your hearts/, /^Enemy hearts/]) {
      const label = page.getByLabel(what);
      await inside(page, label, String(what));
      assert.ok(await label.evaluate(e => e.scrollWidth <= e.clientWidth + 1), `${name}: ${what} is cut off`);
    }
    assert.ok(await page.getByTestId('will-burn').count() >= 7, 'the first games show what will burn');
    assert.match(await page.evaluate(() => [...document.images].map(i => i.src).join(' ')), /bomb-remote/);
    await shot(page, `${name}-bar`);
    await page.getByRole('button', { name: 'Pause' }).click();
    await page.getByText(/you lose this match/).waitFor();
    await page.getByRole('button', { name: 'EXIT MATCH' }).click();
    await page.getByText('YOU LEFT THE MATCH').waitFor();
    await shot(page, `${name}-left`);
    assert.equal((await saved(page, 'lifetime-stats')).matchesLost, 1);
    assert.equal((await saved(page, 'career')).streak, 0);
    assert.deepEqual(page.errors, []);
    await page.context().close();
  }

  // Everything unlocked, everything worn, in both new arenas
  for (const [look, bomb] of [['Cyber City', 'Neon bomb'], ['Volcanic Arena', 'Rainbow bomb']]) {
    const page = await open([390, 664], { 'bomb-duel:progress': { level: 20, xp: 9999 }, 'bomb-duel:career': { veteran: true, gamesWon: 9, seenLevel: 20 } });
    await page.getByRole('button', { name: 'My character' }).click();
    for (const what of ['Granite Boss', 'Shadow', 'Star', 'Rainbow border']) await page.getByRole('radio', { name: what, exact: true }).click();
    await shot(page, `top-${bomb}-dress`);
    await page.getByRole('tab', { name: 'Arena' }).click();
    for (const what of [look, bomb]) await page.getByRole('radio', { name: what, exact: true }).click();
    await page.getByRole('button', { name: 'DONE' }).click();
    await page.getByText('▶  START').click();
    await playing(page);
    await page.evaluate(() => {
      Object.assign(game.enemies[0], { speed: 0, maxBombs: 0 });
      for (const [x, y] of [[3, 1], [4, 1], [5, 1], [3, 2], [3, 3]]) game.arena[y][x] = 0;
      game.bombs.push(...[[3, 1, 2900, 'player'], [3, 3, 1700, 'player'], [5, 1, 2000, 'enemy']].map(([x, y, timer, owner], i) => ({ id: `s${i}`, position: { x, y }, timer, controlled: true, owner, ownerId: '', explosionRange: 1 })));
    });
    await page.waitForTimeout(150);
    await shot(page, `top-${bomb}-game`);
    assert.equal(await page.getByTestId('will-burn').count(), 0, 'only in the first games');
    const pictures = await page.evaluate(() => [...document.querySelectorAll('img')].map(i => i.src).join(' '));
    for (const part of [look === 'Cyber City' ? 'wall-cyber' : 'wall-volcano', bomb === 'Neon bomb' ? 'neon' : 'rainbow', 'shadow']) assert.ok(pictures.includes(part), part);
    assert.deepEqual(page.errors, []);
    await page.context().close();
  }

  // Damaged saves
  for (const bad of ['{', '[]', '{"veteran":false,"trophies":7,"challenges":-3,"seenLevel":"x"}']) {
    const page = await open([390, 664], { 'bomb-duel:career': bad, 'bomb-duel:settings': '{"bomb":"nuke","look":"moon","dress":{"character":"boss","hat":"star"}}' });
    await page.getByRole('button', { name: 'My progress' }).click();
    assert.doesNotMatch(await page.evaluate(() => document.body.innerText), /NaN|undefined|-3/);
    assert.deepEqual(page.errors, []);
    await page.context().close();
  }
  console.log('ok: levels, unlocks, challenges, trophies, old players and damaged saves');
} finally {
  await browser.close();
  site.close();
}
