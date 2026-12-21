import { createArena } from '../game/level/arenaFactory';

describe('createArena', () => {
  it('creates a playable grid with boundary walls and destructible blocks', () => {
    const arena = createArena();

    expect(arena.width).toBe(15);
    expect(arena.height).toBe(13);
    expect(arena.walls.size).toBeGreaterThan(0);
    expect(arena.blocks.size).toBeGreaterThan(0);

    expect(arena.walls.has('0,0')).toBe(true);
    expect(arena.walls.has('14,12')).toBe(true);
    expect(arena.blocks.has('1,1')).toBe(false);
  });

  it('does not place a block on an outer wall or spawn point', () => {
    const arena = createArena();

    expect(arena.blocks.has('0,0')).toBe(false);
    expect(arena.blocks.has('1,1')).toBe(false);
    expect(arena.blocks.has('13,11')).toBe(false);
  });
});
