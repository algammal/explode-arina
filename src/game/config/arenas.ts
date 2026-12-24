// ─── Arena definitions ─────────────────────────────────────────────────────────

export interface ArenaTheme {
  background: string;
  floor: string;
  floorBorder: string;
  wall: string;
  wallHighlight: string;
  wallShadow: string;
  block: string;
  blockHighlight: string;
  blockShadow: string;
  ambientGlow: string;
}

export interface ArenaData {
  id: string;
  name: string;
  description: string;
  emoji: string;
  unlocked: boolean;
  levelRequired: number;
  theme: ArenaTheme;
  /** Chance (0–1) that a random open cell becomes a destructible block */
  blockDensity: number;
  /** Override safe-zone radius around each spawn (in tiles) */
  safeRadius: number;
}

export const ARENAS: ArenaData[] = [
  {
    id: 'ancient-temple',
    name: 'Ancient Temple',
    description: 'Battle among crumbling stone ruins lit by ancient torches.',
    emoji: '🏛️',
    unlocked: true,
    levelRequired: 1,
    blockDensity: 0.45,
    safeRadius: 2,
    theme: {
      background: '#1a1208',
      floor: '#2d2010',
      floorBorder: 'rgba(255,200,100,0.06)',
      wall: '#3d2e18',
      wallHighlight: '#6b4c28',
      wallShadow: '#1a1208',
      block: '#7c5c2e',
      blockHighlight: '#a07840',
      blockShadow: '#4a3518',
      ambientGlow: '#ff9933',
    },
  },
  {
    id: 'cyber-city',
    name: 'Cyber City',
    description: 'Neon-lit futuristic arena pulsing with electric energy.',
    emoji: '🌆',
    unlocked: false,
    levelRequired: 4,
    blockDensity: 0.5,
    safeRadius: 2,
    theme: {
      background: '#020b18',
      floor: '#041428',
      floorBorder: 'rgba(0,200,255,0.05)',
      wall: '#0a1f3a',
      wallHighlight: '#0e6eaf',
      wallShadow: '#020b18',
      block: '#0d3352',
      blockHighlight: '#1a6fa8',
      blockShadow: '#041428',
      ambientGlow: '#00d4ff',
    },
  },
  {
    id: 'volcanic-arena',
    name: 'Volcanic Arena',
    description: 'A scorching battlefield forged in fire and molten rock.',
    emoji: '🌋',
    unlocked: false,
    levelRequired: 8,
    blockDensity: 0.4,
    safeRadius: 2,
    theme: {
      background: '#1a0800',
      floor: '#2d1000',
      floorBorder: 'rgba(255,80,0,0.06)',
      wall: '#4a1800',
      wallHighlight: '#8b3a00',
      wallShadow: '#1a0800',
      block: '#7a2e00',
      blockHighlight: '#b85000',
      blockShadow: '#3d1500',
      ambientGlow: '#ffb02e',
    },
  },
];

export const DEFAULT_ARENA_ID = 'ancient-temple';
