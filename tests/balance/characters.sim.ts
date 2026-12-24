import { gameState, resetGameState } from '../../src/game/engine/GameState';
import { update } from '../../src/game/engine/GameLoop';
import { inputState } from '../../src/game/engine/Input';
import { bfs } from '../../src/game/engine/AISystem';
import { CellType, Direction, GridPosition } from '../../src/game/types';
import { CHARACTERS, PLAYABLE } from '../../src/game/config/characters';
import { awardXP } from '../../src/game/engine/GameLoop';
import { awardTrophies, currentChallenge, newCareer, recordGame } from '../../src/game/engine/Career';
import { CHALLENGES, challengeXp } from '../../src/game/config/goals';
import { afterStage, Gear, goalText, newRun, offers, STAGES, withUpgrade } from '../../src/game/engine/Solo';
import { SoloStage } from '../../src/game/types';
import { Ease, easeFor, XP_AWARDS, XP_CURVE } from '../../src/game/config';
import { advanceMatch, createMatchProgress } from '../../src/game/engine/MatchProgress';

const GAMES = Number(process.env.GAMES ?? 200);
const STEP = 25;
const LIMIT = 4 * 60_000;
const SIDES: [Direction, number, number][] = [['UP', 0, -1], ['DOWN', 0, 1], ['LEFT', -1, 0], ['RIGHT', 1, 0]];
const key = (p: GridPosition) => p.x + p.y * 100;
const at = (p: GridPosition) => ({ x: Math.round(p.x), y: Math.round(p.y) });

