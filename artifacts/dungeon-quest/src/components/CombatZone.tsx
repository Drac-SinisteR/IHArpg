import { useState, useEffect, useRef } from 'react';
import { useGame } from '@/game/GameContext';
import { ZONES, WEAPONS, ARMORS, ACCESSORIES } from '@/game/data';
import { HpBar } from './HpBar';
import { FloatingNumbers } from './FloatingNumbers';
import { PlayerSprite, EnemySprite } from './CharacterSprite';

const ZONE_BG_CLASSES = [
  'zone-forest','zone-cave','zone-castle','zone-demon',
  'zone-tundra','zone-volcanic','zone-sunken','zone-swamp',
  'zone-shadow','zone-crystal','zone-sky','zone-crypt',
  'zone-dragon','zone-abyss','zone-plague','zone-temple',
  'zone-void','zone-celestial','zone-chaos','zone-infernal',
];


interface CombatZoneProps {
  autoAttack: boolean;
  setAutoAttack: React.Dispatch<React.SetStateAction<boolean>>;
}

export function CombatZone({ autoAttack, setAutoAttack }: CombatZoneProps) {
  const { state, handleAttack, handlePotion, locked, setEnemyImage } = useGame();
  const { player, enemy, zone, phase } = state;

  const playerDead = phase === 'player-dead';
  const enemyDead  = phase === 'enemy-dead';
  const zoneBg     = ZONE_BG_CLASSES[zone.zoneId] ?? 'zone-forest';

  const autoRef = useRef(autoAttack);
  autoRef.current = autoAttack;

  useEffect(() => {
    if (!autoAttack || locked || playerDead) return;
    const timer = setTimeout(() => { if (autoRef.current) handleAttack(); }, 500);
    return () => clearTimeout(timer);
  }, [autoAttack, locked, playerDead, handleAttack]);

  useEffect(() => { if (playerDead) setAutoAttack(false); }, [playerDead]);

  const [chargeKey, setChargeKey] = useState(0);
  const prevLockedRef = useRef(locked);
  useEffect(() => {
    if (prevLockedRef.current && !locked && !playerDead) setChargeKey(k => k + 1);
    prevLockedRef.current = locked;
  }, [locked, playerDead]);


  return (
    <div className={`flex-1 flex flex-col overflow-hidden min-h-0 relative ${zoneBg}`}>

      {/* Level-up banner */}
      {state.justLeveledUp && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-6 py-2 bg-yellow-400/20 border border-yellow-400/50 rounded-full level-up-glow pointer-events-none">
          <span className="text-yellow-300 font-bold text-sm tracking-wide">⬆ Level {state.newLevel}! ⬆</span>
        </div>
      )}

      {/* ── Player panel (left half) ─────────────────────────────────── */}
      <div className="flex-1 flex border-b border-white/10 overflow-hidden">

        {/* Image */}
        <div className="w-52 sm:w-72 flex-shrink-0 relative flex items-center justify-center bg-black/10 self-stretch overflow-hidden">
          {player.heroImage && (
            <img
              src={player.heroImage}
              alt="Hero"
              className="absolute inset-0 w-full h-full object-contain select-none"
            />
          )}
          <FloatingNumbers isPlayer={true} />
          <PlayerSprite
            weaponTier={player.equipment.weaponTier}
            isDead={playerDead}
            heroImage={player.heroImage}
          />
        </div>

        {/* Data */}
        <div className="flex-1 flex flex-col justify-center gap-3 px-5 py-4 bg-black/25 backdrop-blur-sm">

          {/* Level */}
          <div className="flex items-center gap-2">
            <span className="text-xs px-1.5 py-0.5 bg-primary/20 text-primary rounded border border-primary/30">
              Lv.{player.level}
            </span>
          </div>

          {/* HP */}
          <div>
            <div className="flex justify-between text-xs text-slate-200 mb-1">
              <span>❤️ HP</span>
              <span className="font-mono tabular-nums">{player.hp}/{player.maxHp}</span>
            </div>
            <HpBar current={player.hp} max={player.maxHp} size="sm" showText={false} />
          </div>

          {/* Stats */}
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-200">
            <span>⚔ ATK <span className="text-amber-400 font-bold">{player.baseAttack + (state.player.equipment.weaponTier > 0 ? state.player.equipment.weaponTier * 2 : 0)}</span></span>
            <span>🛡 DEF <span className="text-blue-400 font-bold">{player.baseDefense + Math.floor(player.equipment.armorTier * 1.5)}</span></span>
            <span>🧪 <span className="text-emerald-400 font-bold">{player.potions}</span></span>
          </div>

          {/* Combat stats */}
          <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-200">
            <span title="Agility">⚡ AGI <span className="text-emerald-400 font-bold">{player.agility ?? 3}</span></span>
            <span title="Chance to dodge enemy attacks">💨 DODGE <span className="text-cyan-400 font-bold">{Math.round((player.dodge ?? 0.03) * 100)}%</span></span>
            <span title="Critical hit chance">🎯 CRIT <span className="text-yellow-400 font-bold">{Math.round((player.critChance ?? 0.05) * 100)}%</span></span>
            <span title="Critical hit damage multiplier">💥 CRIT×<span className="text-orange-400 font-bold">{(player.critDamage ?? 1.5).toFixed(2)}</span></span>
          </div>

          {/* Equipped gear */}
          <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs">
            {(() => {
              const weapon    = WEAPONS[player.equipment.weaponTier];
              const armor     = ARMORS[player.equipment.armorTier];
              const accessory = ACCESSORIES[player.equipment.accessoryTier];
              return (
                <>
                  <span className="text-slate-200" title={`Weapon: ${weapon.name}`}>
                    {weapon.emoji} <span className="text-slate-300">{weapon.name}</span>
                  </span>
                  <span className="text-slate-200" title={`Armor: ${armor.name}`}>
                    {armor.emoji} <span className="text-slate-300">{armor.name}</span>
                  </span>
                  {player.equipment.accessoryTier > 0 && (
                    <span className="text-slate-200" title={`Accessory: ${accessory.name}`}>
                      {accessory.emoji} <span className="text-slate-300">{accessory.name}</span>
                    </span>
                  )}
                </>
              );
            })()}
          </div>

          {/* Attack charge bar */}
          {!playerDead && (
            <div>
              <div className="flex justify-between text-[10px] text-slate-300 mb-0.5">
                <span>⚡ ATK</span>
                <span>{locked ? 'charging…' : 'READY'}</span>
              </div>
              <div className="w-full h-1.5 bg-slate-800/80 rounded-full overflow-hidden border border-slate-700/50">
                <div
                  key={chargeKey}
                  className={`h-full rounded-full attack-charge-bar ${locked ? 'bg-amber-500/70' : 'bg-amber-400'}`}
                />
              </div>
            </div>
          )}

          {/* Action buttons */}
          {!playerDead && (
            <div className="flex gap-1.5">
              <button
                onClick={handleAttack}
                disabled={locked || autoAttack}
                className="flex-1 py-1.5 px-2 rounded-lg font-bold text-xs uppercase tracking-wide
                  bg-primary text-primary-foreground border border-primary/50
                  hover:brightness-110 active:scale-95
                  disabled:opacity-40 disabled:cursor-not-allowed
                  transition-all duration-150 shadow-md shadow-primary/20"
              >
                {locked ? '⚡…' : '⚔ Atk'}
              </button>
              <button
                onClick={handlePotion}
                disabled={player.potions <= 0 || player.hp >= player.maxHp || locked}
                className="flex-1 py-1.5 px-2 rounded-lg font-bold text-xs uppercase tracking-wide
                  bg-emerald-800/60 text-emerald-300 border border-emerald-700/50
                  hover:brightness-110 active:scale-95
                  disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-150"
              >
                🧪 {player.potions}
              </button>
              <button
                onClick={() => setAutoAttack(a => !a)}
                className={`flex-1 py-1.5 px-2 rounded-lg font-bold text-xs uppercase tracking-wide
                  border transition-all duration-150 active:scale-95
                  ${autoAttack
                    ? 'bg-amber-600/80 text-amber-100 border-amber-500/70 shadow-md shadow-amber-500/20'
                    : 'bg-slate-700/60 text-slate-300 border-slate-600/50 hover:brightness-110'
                  }`}
              >
                {autoAttack ? '⚡ ON' : '💤 Auto'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Enemy panel (right half) ─────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden">

        {/* Data */}
        <div className="flex-1 flex flex-col justify-center gap-3 px-5 py-4 bg-black/25 backdrop-blur-sm">

          {/* Name + level */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-bold text-foreground text-base leading-tight">{enemy.name}</span>
            <span className="text-xs px-1.5 py-0.5 bg-red-900/40 text-red-300 rounded border border-red-700/40">
              Lv.{enemy.level}
            </span>
            {(state.enemyKillCounts?.[enemy.name] ?? 0) > 0 && (
              <span className="text-xs px-1.5 py-0.5 bg-slate-800/60 text-slate-200 rounded border border-slate-500/60">
                💀 ×{state.enemyKillCounts[enemy.name]}
              </span>
            )}
          </div>

          {/* HP */}
          <div>
            <div className="flex justify-between text-xs text-slate-200 mb-1">
              <span>❤️ HP</span>
              <span className="font-mono tabular-nums">{enemy.hp}/{enemy.maxHp}</span>
            </div>
            <HpBar current={enemy.hp} max={enemy.maxHp} color="red" size="sm" showText={false} />
          </div>

          {/* Stats */}
          <div className="flex gap-4 text-xs text-slate-200">
            <span>⚔ ATK <span className="text-red-400 font-bold">{enemy.attack}</span></span>
            <span>🛡 DEF <span className="text-slate-300 font-bold">{enemy.defense}</span></span>
          </div>

          {/* Category */}
          <div>
            <span className="text-xs px-2 py-0.5 bg-slate-800/60 text-slate-200 rounded border border-slate-500/60 capitalize">
              {enemy.category}
            </span>
          </div>
        </div>

        {/* Image */}
        <div className="w-32 sm:w-44 flex-shrink-0 relative flex items-center justify-center bg-black/10 group overflow-hidden">
          {state.enemyImages?.[enemy.name] ? (
            <img
              src={state.enemyImages[enemy.name]}
              alt={enemy.name}
              className="absolute inset-0 w-full h-full object-contain select-none"
            />
          ) : (
            <EnemySprite
              emoji={enemy.emoji}
              category={enemy.category}
              phase={phase}
              isDead={enemyDead}
            />
          )}
          <FloatingNumbers isPlayer={false} />

          {/* Upload overlay — visible on hover */}
          <div className="absolute inset-0 flex flex-col items-center justify-end pb-2 gap-1 opacity-0 group-hover:opacity-100 transition-opacity bg-black/30">
            <label className="px-2 py-1 rounded text-[10px] font-semibold bg-slate-800/90 text-slate-200 border border-slate-500/60 cursor-pointer hover:bg-slate-700/90 transition-colors">
              {state.enemyImages?.[enemy.name] ? '🖼 Change' : '📷 Upload'}
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async e => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const img = new Image();
                  img.onload = () => {
                    const maxPx = 400;
                    const scale = Math.min(maxPx / img.width, maxPx / img.height, 1);
                    const canvas = document.createElement('canvas');
                    canvas.width = Math.round(img.width * scale);
                    canvas.height = Math.round(img.height * scale);
                    canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
                    URL.revokeObjectURL(img.src);
                    setEnemyImage(enemy.name, canvas.toDataURL('image/jpeg', 0.9));
                  };
                  img.src = URL.createObjectURL(file);
                  e.target.value = '';
                }}
              />
            </label>
            {state.enemyImages?.[enemy.name] && (
              <button
                onClick={() => setEnemyImage(enemy.name, null)}
                className="px-2 py-0.5 rounded text-[10px] text-red-400/80 hover:text-red-300 bg-black/60 transition-colors"
              >
                ✕ Remove
              </button>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
