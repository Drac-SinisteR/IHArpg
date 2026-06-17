import type { ZoneData, EnemyStats, EnemyCategory } from './types';

export const ZONES: ZoneData[] = [
  {
    id: 0,
    name: 'Enchanted Forest',
    difficulty: 'Novice',
    killsToAdvance: 6,
    bgGradient: 'from-emerald-950 via-green-950 to-slate-950',
    borderColor: 'border-emerald-700',
  },
  {
    id: 1,
    name: 'Dark Cave',
    difficulty: 'Apprentice',
    killsToAdvance: 8,
    bgGradient: 'from-stone-950 via-zinc-950 to-slate-950',
    borderColor: 'border-stone-600',
  },
  {
    id: 2,
    name: 'Haunted Castle',
    difficulty: 'Veteran',
    killsToAdvance: 10,
    bgGradient: 'from-violet-950 via-purple-950 to-slate-950',
    borderColor: 'border-violet-700',
  },
  {
    id: 3,
    name: 'Demon Realm',
    difficulty: 'Nightmare',
    killsToAdvance: Infinity,
    bgGradient: 'from-red-950 via-rose-950 to-slate-950',
    borderColor: 'border-red-700',
  },
];

interface EnemyTemplate {
  name: string;
  emoji: string;
  category: EnemyCategory;
  baseLevel: number;
  levelVariance: number;
}

const ZONE_ENEMIES: Record<number, EnemyTemplate[]> = {
  0: [
    { name: 'Goblin', emoji: '👺', category: 'humanoid', baseLevel: 1, levelVariance: 1 },
    { name: 'Forest Wolf', emoji: '🐺', category: 'beast', baseLevel: 1, levelVariance: 2 },
    { name: 'Giant Spider', emoji: '🕷️', category: 'beast', baseLevel: 2, levelVariance: 2 },
    { name: 'Bandit', emoji: '🧌', category: 'humanoid', baseLevel: 3, levelVariance: 2 },
    { name: 'Forest Troll', emoji: '🧌', category: 'humanoid', baseLevel: 4, levelVariance: 2 },
  ],
  1: [
    { name: 'Cave Bat', emoji: '🦇', category: 'beast', baseLevel: 5, levelVariance: 2 },
    { name: 'Rock Golem', emoji: '🗿', category: 'beast', baseLevel: 6, levelVariance: 2 },
    { name: 'Dark Elf', emoji: '🧝', category: 'humanoid', baseLevel: 7, levelVariance: 2 },
    { name: 'Cave Wyvern', emoji: '🐲', category: 'beast', baseLevel: 8, levelVariance: 2 },
    { name: 'Venomspitter', emoji: '🐍', category: 'beast', baseLevel: 9, levelVariance: 2 },
  ],
  2: [
    { name: 'Skeleton', emoji: '💀', category: 'undead', baseLevel: 10, levelVariance: 2 },
    { name: 'Ghost', emoji: '👻', category: 'undead', baseLevel: 11, levelVariance: 2 },
    { name: 'Vampire', emoji: '🧛', category: 'undead', baseLevel: 12, levelVariance: 2 },
    { name: 'Wraith', emoji: '🌑', category: 'undead', baseLevel: 13, levelVariance: 2 },
    { name: 'Lich', emoji: '🧙', category: 'undead', baseLevel: 14, levelVariance: 2 },
  ],
  3: [
    { name: 'Fire Imp', emoji: '😈', category: 'demon', baseLevel: 15, levelVariance: 3 },
    { name: 'Shadow Fiend', emoji: '👿', category: 'demon', baseLevel: 18, levelVariance: 3 },
    { name: 'Chaos Spawn', emoji: '🔮', category: 'demon', baseLevel: 20, levelVariance: 3 },
    { name: 'Hell Wyvern', emoji: '🐉', category: 'demon', baseLevel: 22, levelVariance: 3 },
    { name: 'Demon Lord', emoji: '👹', category: 'demon', baseLevel: 25, levelVariance: 3 },
  ],
};

