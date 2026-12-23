import { PICKUP_COLORS } from '../game/config/pickupStyle';
import { gameState } from '../game/engine/GameState';
import { CellType, PickupType, GridPosition } from '../game/types';

export type Effect = { key: string; at: number; x: number; y: number } & ({ kind: 'crate' } | { kind: 'pickup'; color: string });

export const CRATE_MS = 480;
export const PICKUP_MS = 420;
const FLASH_MS = 150;
// A chain of blasts gives one flash, not a flicker.
const FLASH_REST_MS = 500;

/** Watches the board from frame to frame and remembers what just broke, blew up or was taken. */
export function createEffects() {
  const crates = () => new Set(gameState.arena.flatMap((row, y) => row.flatMap((c, x) => (c === CellType.BLOCK ? [`${x},${y}`] : []))));
  let before = crates();
  let pickups = new Map<string, { type: PickupType; position: GridPosition }>();
  const seenFire = new Set<string>();
  let running: Effect[] = [];
  const times = { blast: -Infinity, flash: -Infinity };

  return {
    times,
    running: () => running,
    watch(now: number) {
      running = running.filter(e => now - e.at < (e.kind === 'crate' ? CRATE_MS : PICKUP_MS));

      const after = crates();
      if (after.size !== before.size) {
        for (const key of before) {
          if (after.has(key)) continue;
          const [x, y] = key.split(',').map(Number);
          running.push({ kind: 'crate', key: `c${key}`, at: now, x, y });
        }
      }
      before = after;

      const left = new Map(gameState.pickups.map(p => [p.id, p]));
      for (const [id, p] of pickups) {
        if (!left.has(id)) running.push({ kind: 'pickup', key: id, at: now, ...p.position, color: PICKUP_COLORS[p.type] });
      }
      pickups = left;

      for (const { id } of gameState.explosions) {
        if (seenFire.has(id)) continue;
        seenFire.add(id);
        times.blast = now;
        if (now - times.flash > FLASH_REST_MS) times.flash = now;
      }
    },
  };
}

/** 0 to 1: how bright the whole board is right after a blast. */
export const flashStrength = (age: number) => (age >= 0 && age < FLASH_MS ? 1 - age / FLASH_MS : 0);
