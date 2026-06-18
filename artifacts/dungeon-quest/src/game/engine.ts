import { ZONES } from './data';
import type { PlayerStats } from './types';

export function calculateDamage(
  attack: number,
  defense: number,
  critChance = 0.12,
  critDamage = 1.8,
): { damage: number; isCrit: boolean } {
  const isCrit = Math.random() < critChance;
  const variance = Math.floor(Math.random() * 5) - 2;
  const base = Math.max(1, attack - defense + variance);
  const damage = isCrit ? Math.floor(base * critDamage) : base;
  return { damage: Math.max(1, damage), isCrit };
}

export function xpToNextLevel(level: number): number {
  return Math.round(50 * Math.pow(level, 1.4));
}

export function calculateXpGain(enemyLevel: number): number {
  return Math.round((10 + enemyLevel * 5 + Math.random() * 5) * 0.5);
}

export function calculateGoldGain(enemyLevel: number): number {
  return Math.round((5 + enemyLevel * 3 + Math.random() * 8) * 0.5);
}

export function applyLevelUp(player: PlayerStats): { player: PlayerStats; leveled: boolean; newLevel: number } {
  let p = { ...player };
  let leveled = false;
  let newLevel = p.level;

  while (p.xp >= p.xpToNext) {
    p.xp -= p.xpToNext;
    p.level += 1;
    newLevel = p.level;
    p.xpToNext = xpToNextLevel(p.level);
    const hpGain = 10 + Math.floor(p.level / 3) * 2;
    p.maxHp += hpGain;
    p.hp = Math.min(p.maxHp, p.hp + Math.floor(hpGain / 2));
    p.baseAttack  += 2 + Math.floor(p.level / 5);
    p.baseDefense += 2 + Math.floor(p.level / 5);
    p.agility     += 2 + Math.floor(p.level / 8);
    p.critChance   = Math.min(0.75, p.critChance + 0.012);
    p.critDamage   = Math.min(4.5,  p.critDamage + 0.035);
    p.dodge        = Math.min(0.55, p.dodge      + 0.010);
    leveled = true;
  }

  return { player: p, leveled, newLevel };
}

export function getZoneData(zoneId: number) {
  return ZONES[Math.min(zoneId, ZONES.length - 1)];
}

export function getTotalAttack(player: PlayerStats, weaponBonus: number): number {
  return player.baseAttack + weaponBonus;
}

export function getTotalDefense(player: PlayerStats, armorBonus: number): number {
  return player.baseDefense + armorBonus;
}

export function getPlayerEmoji(weaponTier: number): string {
  const emojis = ['🧑', '🧑', '🗡️', '⚔️', '🛡️'];
  return emojis[Math.min(weaponTier, emojis.length - 1)];
}
