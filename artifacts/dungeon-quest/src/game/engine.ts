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
  return Math.round((5 + enemyLevel * 3 + Math.random() * 8) * 0.325);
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
    const hpGain = Math.round((10 + Math.floor(p.level / 3) * 2) * 0.60);
    p.maxHp += hpGain;
    p.hp = Math.min(p.maxHp, p.hp + Math.floor(hpGain / 2));
    p.baseAttack  += Math.max(1, Math.round((1 + Math.floor(p.level / 30)) * 0.60));
    p.baseDefense += Math.floor(p.level / 50);
    p.agility     += (p.level % 14 === 0 ? 1 : 0);
    const critWasMaxed = p.critChance >= 0.60;
    p.critChance   = Math.min(0.60, p.critChance + 0.00015);
    p.critDamage   = Math.min(8.0,  p.critDamage + 0.00375);
    // Once crit is already at 60%, every level rolls into Multi-hit % instead
    if (critWasMaxed) p.multiHitPct = (p.multiHitPct ?? 0) + 0.01;
    p.dodge        = Math.min(0.40, p.dodge      + 0.00075);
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
