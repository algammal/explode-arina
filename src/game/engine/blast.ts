import { Bomb, CellType, GridPosition } from '../types';
import { gameState } from './GameState';

/** The tiles a bomb would burn if it went off now: the same plus shape as in GameLoop, without what it sets off. */
export function blastTiles({ position: { x, y }, explosionRange }: Bomb): GridPosition[] {
  const tiles = [{ x, y }];
  for (const [dx, dy] of [[0, -1], [0, 1], [-1, 0], [1, 0]]) {
    for (let r = 1; r <= explosionRange; r++) {
      const at = { x: x + dx * r, y: y + dy * r };
      const cell = gameState.arena[at.y]?.[at.x];
      if (cell === undefined || cell === CellType.WALL) break;
      tiles.push(at);
      if (cell === CellType.BLOCK) break;
    }
  }
  return tiles;
}