export const ALL_ENEMY_TEMPLATES = Object.values(ZONE_ENEMIES).flat();

export function spawnEnemyByName(name: string): EnemyStats {
  const template = ALL_ENEMY_TEMPLATES.find(t => t.name === name) ?? ALL_ENEMY_TEMPLATES[0];
  const variance = Math.floor(Math.random() * (template.levelVariance + 1));
  const level = template.baseLevel + variance;
  const hp = Math.round(15 + level * 5 + Math.random() * 5);
  return {
    name: template.name,
    emoji: template.emoji,
    category: template.category,
    level,
    hp,
    maxHp: hp,
    attack: Math.round(3 + level * 1.5),
    defense: Math.round(1 + level * 0.7),
  };
}

export function spawnEnemy(zoneId: number, killsInZone: number): EnemyStats {
  const templates = ZONE_ENEMIES[zoneId] ?? ZONE_ENEMIES[3];
  const idx = Math.min(
    Math.floor(killsInZone / 2) % templates.length,
    templates.length - 1,
  );
  const template = templates[idx];
  const variance = Math.floor(Math.random() * (template.levelVariance + 1));
  const level = template.baseLevel + variance;

  const hp = Math.round(15 + level * 5 + Math.random() * 5);
  const attack = Math.round(3 + level * 1.5);
  const defense = Math.round(1 + level * 0.7);

  return {
    name: template.name,
    emoji: template.emoji,
    category: template.category,
    level,
    hp,
    maxHp: hp,
    attack,
    defense,
  };
}

export interface WeaponInfo {
  tier: number;
  name: string;
  emoji: string;
  attackBonus: number;
  cost: number;
}

export interface ArmorInfo {
  tier: number;
  name: string;
  emoji: string;
  defenseBonus: number;
  cost: number;
}

export const WEAPONS: WeaponInfo[] = [
  { tier: 0, name: 'Bare Hands', emoji: '✊', attackBonus: 0, cost: 0 },
  { tier: 1, name: 'Wooden Club', emoji: '🪵', attackBonus: 3, cost: 25 },
  { tier: 2, name: 'Iron Sword', emoji: '🗡️', attackBonus: 7, cost: 70 },
  { tier: 3, name: 'Steel Blade', emoji: '⚔️', attackBonus: 13, cost: 180 },
  { tier: 4, name: 'Enchanted Blade', emoji: '✨', attackBonus: 20, cost: 450 },
];

export const ARMORS: ArmorInfo[] = [
  { tier: 0, name: 'Rags', emoji: '🧶', defenseBonus: 0, cost: 0 },
  { tier: 1, name: 'Leather Vest', emoji: '🦺', defenseBonus: 3, cost: 25 },
  { tier: 2, name: 'Chain Mail', emoji: '🔗', defenseBonus: 7, cost: 70 },
  { tier: 3, name: 'Plate Armor', emoji: '🛡️', defenseBonus: 13, cost: 180 },
  { tier: 4, name: 'Dragon Scale', emoji: '🐲', defenseBonus: 20, cost: 450 },
];

export interface AccessoryInfo {
  tier: number;
  name: string;
  emoji: string;
  hpBonus: number;
  cost: number;
}

export const ACCESSORIES: AccessoryInfo[] = [
  { tier: 0, name: 'None', emoji: '○', hpBonus: 0, cost: 0 },
  { tier: 1, name: 'Health Charm', emoji: '🔴', hpBonus: 15, cost: 25 },
  { tier: 2, name: 'Iron Amulet', emoji: '🪬', hpBonus: 30, cost: 70 },
  { tier: 3, name: 'Mystic Pendant', emoji: '💎', hpBonus: 50, cost: 180 },
  { tier: 4, name: 'Dragon Talisman', emoji: '🏮', hpBonus: 80, cost: 450 },
];

export const POTION_COST = 30;
export const MAX_POTIONS = 3;
export const POTION_RESTORE = 40;
