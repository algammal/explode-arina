const store = new Map<string, string>();
jest.mock('@react-native-async-storage/async-storage', () => ({
  __esModule: true,
  default: {
    getItem: async (k: string) => store.get(k) ?? null,
    setItem: async (k: string, v: string) => { store.set(k, v); },
  },
}));
import { awardTrophies, Career, currentChallenge, GameFacts, loadCareer, newCareer, recordGame, saveCareer } from '../game/engine/Career';
import { CHALLENGES, TROPHIES } from '../game/config/goals';
import { allowed, lockedUntil, UNLOCKS } from '../game/config/unlocks';
import { XP_CURVE } from '../game/config';
import { ARENAS } from '../game/config/arenas';
import { CHARACTER_KEYS, HATS } from '../game/assets/characterSprites';
import { BOMBS, LOOKS } from '../game/assets/boardArt';
import { BOMB_SKINS, DEFAULT_SETTINGS, LOOK_IDS, Settings } from '../game/engine/Settings';

beforeEach(() => store.clear());

const game = (facts: Partial<GameFacts> = {}): GameFacts => ({
  won: true, byOwnBomb: false, crates: 0, pickups: 1, bombs: 20, hits: 1, heartsLeft: 2, seconds: 90,
  character: 'ninja', arena: 'ancient-temple', matchWon: null, round: 1, matchHits: 1, ...facts,
});

it('has 20 levels, each a little longer, each with one unlock and one challenge', () => {
  expect(XP_CURVE).toHaveLength(20);
  XP_CURVE.slice(1).forEach((xp, i) => expect(xp).toBeGreaterThan(XP_CURVE[i]));
  expect(UNLOCKS.map(u => u.level)).toEqual(Array.from({ length: 19 }, (_, i) => i + 2));
  expect(CHALLENGES).toHaveLength(20);
  expect(new Set(TROPHIES.map(t => t.id)).size).toBe(12);
});

it('unlocks only things that exist', () => {
  for (const u of UNLOCKS) {
    if (u.kind === 'character') expect(CHARACTER_KEYS).toContain(u.id);
    if (u.kind === 'look') expect(LOOK_IDS).toContain(u.id);
    if (u.kind === 'bomb') expect(BOMB_SKINS).toContain(u.id);
    if (u.kind === 'hat') expect(HATS).toHaveProperty(u.id);
  }
  for (const look of LOOK_IDS) expect(ARENAS.map(a => a.id)).toContain(LOOKS[look].arena);
  expect(Object.keys(BOMBS).sort()).toEqual([...BOMB_SKINS].sort());
});

it('a new player starts with three characters, someone who played before keeps all six', () => {
  const open = (veteran: boolean, level: number) => CHARACTER_KEYS.filter(id => lockedUntil('character', id, { veteran, level }) === null);
  expect([...open(false, 1)].sort()).toEqual(['knight', 'ninja', 'witch']);
  expect(open(true, 1)).toHaveLength(6);
  expect(open(false, 10)).toHaveLength(6);
  expect(lockedUntil('look', 'cyber', { veteran: true, level: 1 })).toBe(4);
});

it('puts locked choices back to the plain ones and leaves the rest', () => {
  const wanted: Settings = { ...DEFAULT_SETTINGS, look: 'volcano', bomb: 'ice', name: 'Me', dress: { character: 'boss', outfit: 'gold', hat: 'crown', border: 'rainbow' } };
  const low = allowed(wanted, DEFAULT_SETTINGS, { level: 5, veteran: false });
  expect(low).toMatchObject({ look: DEFAULT_SETTINGS.look, bomb: 'ice', name: 'Me', dress: { character: DEFAULT_SETTINGS.dress.character, outfit: 'gold', hat: 'crown', border: DEFAULT_SETTINGS.dress.border } });
  expect(allowed(wanted, DEFAULT_SETTINGS, { level: 20, veteran: false })).toEqual(wanted);
});

it('a new player stays a new player, an old one stays an old one', async () => {
  expect((await loadCareer()).veteran).toBe(false);
  expect((await loadCareer({ level: 4, matchesWon: 2 })).veteran).toBe(false);
  store.clear();
  expect(await loadCareer({ level: 4, matchesWon: 2 })).toMatchObject({ veteran: true, seenLevel: 4, matchesWon: 2 });
  expect((await loadCareer()).veteran).toBe(true);
});

