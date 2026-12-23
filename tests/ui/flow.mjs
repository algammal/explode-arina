// A whole lost match, pause and exit, on a small phone and on a laptop.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const site = await serve();
const browser = await chromium.launch();
const text = page => page.evaluate(() => document.body.innerText);

try {
  for (const [name, width, height] of [['phone', 390, 664], ['laptop', 1366, 650]]) {
    const page = await browser.newPage({ viewport: { width, height }, isMobile: name === 'phone', hasTouch: name === 'phone' });
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('console', m => m.type() === 'error' && errors.push(m.text()));
    const shot = what => process.env.SHOTS && page.screenshot({ path: `${process.env.SHOTS}/${name}-${what}.png` });
    const onScreen = async locator => {
      const b = await locator.boundingBox();
      assert.ok(b && b.x >= 0 && b.y >= 0 && b.x + b.width <= width && b.y + b.height <= height + 1, `${name}: off screen ${JSON.stringify(b)}`);
    };
    const button = label => page.getByRole('button', { name: label });

    await page.goto(site.url);
    await page.getByText('START').click();
    await page.getByText('ROUND 1 · GAME 1').waitFor();
    await onScreen(button('BOMB'));
    await onScreen(button('Pause'));

    // Pause holds the countdown and the game still.
    await page.waitForTimeout(3300);
    await button('BOMB').click();
    await button('Pause').click();
    await page.getByText('PAUSED').waitFor();
    await shot('paused');
    await page.waitForTimeout(3500);
    assert.match(await text(page), /\b1\/1\b/, 'the bomb must wait while paused');
    await button('RESUME').click();

    // Lose two games by standing on our own bombs.
    for (const game of [1, 2]) {
      await page.getByText(`ROUND 1 · GAME ${game}`).waitFor();
      if (game === 1) await shot('playing');
      const done = page.getByRole('button', { name: 'CONTINUE' });
      for (let i = 0; i < 120 && !(await done.isVisible()); i++) {
        if (/\b0\/\d\b/.test(await text(page))) await button('BOMB').click({ timeout: 1000 }).catch(() => {});
        await page.waitForTimeout(300);
      }
      const t = await text(page);
      assert.match(t, game === 1 ? /GAME LOST/ : /MATCH LOST/);
      assert.match(t, /caught|set off/);
      assert.match(t, new RegExp(`You 0 – ${game} Enemy`));
      await shot(`lost-${game}`);
      await onScreen(done);
      await page.waitForTimeout(1500);
      assert.ok(await done.isVisible(), 'must wait for the player');
      await done.click();
    }
    await page.getByText('YOU LOST THE MATCH').waitFor();
    await shot('home');

    // Leaving a match does not count.
    await page.getByText('START').click();
    await button('Pause').click();
    await button('EXIT MATCH').click();
    await page.getByText('START').waitFor();
    const saved = await page.evaluate(() => localStorage.getItem('explode-arena:lifetime-stats'));
    assert.deepEqual(JSON.parse(saved), { matchesWon: 0, matchesLost: 1 });
    assert.deepEqual(errors, []);
    console.log(`ok: ${name} fits, pause, loss reason, continue, exit`);
    await page.close();
  }
} finally {
  await browser.close();
  site.close();
}