function random(seed: number) {
  return () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function blast(p: GridPosition, range: number) {
  const cells = new Set([key(p)]); let crates = 0;
  for (const [, dx, dy] of SIDES) for (let r = 1; r <= range; r++) {
    const c = { x: p.x + dx * r, y: p.y + dy * r };
    const cell = gameState.arena[c.y]?.[c.x];
    if (cell === undefined || cell === CellType.WALL) break;
    cells.add(key(c));
    if (cell === CellType.BLOCK) { crates++; break; }
  }
  return { cells, crates };
}
const open = (x: number, y: number) => gameState.arena[y]?.[x] === CellType.EMPTY && !gameState.bombs.some(b => b.position.x === x && b.position.y === y);
/** Nearest reachable tile that passes, within `steps`. */
function nearest(from: GridPosition, good: (p: GridPosition) => boolean, allowed: (p: GridPosition) => boolean, steps = 99) {
  const seen = new Set([key(from)]); let ring = [from];
  for (let n = 0; ring.length && n <= steps; n++) {
    const hit = ring.find(good); if (hit) return hit;
    const next: GridPosition[] = [];
    for (const p of ring) for (const [, dx, dy] of SIDES) {
      const q = { x: p.x + dx, y: p.y + dy };
      if (!seen.has(key(q)) && open(q.x, q.y) && allowed(q)) { seen.add(key(q)); next.push(q); }
    }
    ring = next;
  }
  return null;
}

/** Plays like a careful beginner: thinks a few times a second and sometimes does something careless. */
function think(rand: () => number, carelessness: number) {
  const { player, bombs, explosions } = gameState;
  const me = at(player.targetPosition);
  const away = (p: GridPosition) => Math.abs(p.x - me.x) + Math.abs(p.y - me.y);
  const [enemy] = gameState.enemies.filter(e => !e.isDead).sort((a, b) => away(a.position) - away(b.position));
  const foe = enemy ? at(enemy.position) : { x: -9, y: -9 };
  const danger = new Set(explosions.map(e => key(e.position)));
  const flames = new Set(danger);
  const mine = new Set<number>();
  for (const b of bombs) { const { cells } = blast(b.position, b.explosionRange); cells.forEach(c => danger.add(c)); if (b.owner === 'player' && b.controlled) cells.forEach(c => mine.add(c)); }
  const careless = rand() < carelessness;

  const waiting = bombs.some(b => b.owner === 'player' && b.controlled);
  if (waiting && !danger.has(key(me)) && !danger.has(key(at(player.position))) && (mine.has(key(foe)) || rand() < 0.12)) inputState.wantsToDetonate = true;

  let goal: GridPosition | null = null;
  if (danger.has(key(me)) && !careless) {
    goal = nearest(me, p => !danger.has(key(p)), p => !flames.has(key(p)));
  } else {
    const { cells, crates } = blast(me, player.bombRange);
    const worth = cells.has(key(foe)) || (crates > 0 && rand() < 0.5);
    const all = new Set([...danger, ...cells]);
    if (worth && player.activeBombs < player.maxBombs && (careless || nearest(me, p => !all.has(key(p)), p => !danger.has(key(p)), 5))) {
      inputState.wantsToPlaceBomb = true;
      goal = nearest(me, p => !all.has(key(p)), p => !danger.has(key(p)));
    } else {
      const safe = (p: GridPosition) => careless || !danger.has(key(p));
      const pickup = new Set(gameState.pickups.map(p => key(p.position)));
      goal = nearest(me, p => pickup.has(key(p)), safe, 6)
        ?? nearest(me, p => blast(p, player.bombRange).cells.has(key(foe)), safe)
        ?? nearest(me, p => blast(p, player.bombRange).crates > 0, safe);
    }
  }
  const step = goal && bfs(me, goal, (x, y) => open(x, y) && (careless || !flames.has(key({ x, y }))))[0];
  const side = step && SIDES.find(([, dx, dy]) => me.x + dx === step.x && me.y + dy === step.y);
  inputState.currentDirection = side ? side[0] : null;
  inputState.fallbackDirection = null;
}

function play(id: string, seed: number, carelessness: number, arena = 'ancient-temple', ease: Ease = 0, solo: SoloStage | null = null, gear: Gear | null = null) {
  const rand = random(seed);
  Math.random = rand;
  let now = 1_000_000;
  Date.now = () => now;
  resetGameState(id, arena, ease, solo, gear);
  let wasAt = '';
  let idleUntil = 0;
  const start = now;
  while (gameState.status === 'COUNTDOWN' || (gameState.status === 'PLAYING' && now - start < LIMIT)) {
    now += STEP;
    // Decides on every new tile, and about five times a second while standing.
    const { position: p, targetPosition: t } = gameState.player;
    const standing = Math.abs(p.x - t.x) + Math.abs(p.y - t.y) < 0.01;
    if (standing && (wasAt !== `${t.x},${t.y}` || now >= idleUntil)) {
      think(rand, carelessness); wasAt = `${t.x},${t.y}`; idleUntil = now + 200;
    } else if (!standing) inputState.currentDirection = null;
    update(STEP);
  }
  return { own: gameState.status === 'GAME_OVER' && gameState.endCause?.owner === 'player', hitsTaken: gameState.player.maxHealth - gameState.player.health, won: gameState.status === 'VICTORY', lost: gameState.status === 'GAME_OVER', seconds: (now - start) / 1000 };
}

const realRandom = Math.random, realNow = Date.now;
afterAll(() => { Math.random = realRandom; Date.now = realNow; });

it('no character is far stronger than the others', () => {
  const lines: string[] = [];
  const tooStrong: string[] = [];
  let plain = 0;
  for (const carelessness of [0, 0.03, 0.08]) for (const id of ['plain', ...Object.values(PLAYABLE)]) {
    if (id === 'plain') CHARACTERS.push({ ...CHARACTERS.find(c => c.id === 'shadow-ninja')!, id: 'plain', baseSpeed: 5 });
    const games = Array.from({ length: GAMES }, (_, i) => play(id, i + 1, carelessness));
    const n = (what: 'won' | 'lost' | 'own') => Math.round(100 * games.filter(g => g[what]).length / GAMES);
    if (id === 'plain') plain = n('won');
    else if (n('won') > plain + 20) tooStrong.push(id);
    lines.push(`careless ${carelessness}  ${id.padEnd(15)} won ${n('won')}%  lost ${n('lost')}% (own bomb ${n('own')}%)  average ${Math.round(games.reduce((s, g) => s + g.seconds, 0) / GAMES)} s`);
  }
  process.stdout.write(lines.join('\n') + '\n');
  expect(tooStrong).toEqual([]);
}, 1_800_000);

it('a whole career: every challenge can be done and level 20 is reached', () => {
  const careers = Number(process.env.CAREERS ?? 8);
  const levelAt: number[][] = [], tries: number[][] = [];
  for (let c = 0; c < careers; c++) {
    let career = newCareer(), games = 0;
    const since = Array(20).fill(0);
    gameState.progression = { level: 1, xp: 0, xpToNext: XP_CURVE[0], pendingLevelUp: false, xpEarnedThisMatch: 0 };
    levelAt[c] = [0];
    while (games < 600 && (gameState.progression.level < 20 || career.challenges < 20)) {
      let match = createMatchProgress(), matchHits = 0;
      for (let over = false; !over; ) {
        const wanted = currentChallenge(career, gameState.progression.level);
        const text = wanted ? CHALLENGES[wanted - 1].text : '';
        const character = /Boss/.test(text) ? 'boss' : 'ninja', arena = /Cyber/.test(text) ? 'cyber-city' : /Volcanic/.test(text) ? 'volcanic-arena' : 'ancient-temple';
        const { won } = play(PLAYABLE[character], c * 10_000 + ++games, 0.03, arena, easeFor(career.gamesWon));
        const { tally, player, endCause } = gameState;
        const { progress, matchWinner } = advanceMatch(match, won ? 'PLAYER' : 'ENEMY');
        matchHits += tally.hits;
        const done = recordGame(career, {
          won, matchWon: matchWinner && matchWinner === 'PLAYER', round: progress.leg, matchHits, byOwnBomb: endCause?.owner === 'player', crates: tally.crates,
          pickups: tally.pickups, bombs: tally.bombs, hits: tally.hits, seconds: tally.ms / 1000, heartsLeft: player.health, character, arena,
        }, gameState.progression.level);
        if (wanted) since[wanted - 1]++;
        if (done.challenge) awardXP(challengeXp(done.challenge));
        career = awardTrophies(done.career, gameState.progression.level).career;
        while (levelAt[c].length < gameState.progression.level) levelAt[c].push(games);
        match = progress; over = matchWinner !== null;
      }
    }
    tries.push(since);
    process.stdout.write(`career ${c + 1}: ${games} games, level ${gameState.progression.level}, challenges ${career.challenges}, trophies ${career.trophies.length} (${career.trophies.join(' ')})\n`);
    expect([gameState.progression.level, career.challenges]).toEqual([20, 20]);
  }
  const middle = (all: number[]) => all.sort((a, b) => a - b)[Math.floor(all.length / 2)];
  process.stdout.write('games played when a level is reached: ' + levelAt[0].map((_, i) => `${i + 1}:${middle(levelAt.map(l => l[i]))}`).join(' ') + '\n');
  CHALLENGES.forEach((ch, i) => process.stdout.write(`${String(i + 1).padStart(2)} ${ch.text.padEnd(40)} games needed: middle ${middle(tries.map(t => t[i]))}, worst ${Math.max(...tries.map(t => t[i]))}\n`));
}, 1_800_000);

it('the first games are easier, most of all for a clumsy player', () => {
  const won = (carelessness: number, ease: Ease) => Math.round(100 * Array.from({ length: GAMES }, (_, i) => play('shadow-ninja', 900 + i, carelessness, 'ancient-temple', ease)).filter(g => g.won).length / GAMES);
  for (const carelessness of [0.08, 0.2, 0.35]) {
    const [normal, gentle, gentlest] = ([0, 1, 2] as const).map(e => won(carelessness, e));
    process.stdout.write(`careless ${carelessness}: normal bot ${normal}% won, after a first win ${gentle}%, before it ${gentlest}%\n`);
    if (carelessness > 0.3) expect(gentlest).toBeGreaterThan(normal + 10); // careful players win about the same: they rarely lose to the bot
  }
}, 1_800_000);

it('a solo run is short, winnable, and harder with every tier', () => {
  const finished: number[] = [];
  for (const tier of [1, 2, 3, 4, 5]) for (const carelessness of [0.03, 0.2]) {
    const reached = Array(STAGES + 1).fill(0), lostAt: Record<string, number> = {};
    let ms = 0, longest = 0, xp = 0, score = 0, timeouts = 0, done = 0;
    for (let i = 0; i < GAMES; i++) {
      const rand = random(7000 + i);
      let run = newRun(tier, rand);
      for (;;) {
        const stage = run.stages[run.at];
        gameState.progression = { level: 1, xp: 0, xpToNext: 1e9, pendingLevelUp: false, xpEarnedThisMatch: 0 };
        const { won } = play('shadow-ninja', i * 10 + run.at + tier * 100_000, carelessness, 'ancient-temple', 0, stage, run.gear);
        if (won) awardXP(XP_AWARDS.SOLO_STAGE * (run.at + 1));
        else if (!gameState.endCause) timeouts++;
        const why = `${run.at + 1} ${goalText(stage).replace(/\d+/, 'n')}`;
        run = afterStage(run, gameState, won ? 'cleared' : gameState.endCause ? 'knocked out' : 'time');
        if (run.state === 'over') lostAt[why] = (lostAt[why] ?? 0) + 1;
        if (run.state !== 'on') break;
        run.gear = withUpgrade(run.gear!, offers(run.gear!, rand)[0]);
      }
      reached[run.cleared]++; if (run.state === 'finished') done++; ms += run.ms; longest = Math.max(longest, run.ms); xp += run.xp; score += run.score;
    }
    const pct = (n: number) => Math.round(100 * n / GAMES);
    process.stdout.write(`tier ${tier} careless ${carelessness}: finished ${pct(done)}%, stages cleared 0-5: ${reached.map(pct).join(' ')}; time up ${(timeouts / GAMES).toFixed(1)} a run; average ${Math.round(ms / GAMES / 1000)} s, longest ${Math.round(longest / 1000)} s, XP ${Math.round(xp / GAMES)}, score ${Math.round(score / GAMES)}\n   lost at ${JSON.stringify(lostAt)}\n`);
    expect(longest).toBeLessThan(225_000);
    if (carelessness === 0.03) finished.push(pct(done));
  }
  expect(finished[0]).toBeGreaterThan(finished[4]);
}, 1_800_000);
