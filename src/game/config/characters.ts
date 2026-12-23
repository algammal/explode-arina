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
  spriteKey?: 'ninja' | 'knight' | 'witch' | 'alchemist' | 'rogue';
  rarity: CharacterRarity;
  unlocked: boolean;
  price: number;          // coins (0 = free)
  levelRequired: number;
  baseSpeed: number;      // tiles/second (multiplier over CONFIG.MOVEMENT_SPEED)
  baseBombCount: number;
  baseExplosionRange: number;
  baseHealth: number;
}

export const CHARACTERS: CharacterData[] = [
  {
    // Plays exactly like the Shadow Ninja; the characters get different strengths in a later stage.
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
    baseExplosionRange: 1,
    baseHealth: 3,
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
    baseSpeed: 5,
    baseBombCount: 1,
    baseExplosionRange: 1,
    baseHealth: 3,
  },
  {
    // Plays exactly like the Shadow Ninja, as the witch does.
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
    baseHealth: 3,
  },
  {
    // Plays exactly like the Shadow Ninja for now.
    id: 'jade-alchemist',
    name: 'Jade Alchemist',
    description: 'Mixes the green stuff first and asks questions later.',
    emoji: '⚗️',
    color: '#642488',
    borderColor: '#c8841c',
    spriteKey: 'alchemist',
    rarity: 'common',
    unlocked: true,
    price: 0,
    levelRequired: 1,
    baseSpeed: 5,
    baseBombCount: 1,
    baseExplosionRange: 1,
    baseHealth: 3,
  },
  {
    // Plays exactly like the Shadow Ninja for now.
    id: 'azure-rogue',
    name: 'Azure Rogue',
    description: 'Two daggers, one scarf, gone before the smoke clears.',
    emoji: '🗡️',
    color: '#2c2828',
    borderColor: '#1858b8',
    spriteKey: 'rogue',
    rarity: 'common',
    unlocked: true,
    price: 0,
    levelRequired: 1,
    baseSpeed: 5,
    baseBombCount: 1,
    baseExplosionRange: 1,
    baseHealth: 3,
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
export const PLAYABLE = { ninja: 'shadow-ninja', knight: 'ember-knight', witch: 'little-witch', alchemist: 'jade-alchemist', rogue: 'azure-rogue' } as const;

export const DEFAULT_CHARACTER_ID = 'shadow-ninja';
