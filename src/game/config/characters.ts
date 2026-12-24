// ─── Character definitions ─────────────────────────────────────────────────────
// Original characters — no copyrighted names or designs.

export type CharacterRarity = 'common' | 'rare' | 'epic' | 'legendary';

export interface CharacterData {
  id: string;
  name: string;
  description: string;
  /** Emoji used as stand-in sprite until real assets are added */
  emoji: string;
  /** Body color for the View-based renderer */
  color: string;
  borderColor: string;
  /** Sprite-sheet pack key (src/components/charecters/<key>) — omitted falls back to emoji/color body */
  spriteKey?: 'ninja' | 'knight' | 'witch' | 'alchemist' | 'rogue' | 'boss';
  rarity: CharacterRarity;
  unlocked: boolean;
  price: number;          // coins (0 = free)
  levelRequired: number;
  baseSpeed: number;      // tiles/second (multiplier over CONFIG.MOVEMENT_SPEED)
  baseBombCount: number;
  baseExplosionRange: number;
  baseHealth: number;
  /** Starts every game holding the remote. */
  startsWithRemote?: boolean;
  /** What makes this character different, shown on the character screen. */
  strength?: { icon: string; text: string };
}

export const CHARACTERS: CharacterData[] = [
  {
    id: 'little-witch',
    name: 'Little Witch',
    description: 'Clever, stubborn, and never without her cat.',
    emoji: '🧙‍♀️',
    color: '#a855f7',
    borderColor: '#9333ea',
    spriteKey: 'witch',
    rarity: 'common',
    unlocked: true,
    price: 0,
    levelRequired: 1,
    baseSpeed: 5,
    baseBombCount: 1,
    baseExplosionRange: 2,
    baseHealth: 3,
    strength: { icon: '🔥', text: 'Blasts reach one tile further' },
  },
  {
    id: 'shadow-ninja',
    name: 'Shadow Ninja',
    description: 'A swift ninja who strikes from the darkness.',
    emoji: '🥷',
    color: '#6366f1',
    borderColor: '#4338ca',
    spriteKey: 'ninja',
    rarity: 'common',
    unlocked: true,
    price: 0,
    levelRequired: 1,
    baseSpeed: 5.8,
    baseBombCount: 1,
    baseExplosionRange: 1,
    baseHealth: 3,
    strength: { icon: '⚡', text: 'Moves faster' },
  },
  {
    id: 'ember-knight',
    name: 'Ember Knight',
    description: 'Heavy armour, a burning sword, and no step back.',
    emoji: '⚔️',
    color: '#8c1814',
    borderColor: '#c08830',
    spriteKey: 'knight',
    rarity: 'common',
    unlocked: true,
    price: 0,
    levelRequired: 1,
    baseSpeed: 5,
    baseBombCount: 1,
    baseExplosionRange: 1,
    baseHealth: 4,
    strength: { icon: '❤️', text: 'One extra heart' },
  },
  {
    id: 'jade-alchemist',
    name: 'Jade Alchemist',
    description: 'Mixes the green stuff first and asks questions later.',
    emoji: '⚗️',
    color: '#642488',
    borderColor: '#c8841c',
    spriteKey: 'alchemist',
    rarity: 'common',
    unlocked: false,
    price: 0,
    levelRequired: 3,
    baseSpeed: 5,
    baseBombCount: 2,
    baseExplosionRange: 1,
    baseHealth: 3,
    strength: { icon: '💣', text: 'One extra bomb' },
  },
  {
    id: 'azure-rogue',
    name: 'Azure Rogue',
    description: 'Two daggers, one scarf, gone before the smoke clears.',
    emoji: '🗡️',
    color: '#2c2828',
    borderColor: '#1858b8',
    spriteKey: 'rogue',
    rarity: 'common',
    unlocked: false,
    price: 0,
    levelRequired: 6,
    baseSpeed: 5,
    baseBombCount: 1,
    baseExplosionRange: 1,
    baseHealth: 2,
    startsWithRemote: true,
    strength: { icon: '📡', text: 'Starts with the remote, but one heart less' },
  },
  {
    id: 'granite-boss',
    name: 'Granite Boss',
    description: 'Runs the quarry. Nobody has seen him hurry, or smile.',
    emoji: '🗿',
    color: '#8d949d',
    borderColor: '#12a08c',
    spriteKey: 'boss',
    rarity: 'common',
    unlocked: false,
    price: 0,
    levelRequired: 10,
    baseSpeed: 4.25,
    baseBombCount: 2,
    baseExplosionRange: 2,
    baseHealth: 3,
    strength: { icon: '💥', text: 'Extra bomb and wider blast, but slower' },
  },
  {
    id: 'iron-ranger',
    name: 'Iron Ranger',
    description: 'A heavily armored guardian with extra durability.',
    emoji: '🛡️',
    color: '#10b981',
    borderColor: '#059669',
    rarity: 'common',
    unlocked: true,
    price: 0,
    levelRequired: 1,
    baseSpeed: 4,
    baseBombCount: 1,
    baseExplosionRange: 1,
    baseHealth: 5,
  },
  {
    id: 'cyber-warrior',
    name: 'Cyber Warrior',
    description: 'Enhanced by cybernetics, fast and deadly.',
    emoji: '🤖',
    color: '#06b6d4',
    borderColor: '#0891b2',
    rarity: 'rare',
    unlocked: false,
    price: 200,
    levelRequired: 3,
    baseSpeed: 6,
    baseBombCount: 2,
    baseExplosionRange: 1,
    baseHealth: 2,
  },
  {
    id: 'volcanic-fighter',
    name: 'Volcanic Fighter',
    description: 'Born in fire, commands explosive power.',
    emoji: '🔥',
    color: '#f97316',
    borderColor: '#ea580c',
    rarity: 'epic',
    unlocked: false,
    price: 500,
    levelRequired: 5,
    baseSpeed: 4.5,
    baseBombCount: 1,
    baseExplosionRange: 2,
    baseHealth: 3,
  },
  {
    id: 'void-specter',
    name: 'Void Specter',
    description: 'A mysterious entity from another dimension.',
    emoji: '👻',
    color: '#a855f7',
    borderColor: '#9333ea',
    spriteKey: 'witch',
    rarity: 'legendary',
    unlocked: false,
    price: 1000,
    levelRequired: 8,
    baseSpeed: 7,
    baseBombCount: 3,
    baseExplosionRange: 1,
    baseHealth: 2,
  },
];

/** The character a player gets for each set of pictures. */
export const PLAYABLE = { ninja: 'shadow-ninja', knight: 'ember-knight', witch: 'little-witch', alchemist: 'jade-alchemist', rogue: 'azure-rogue', boss: 'granite-boss' } as const;

export const DEFAULT_CHARACTER_ID = 'shadow-ninja';
