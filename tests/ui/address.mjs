// The old address leads to the new one and brings the saved progress along. Nothing goes to the
// internet here: both addresses are answered with the local build.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { serve } from './serve.mjs';

const site = await serve();
const browser = await chromium.launch();
const OLD = 'https://explode-arena.vercel.app/', NEW = 'https://bombduel.vercel.app/';

try {
  const context = await browser.newContext({ viewport: { width: 390, height: 664 } });
  await context.route(/vercel\.app/, async route => {
    const { pathname } = new URL(route.request().url());
    if (pathname === '/blank') return route.fulfill({ contentType: 'text/html', body: '' });
    await route.fulfill({ response: await context.request.get(site.url + pathname.slice(1)) });
  });
  const page = await context.newPage();
  // Progress from before the move.
  await page.goto(`${OLD}blank`);
  await page.evaluate(() => {
    localStorage.setItem('explode-arena:progress', '{"level":3,"xp":40}');
    localStorage.setItem('explode-arena:settings', '{"look":"grass","name":"حربي"}');
  });
  await page.goto(OLD);
  await page.waitForURL(NEW);
  await page.getByText('BOMB DUEL').waitFor();
  await page.getByText('حرب القنابل').waitFor();
  await page.getByText('LV 3').waitFor();
  await page.getByText('حربي').waitFor();
  assert.equal(await page.title(), 'Bomb Duel');
  if (process.env.SHOTS) { await page.waitForTimeout(500); await page.screenshot({ path: `${process.env.SHOTS}/renamed.png` }); }

  // Coming from the old address again never overwrites what was played here since.
  await page.evaluate(() => localStorage.setItem('bomb-duel:progress', '{"level":5,"xp":1}'));
  await page.goto('about:blank');
  await page.goto(OLD);
  await page.getByText('LV 5').waitFor();

  // A damaged link just opens the game.
  for (const hash of ['#saved=%7Bnope', '#saved=null', '#saved=%E0']) {
    await page.goto('about:blank');
    await page.goto(NEW + hash);
    await page.getByText('START').waitFor();
  }
  console.log('ok: new name, and the old address brings the progress along');
} finally {
  await browser.close();
  site.close();
}
