import { useState, useEffect, useRef } from 'react';
import { useGame } from '@/game/GameContext';
import { ZONES, WEAPONS, ARMORS, ACCESSORIES, ENEMY_IMAGES } from '@/game/data';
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
  const { state, handleAttack, handlePotion, locked } = useGame();
  const { player, enemy, zone, phase } = state;

  const [atkBonusSecsLeft, setAtkBonusSecsLeft] = useState(0);
  useEffect(() => {
    if (!state.atkBonusExpiry) { setAtkBonusSecsLeft(0); return; }
    const tick = () => {
      const left = Math.max(0, Math.ceil((state.atkBonusExpiry! - Date.now()) / 1000));
      setAtkBonusSecsLeft(left);
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [state.atkBonusExpiry]);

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
    <div className={`combat-outer flex-1 flex flex-col overflow-hidden min-h-0 relative ${zoneBg}`}>

      {/* Level-up banner */}
      {state.justLeveledUp && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-6 py-2 bg-yellow-400/20 border border-yellow-400/50 rounded-full level-up-glow pointer-events-none">
          <span className="text-yellow-300 font-bold text-sm tracking-wide">⬆ Level {state.newLevel}! ⬆</span>
        </div>
      )}

      {/* CRITICAL! screen flash */}
      {state.playerJustCritted && (
        <div className="absolute inset-0 z-10 pointer-events-none crit-screen-flash" />
      )}

      {/* ── Player panel (left half) ─────────────────────────────────── */}
      <div className="combat-player-panel flex-1 flex border-b border-white/10 overflow-hidden">

        {/* Image */}
        <div className="combat-hero-img w-52 sm:w-72 flex-shrink-0 relative flex items-center justify-center bg-black/10 self-stretch overflow-hidden">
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
        <div className="combat-data flex-1 flex flex-col justify-start gap-0.5 px-4 py-1.5 bg-black/25 backdrop-blur-sm min-w-0 overflow-hidden">

          {/* Row 1: level + core stats + gold */}
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-sm px-2 py-0.5 bg-primary/20 text-primary rounded border border-primary/30 font-bold">
              Lv.{player.level}
            </span>
            <span className="text-base text-slate-200">⚔ <span className="text-amber-400 font-bold">{player.baseAttack + (state.player.equipment.weaponTier > 0 ? state.player.equipment.weaponTier * 2 : 0)}</span></span>
            <span className="text-base text-slate-200">🛡 <span className="text-blue-400 font-bold">{player.baseDefense + Math.floor(player.equipment.armorTier * 1.5)}</span></span>
            <span className="text-base text-slate-200">🪙 <span className="text-yellow-400 font-bold">{player.gold}</span></span>
            <span className="text-base text-slate-200">🧪 <span className="text-emerald-400 font-bold">{player.potions}</span></span>
            {atkBonusSecsLeft > 0 && (
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full bg-amber-500/20 border border-amber-400/50 text-xs font-bold text-amber-300 animate-pulse">
                ⚡+50 <span className="font-mono text-amber-200">{atkBonusSecsLeft}s</span>
              </span>
            )}
          </div>

          {/* Row 2: HP bar */}
          <div>
            <div className="flex justify-between text-sm text-slate-300 mb-0.5">
              <span className="font-semibold">❤ HP</span>
              <span className="font-mono tabular-nums font-bold">{player.hp}/{player.maxHp}</span>
            </div>
            <HpBar current={player.hp} max={player.maxHp} size="sm" showText={false} />
          </div>

          {/* Row 3: XP bar */}
          <div>
            <div className="flex justify-between text-sm text-slate-300 mb-0.5">
              <span className="font-semibold">✨ XP</span>
              <span className="font-mono tabular-nums">{player.xp}/{player.xpToNext}</span>
            </div>
            <HpBar current={player.xp} max={player.xpToNext} color="xp" size="sm" showText={false} />
          </div>

          {/* Row 4: secondary stats */}
          <div className="flex flex-wrap gap-x-3 gap-y-0.5 text-sm text-slate-300">
            <span title="Agility">⚡ <span className="text-emerald-400 font-bold">{player.agility ?? 3}</span></span>
            <span title="Dodge chance">💨 <span className="text-cyan-400 font-bold">{Math.round((player.dodge ?? 0.03) * 100)}%</span></span>
            <span title="Crit chance">🎯 <span className="text-yellow-400 font-bold">{Math.round((player.critChance ?? 0.05) * 100)}%</span></span>
            <span title="Crit damage">💥 ×<span className="text-orange-400 font-bold">{(player.critDamage ?? 1.5).toFixed(1)}</span></span>
          </div>

          {/* Row 5: gear */}
          <div className="flex flex-wrap gap-x-2 gap-y-0.5 text-sm text-slate-400 leading-tight">
            {(() => {
              const weapon    = WEAPONS[player.equipment.weaponTier];
              const armor     = ARMORS[player.equipment.armorTier];
              const accessory = ACCESSORIES[player.equipment.accessoryTier];
              return (
                <>
                  <span title={`Weapon: ${weapon.name}`}>{weapon.emoji} <span className="text-slate-300">{weapon.name}</span></span>
                  <span title={`Armor: ${armor.name}`}>{armor.emoji} <span className="text-slate-300">{armor.name}</span></span>
                  {player.equipment.accessoryTier > 0 && (
                    <span title={`Accessory: ${accessory.name}`}>{accessory.emoji} <span className="text-slate-300">{accessory.name}</span></span>
                  )}
                </>
              );
            })()}
          </div>

          {/* Row 6: charge bar */}
          {!playerDead && (
            <div>
              <div className="flex justify-between text-sm text-slate-400 mb-0.5">
                <span>⚡ Charge</span>
                <span className={locked ? 'text-amber-400 font-bold' : 'text-emerald-400 font-bold'}>{locked ? 'charging…' : 'READY'}</span>
              </div>
              <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(15,23,42,0.85)', boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.6), inset 0 0 0 2px rgba(255,255,255,0.28)' }}>
                <div
                  key={chargeKey}
                  className="h-full rounded-full attack-charge-bar bar-shimmer"
                  style={{ background: locked ? 'linear-gradient(90deg,#92400e,#f59e0b,#fbbf24)' : 'linear-gradient(90deg,#065f46,#10b981,#34d399)', boxShadow: locked ? '0 0 6px rgba(245,158,11,0.6)' : '0 0 6px rgba(16,185,129,0.6)' }}
                />
              </div>
            </div>
          )}

          {/* Row 7: action buttons */}
          {!playerDead && (
            <div className="flex gap-1.5">
              <button
                onClick={handleAttack}
                disabled={locked || autoAttack}
                className="flex-1 py-1.5 px-2 rounded-lg font-bold text-sm uppercase tracking-wide
                  bg-primary text-primary-foreground border border-primary/50
                  hover:brightness-110 active:scale-95
                  disabled:opacity-40 disabled:cursor-not-allowed
                  transition-all duration-150 shadow-md shadow-primary/20"
              >
                {locked ? '⚡…' : '⚔ ATK'}
              </button>
              <button
                onClick={handlePotion}
                disabled={player.potions <= 0 || player.hp >= player.maxHp || locked}
                className="flex-1 py-1.5 px-2 rounded-lg font-bold text-sm uppercase tracking-wide
                  bg-emerald-800/60 text-emerald-300 border border-emerald-700/50
                  hover:brightness-110 active:scale-95
                  disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-150"
              >
                🧪 {player.potions}
              </button>
              <button
                onClick={() => setAutoAttack(a => !a)}
                className={`flex-1 py-1.5 px-2 rounded-lg font-bold text-sm uppercase tracking-wide
                  border transition-all duration-150 active:scale-95
                  ${autoAttack
                    ? 'bg-amber-600/80 text-amber-100 border-amber-500/70 shadow-md shadow-amber-500/20'
                    : 'bg-slate-700/60 text-slate-300 border-slate-600/50 hover:brightness-110'
                  }`}
              >
                {autoAttack ? '⚡ ON' : '💤 AUTO'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* ── Enemy panel (right half) ─────────────────────────────────── */}
      <div className="flex-1 flex overflow-hidden">

        {/* Data */}
        <div className="combat-enemy-data flex-1 flex flex-col justify-center gap-3 px-5 py-4 bg-black/25 backdrop-blur-sm">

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
            <div className="flex justify-between text-sm text-slate-200 mb-1">
              <span>❤️ HP</span>
              <span className="font-mono tabular-nums">{enemy.hp}/{enemy.maxHp}</span>
            </div>
            <HpBar current={enemy.hp} max={enemy.maxHp} color="red" size="sm" showText={false} />
          </div>

          {/* Stats */}
          <div className="flex gap-4 text-sm text-slate-200">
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
        <div className="combat-enemy-img w-64 sm:w-[352px] flex-shrink-0 relative flex items-center justify-center bg-black/10 overflow-hidden">
          {ENEMY_IMAGES[enemy.name] ? (
            <img
              src={ENEMY_IMAGES[enemy.name]}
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
        </div>
      </div>

    </div>
  );
}