it('keeps a career and repairs a damaged one', async () => {
  const mine: Career = { ...newCareer(), challenges: 3, trophies: ['first-game'], crates: 40, wonWith: ['witch'], wonIn: ['cyber-city'] };
  await saveCareer(mine);
  expect(await loadCareer()).toEqual(mine);
  store.set('bomb-duel:career', '{"veteran":false,"challenges":99,"trophies":["x","streak","streak"],"crates":-4,"games":"9","wonWith":5,"seenLevel":null}');
  expect(await loadCareer()).toEqual({ ...newCareer(), challenges: 20, trophies: ['streak'] });
  for (const bad of ['{', '5', '[]', 'null', '{"veteran":1}']) {
    store.set('bomb-duel:career', bad);
    expect(await loadCareer()).toEqual(newCareer());
  }
});

it('does challenges in order, one per level and one per game', () => {
  let career = newCareer();
  expect(currentChallenge(career, 1)).toBe(1);
  expect(recordGame(career, game({ won: false }), 1).challenge).toBeNull();
  const first = recordGame(career, game({ crates: 12 }), 1);
  expect(first.challenge).toBe(1);
  career = first.career;
  expect(currentChallenge(career, 1)).toBeNull(); // the next one needs level 2
  expect(recordGame(career, game({ crates: 12 }), 1).challenge).toBeNull();
  expect(recordGame(career, game({ crates: 12 }), 2).challenge).toBe(2);
  expect(currentChallenge({ ...career, challenges: 20 }, 20)).toBeNull();
});

it('every challenge can be met, and not by just any game', () => {
  const best = [
    game({ crates: 25, pickups: 6, hits: 0, byOwnBomb: true, bombs: 3, seconds: 25, matchWon: true, matchHits: 0, character: 'boss' }),
    game({ arena: 'cyber-city' }), game({ arena: 'volcanic-arena', matchWon: true }), game({ pickups: 0 }), game({ heartsLeft: 1 }),
  ];
  CHALLENGES.forEach((c, i) => {
    expect([c.text, best.some(c.met)]).toEqual([c.text, true]);
    if (i > 0) expect([c.text, c.met(game({ won: false, matchWon: false, round: 2, heartsLeft: 0 }))]).toEqual([c.text, false]);
  });
});

it('never asks for something the level has not unlocked yet', () => {
  const at = (id: string) => UNLOCKS.find(u => u.id === id)!.level;
  expect(CHALLENGES.findIndex(c => /Boss/.test(c.text)) + 1).toBeGreaterThanOrEqual(at('boss'));
  expect(CHALLENGES.findIndex(c => /Cyber/.test(c.text)) + 1).toBeGreaterThanOrEqual(at('cyber'));
  expect(CHALLENGES.findIndex(c => /Volcanic/.test(c.text)) + 1).toBeGreaterThanOrEqual(at('volcano'));
});

it('counts and gives each trophy once', () => {
  let career = newCareer();
  const play = (facts: Partial<GameFacts>, level = 1) => {
    const { career: after, trophies } = awardTrophies(recordGame(career, game(facts), level).career, level);
    career = after;
    return trophies;
  };
  expect(play({})).toEqual(['first-game']);
  expect(play({ matchWon: true, round: 3, matchHits: 0, seconds: 20 })).toEqual(['first-match', 'untouched', 'fast', 'decider']);
  expect(play({ won: false, matchWon: false })).toEqual([]);
  expect(career.streak).toBe(0);
  for (let i = 0; i < 4; i++) expect(play({ matchWon: true })).toEqual([]);
  expect(play({ matchWon: true })).toEqual(['streak']);
  play({ matchWon: true, arena: 'cyber-city' });
  expect(play({ matchWon: true, arena: 'volcanic-arena' })).toEqual(['everywhere']);
  for (const character of ['knight', 'witch', 'alchemist', 'rogue']) play({ matchWon: true, character });
  expect(play({ matchWon: true, character: 'boss' })).toEqual(['everyone']);
  expect(play({ crates: 500, pickups: 150 })).toEqual(['crates', 'pickups']);
  expect(play({}, 20)).toEqual(['top']);
  while (career.games < 49) play({});
  expect(play({})).toEqual(['games']);
  expect(career.trophies).toHaveLength(12);
});
