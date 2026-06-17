import { useState } from 'react';
import { useGame } from '@/game/GameContext';
import { ZONES, WEAPONS, ARMORS, ACCESSORIES } from '@/game/data';
import { HpBar } from './HpBar';

export function GameHeader() {
  const { state, saveGame, resetGame } = useGame();
  const [savedFlash, setSavedFlash] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  function handleSave() {
    saveGame();
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1500);
  }

  function handleReset() {
    if (!confirmReset) { setConfirmReset(true); return; }
    setConfirmReset(false);
    resetGame();
  }
  const { player, enemy, zone } = state;
  const zoneData = ZONES[zone.zoneId] ?? ZONES[0];
  const killsToAdvance = zoneData.killsToAdvance;
  const weapon = WEAPONS[player.equipment.weaponTier];
  const armor = ARMORS[player.equipment.armorTier];
  const accessory = ACCESSORIES[player.equipment.accessoryTier];
  const totalAttack = player.baseAttack + weapon.attackBonus;
  const totalDefense = player.baseDefense + armor.defenseBonus;
  const xpPct = Math.min(100, (player.xp / player.xpToNext) * 100);

  return (
    <header className="w-full border-b border-border bg-card/95 backdrop-blur-sm z-20">
      <div className="max-w-6xl mx-auto px-4 py-3">
        {/* Title + Save/Reset */}
        <div className="flex items-center justify-center gap-3 mb-2">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">⚔ Dungeon Quest ⚔</span>
          <button
            onClick={handleSave}
            className="text-xs px-2 py-0.5 rounded border border-emerald-700/50 bg-emerald-900/30 text-emerald-400 hover:bg-emerald-800/50 transition-colors"
          >
            {savedFlash ? '✓ Saved!' : '💾 Save'}
          </button>
          <button
            onClick={handleReset}
            onBlur={() => setConfirmReset(false)}
            className={`text-xs px-2 py-0.5 rounded border transition-colors ${
              confirmReset
                ? 'border-red-500 bg-red-900/60 text-red-300 animate-pulse'
                : 'border-red-800/50 bg-red-900/20 text-red-500 hover:bg-red-900/40'
            }`}
          >
            {confirmReset ? '⚠ Confirm Reset?' : '🗑 Reset'}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-4 items-start">
          {/* Player Info - Left */}
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <span className="text-base font-bold text-foreground">{player.name}</span>
              <span className="text-xs px-2 py-0.5 bg-primary/20 text-primary rounded-full border border-primary/30">
                Lv. {player.level}
              </span>
              <span className="text-xs text-amber-400 font-bold">💰 {player.gold}</span>
            </div>

            {/* HP bar */}
            <div>
              <div className="flex justify-between text-xs text-muted-foreground mb-1">
                <span>❤️ HP</span>
                <span className="font-mono">{player.hp}/{player.maxHp}</span>
              </div>
              <HpBar current={player.hp} max={player.maxHp} showText={false} size="sm" />
            </div>

            {/* XP bar */}
            <div>
              <div className="flex justify-between text-xs text-muted-foreground mb-1">
                <span>✨ XP</span>
                <span className="font-mono">{player.xp}/{player.xpToNext}</span>
              </div>
              <div className="relative w-full h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                <div
                  className="hp-bar-fill absolute left-0 top-0 h-full rounded-full bg-violet-500"
                  style={{ width: `${xpPct}%` }}
                />
              </div>
            </div>

            {/* Stats */}
            <div className="flex gap-3 text-xs text-muted-foreground">
              <span>⚔ ATK {totalAttack}</span>
              <span>🛡 DEF {totalDefense}</span>
              <span>{accessory.emoji} +{accessory.hpBonus} HP</span>
              <span>🧪 ×{player.potions}</span>
            </div>
          </div>

          {/* Zone Info - Center */}
          <div className="flex flex-col items-center gap-2 text-center">
            <div className="text-sm font-bold text-cyan-400">{zoneData.name}</div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs px-2 py-0.5 bg-cyan-900/30 text-cyan-300 rounded-full border border-cyan-700/40">
                {zoneData.difficulty}
              </span>
              {killsToAdvance < Infinity && (
                <span className="text-xs text-muted-foreground">
                  Zone: {zone.killsInZone}/{killsToAdvance}
                </span>
              )}
            </div>
            {killsToAdvance < Infinity && (
              <div className="w-24 h-1.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                <div
                  className="h-full hp-bar-fill bg-cyan-500 rounded-full"
                  style={{ width: `${Math.min(100, (zone.killsInZone / killsToAdvance) * 100)}%` }}
                />
              </div>
            )}
            <div className="text-xs text-muted-foreground">⚔ {player.totalKills} total kills</div>
          </div>

          {/* Enemy Info - Right */}
          <div className="flex flex-col gap-2 items-end">
            <div className="flex items-center gap-2">
              <span className="text-xs px-2 py-0.5 bg-red-900/30 text-red-300 rounded-full border border-red-700/40">
                Lv. {enemy.level}
              </span>
              <span className="text-base font-bold text-foreground">{enemy.emoji} {enemy.name}</span>
            </div>

            {/* Enemy HP */}
            <div className="w-full">
              <div className="flex justify-between text-xs text-muted-foreground mb-1">
                <span className="font-mono">{enemy.hp}/{enemy.maxHp}</span>
                <span>❤️ HP</span>
              </div>
              <HpBar current={enemy.hp} max={enemy.maxHp} color="red" showText={false} size="sm" />
            </div>

            {/* Enemy stats */}
            <div className="flex gap-3 text-xs text-muted-foreground">
              <span>⚔ {enemy.attack}</span>
              <span>🛡 {enemy.defense}</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
