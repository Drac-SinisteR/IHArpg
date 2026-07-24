import { useState, useEffect, useRef, useCallback } from 'react';
import { wSetTimeout, wClearTimer, wSetInterval } from '@/lib/workerTimer';
import { useGame } from '@/game/useGame';
import { ZONES, WEAPONS, ARMORS, ACCESSORIES, ENEMY_IMAGES, RARITY_TIERS, ENEMY_REWARD_BONUS } from '@/game/data';
import { HpBar } from './HpBar';
import { FloatingNumbers } from './FloatingNumbers';
import { PlayerSprite, EnemySprite } from './CharacterSprite';
import { fmtN } from '@/lib/utils';

const ZONE_BG_CLASSES = [
  'zone-forest','zone-cave','zone-castle','zone-demon',
  'zone-tundra','zone-volcanic','zone-sunken','zone-swamp',
  'zone-shadow','zone-crystal','zone-sky','zone-meadow',
  'zone-dragon','zone-abyss','zone-plague','zone-temple',
  'zone-void','zone-celestial','zone-chaos','zone-infernal',
  'zone-astral','zone-blood','zone-nexus','zone-iron',
  'zone-purgatory','zone-eternalfrost','zone-ghostrealm','zone-necropolis',
  'zone-lavathrone','zone-stormcitadel','zone-jungle','zone-dread',
  'zone-shattered','zone-twilightabyss','zone-underworldgate','zone-empire',
  'zone-warprift','zone-titans','zone-godsdomain','zone-omegawaste',
  'zone-soulforge','zone-demonlord','zone-voidlord','zone-dimbreak',
  'zone-eternity','zone-absvoid','zone-creation','zone-finalabyss',
  'zone-singular','zone-origin',
];

const G = {
  sectionBg:  'rgba(4,5,8,0.98)',
  sectionBdr: '1px solid rgba(55,70,90,0.65)',
  rowBg:      'rgba(9,11,16,0.97)',
  rowBdr:     '1px solid rgba(50,65,85,0.45)',
  accent:     '#4a6278',
  bone:       '#b8c8d8',
  boneDim:    '#5a7080',
  bright:     '#8aaac8',
};


interface CombatZoneProps {
  autoAttack: boolean;
  setAutoAttack: React.Dispatch<React.SetStateAction<boolean>>;
  speedMultiplier?: number;
}

export function CombatZone({ autoAttack, setAutoAttack, speedMultiplier = 1 }: CombatZoneProps) {
  const { state, dispatch, handleAttack, handlePotion, locked, heroImage } = useGame();
  const { player, enemy, zone, phase } = state;

  // Hold-to-use potion: fires once on press, then every 1s while held
  const potionHoldRef = useRef<number | null>(null);
  const stopPotionHold = useCallback(() => {
    if (potionHoldRef.current !== null) {
      wClearTimer(potionHoldRef.current);
      potionHoldRef.current = null;
    }
  }, []);
  const startPotionHold = useCallback(() => {
    handlePotion();
    potionHoldRef.current = wSetInterval(handlePotion, 100);
  }, [handlePotion]);
  // Clean up on unmount
  useEffect(() => stopPotionHold, [stopPotionHold]);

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

  const [zerkSecsLeft, setZerkSecsLeft] = useState(0);
  useEffect(() => {
    if (!state.zerkExpiry) { setZerkSecsLeft(0); return; }
    const tick = () => {
      const left = Math.max(0, Math.ceil((state.zerkExpiry! - Date.now()) / 1000));
      setZerkSecsLeft(left);
    };
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [state.zerkExpiry]);

  const playerDead = phase === 'player-dead';
  const enemyDead  = phase === 'enemy-dead';
  const zoneBg     = ZONE_BG_CLASSES[zone.zoneId] ?? 'zone-forest';

  const zerkActive = zerkSecsLeft > 0;
  const autoRef = useRef(autoAttack);
  autoRef.current = autoAttack;

  useEffect(() => {
    if (!autoAttack || locked || playerDead) return;
    const delay = Math.max(50, Math.round((zerkActive ? 125 : 500) / speedMultiplier));
    const id = wSetTimeout(() => { if (autoRef.current) handleAttack(); }, delay);
    return () => wClearTimer(id);
  }, [autoAttack, locked, playerDead, handleAttack, zerkActive, speedMultiplier]);


  const [chargeKey, setChargeKey] = useState(0);
  const prevLockedRef = useRef(locked);
  useEffect(() => {
    if (!prevLockedRef.current && locked && !playerDead) setChargeKey(k => k + 1);
    prevLockedRef.current = locked;
  }, [locked, playerDead]);


  return (
    <div className={`combat-outer flex flex-col relative ${zoneBg}`}>


      {/* ── Player panel (left half) ─────────────────────────────────── */}
      <div className="combat-player-panel flex border-b border-white/10">

        {/* Image */}
        <div className="combat-hero-img w-52 sm:w-72 flex-shrink-0 relative flex items-center justify-center bg-black/10 self-stretch overflow-hidden">
          {heroImage && (
            <img
              src={heroImage}
              alt="Hero"
              className="absolute inset-0 w-full h-full object-contain select-none"
            />
          )}
          <FloatingNumbers isPlayer={true} />
          <PlayerSprite
            weaponTier={player.equipment.weaponTier}
            isDead={playerDead}
            heroImage={heroImage}
          />
        </div>

        {/* Data */}
        <div className="combat-data flex-1 flex flex-col justify-start gap-0.5 px-4 py-1.5 bg-black/25 backdrop-blur-sm min-w-0 overflow-hidden">

          {/* ── Unified stats + fortress + gathering panel ── */}
          {(() => {
            const weapon    = WEAPONS[player.equipment.weaponTier];
            const armor     = ARMORS[player.equipment.armorTier];
            const accessory = ACCESSORIES[player.equipment.accessoryTier];
            const sfLevel   = state.skyFortressLevel ?? 0;
            const stones    = state.foundationStones ?? 0;
            const wood      = state.meadowResources?.forest   ?? 0;
            const ore       = state.meadowResources?.mountain ?? 0;
            const stone     = state.meadowResources?.quarry   ?? 0;
            const fish      = state.meadowResources?.fishing  ?? 0;
            return (
              <div className="flex flex-col gap-1">

                {/* ── Stats + fortress + resources: one unified card ── */}
                <div className="rounded-lg px-2 py-1.5 flex flex-col gap-1" style={{ background: G.rowBg, border: G.rowBdr }}>

                  {/* Level + combat stats */}
                  <div className="flex items-start gap-2">
                    <span className="text-sm px-2 py-0.5 bg-primary/20 text-primary rounded border border-primary/30 font-bold flex-shrink-0 mt-0.5">
                      Lv.{player.level}
                    </span>
                    <div className="grid grid-cols-4 gap-x-3 gap-y-0.5 flex-1 min-w-0">
                      {[
                        { label: '⚔ Attack',    value: player.baseAttack + (weapon?.attackBonus ?? 0), color: 'text-amber-400', hide: false },
                        { label: '🛡 Defense',  value: player.baseDefense + (armor?.defenseBonus ?? 0), color: 'text-blue-400', hide: false },
                        { label: '🧪 Potions',  value: player.potions, color: 'text-emerald-400', hide: false },
                        { label: '⚡ Agility',  value: player.agility ?? 3, color: 'text-emerald-300', hide: false },
                        { label: '💨 Dodge',    value: `${Math.round((player.dodge ?? 0.03) * 100)}%`, color: 'text-cyan-400', hide: false },
                        { label: '🎯 Crit',     value: `${Math.round((player.critChance ?? 0.05) * 100)}%`, color: 'text-yellow-400', hide: false },
                        { label: '💥 Crit Dmg', value: `×${(player.critDamage ?? 1.5).toFixed(1)}`, color: 'text-orange-400', hide: false },
                        { label: '⚡ ATK Surge', value: atkBonusSecsLeft > 0 ? `+50 (${atkBonusSecsLeft}s)` : '+50', color: 'text-amber-300 animate-pulse', hide: atkBonusSecsLeft <= 0 },
                        { label: '⚡ BERSERK', value: zerkSecsLeft > 0 ? `×4 spd (${zerkSecsLeft}s)` : '×4 spd', color: 'text-red-400 animate-pulse', hide: !zerkActive },
                      ].map(stat => (
                        <div key={stat.label} className={`flex flex-col leading-none ${stat.hide ? 'invisible' : ''}`}>
                          <span className="text-[12px] uppercase tracking-wide" style={{ color: G.boneDim }}>{stat.label}</span>
                          <span className={`text-sm font-bold ${stat.color}`}>{stat.value}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Divider */}
                  <div className="border-t" style={{ borderColor: 'rgba(50,65,85,0.45)' }} />

                  {/* Fortress + gathering resources — same label/value style as stats */}
                  <div className="grid grid-cols-6 gap-x-2 gap-y-0.5">
                    {([
                      { emoji: '🏰', label: 'Fortress', value: `Lv.${sfLevel}`, color: 'text-sky-300'     },
                      { emoji: '🧱', label: 'Stones',   value: fmtN(stones),    color: 'text-amber-300'   },
                      { emoji: '🌲', label: 'Wood',     value: fmtN(wood),      color: 'text-emerald-300' },
                      { emoji: '⛰️', label: 'Ore',      value: fmtN(ore),       color: 'text-slate-200'   },
                      { emoji: '🪨', label: 'Stone',    value: fmtN(stone),     color: 'text-orange-300'  },
                      { emoji: '🐟', label: 'Fish',     value: fmtN(fish),      color: 'text-cyan-300'    },
                    ] as const).map(r => (
                      <div key={r.label} className="flex flex-col leading-none">
                        <span className="text-[12px] uppercase tracking-wide" style={{ color: G.boneDim }}>{r.emoji} {r.label}</span>
                        <span className={`text-sm font-bold tabular-nums ${r.color}`}>{r.value}</span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* ── Gear — below the unified panel ── */}
                <div className="flex flex-wrap gap-1 leading-none">
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-900/40 border border-amber-700/50">
                    <span>{weapon.emoji}</span>
                    <span className="text-[13px] font-semibold text-amber-100">{weapon.name}</span>
                    <span className="text-[13px] font-bold text-amber-400">+{fmtN(weapon.attackBonus)} ATK</span>
                  </span>
                  <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-blue-900/40 border border-blue-700/50">
                    <span>{armor.emoji}</span>
                    <span className="text-[13px] font-semibold text-blue-100">{armor.name}</span>
                    <span className="text-[13px] font-bold text-blue-400">+{fmtN(armor.defenseBonus)} DEF</span>
                  </span>
                  {player.equipment.accessoryTier > 0 && (
                    <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-emerald-900/40 border border-emerald-700/50">
                      <span>{accessory.emoji}</span>
                      <span className="text-[13px] font-semibold text-emerald-100">{accessory.name}</span>
                      <span className="text-[13px] font-bold text-emerald-400">+{fmtN(accessory.hpBonus)} HP</span>
                    </span>
                  )}
                </div>

              </div>
            );
          })()}

          {/* HP bar */}
          <div>
            <div className="flex justify-between text-sm mb-0.5" style={{ color: G.bone }}>
              <span className="font-semibold">❤ HP</span>
              <span className="font-mono tabular-nums font-bold">{fmtN(player.hp)}/{fmtN(player.maxHp)}</span>
            </div>
            <HpBar current={player.hp} max={player.maxHp} size="sm" showText={false} />
          </div>

          {/* Gold + Gems — under HP bar */}
          <div className="flex items-center gap-3 text-sm">
            <span className="font-semibold flex-shrink-0" style={{ color: G.boneDim }}>💰 Gold</span>
            <span className="font-mono tabular-nums font-bold" style={{ color: '#f59e0b' }}>{fmtN(player.gold)}</span>
            {(state.gems ?? 0) > 0 && (
              <>
                <span className="flex-shrink-0" style={{ color: G.boneDim, fontSize: '10px' }}>·</span>
                <span className="font-semibold flex-shrink-0" style={{ color: G.boneDim }}>💎 Gems</span>
                <span className="font-mono tabular-nums font-bold" style={{ color: '#c084fc' }}>{fmtN(state.gems ?? 0)}</span>
              </>
            )}
          </div>

          {/* XP bar */}
          <div>
            <div className="flex justify-between text-base mb-0.5" style={{ color: G.bone }}>
              <span className="font-semibold">✨ XP</span>
              <span className="font-mono tabular-nums font-bold">{fmtN(player.xp)}/{fmtN(player.xpToNext)}</span>
            </div>
            <HpBar current={player.xp} max={player.xpToNext} color="xp" size="sm" showText={false} />
          </div>

          {/* Row 6: charge bar — always rendered so height stays fixed */}
          <div className={playerDead ? 'invisible' : ''}>
            <div className="flex justify-between text-sm mb-0.5" style={{ color: G.bone }}>
              <span>⚡ Charge</span>
              <span className={locked ? 'text-amber-400 font-bold' : 'text-emerald-400 font-bold'}>{locked ? 'charging…' : 'READY'}</span>
            </div>
            <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(15,23,42,0.85)', boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.6), inset 0 0 0 2px rgba(255,255,255,0.28)' }}>
              <div
                key={chargeKey}
                className={`h-full rounded-full ${locked ? 'attack-charge-bar' : 'bar-shimmer'}`}
                style={{
                  width: locked ? undefined : '100%',
                  background: locked ? 'linear-gradient(90deg,#92400e,#f59e0b,#fbbf24)' : 'linear-gradient(90deg,#065f46,#10b981,#34d399)',
                  boxShadow: locked ? '0 0 8px rgba(245,158,11,0.7)' : '0 0 6px rgba(16,185,129,0.6)',
                }}
              />
            </div>
          </div>

        </div>
      </div>

      {/* ── Enemy panel (right half) ─────────────────────────────────── */}
      <div className="flex-1 flex">

        {/* Data */}
        {(() => {
          const rarity = enemy.rarityTier !== undefined ? RARITY_TIERS[enemy.rarityTier] : null;
          return (
        <div
          className="combat-enemy-data flex-1 flex flex-col justify-center gap-3 px-5 py-4 bg-black/25 backdrop-blur-sm"
          style={rarity ? { boxShadow: `inset 0 0 30px ${rarity.glowColor}, inset 0 0 0 1px ${rarity.glowColor}` } : undefined}
        >

          {/* Rarity + Boss badges — always occupies one row so layout never shifts */}
          <div className="flex items-center gap-2 flex-wrap min-h-[28px]">
            {rarity && (
              <div className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-widest border ${rarity.bgColor} ${rarity.textColor} ${rarity.borderColor} animate-pulse`}
                style={{ textShadow: `0 0 8px ${rarity.glowColor}` }}
              >
                {rarity.emoji} {rarity.name} <span className="opacity-70">×{rarity.rewardMult} rewards</span>
              </div>
            )}
            {enemy.isBoss && (
              <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-extrabold uppercase tracking-widest border bg-red-950/90 text-red-200 border-red-500 animate-pulse"
                style={{ textShadow: '0 0 10px rgba(248,113,113,0.9)' }}
              >
                {enemy.bossLabel}
              </div>
            )}
          </div>

          {/* Name + level */}
          <div className="flex items-center gap-2 flex-wrap">
            <span
              className={`font-bold text-base leading-tight ${rarity ? rarity.textColor : 'text-foreground'}`}
              style={rarity ? { textShadow: `0 0 10px ${rarity.glowColor}` } : undefined}
            >
              {enemy.name}
            </span>
            <span className="text-xs px-1.5 py-0.5 bg-red-900/40 text-red-300 rounded border border-red-700/40">
              Lv.{enemy.level}
            </span>
            {(() => {
              const mult = (enemy.rewardMult ?? 1) * (ENEMY_REWARD_BONUS[enemy.name]?.mult ?? 1);
              const xpMin = Math.round((10 + enemy.level * 5) * 0.5 * mult);
              const xpMax = Math.round((10 + enemy.level * 5 + 5) * 0.5 * mult);
              const gpMin = Math.round((5 + enemy.level * 3) * 0.325 * mult);
              const gpMax = Math.round((5 + enemy.level * 3 + 8) * 0.325 * mult);
              return (<>
                <span className="text-xs px-1.5 py-0.5 rounded tabular-nums"
                  style={{ background: 'rgba(139,92,246,0.12)', color: '#a78bfa', border: '1px solid rgba(139,92,246,0.2)' }}
                  title="Base XP reward range (before your bonuses)">
                  ✨ {xpMin}–{xpMax} XP
                </span>
                <span className="text-xs px-1.5 py-0.5 rounded tabular-nums"
                  style={{ background: 'rgba(234,179,8,0.1)', color: '#fbbf24', border: '1px solid rgba(234,179,8,0.22)' }}
                  title="Base gold reward range (before your bonuses)">
                  💰 {gpMin}–{gpMax} GP
                </span>
              </>);
            })()}
            {(() => {
              const kills = state.enemyKillCounts?.[enemy.name] ?? 0;
              const killBonus = Math.floor(kills / 500);
              const nextAt = (killBonus + 1) * 500;
              if (killBonus > 0) {
                return (
                  <span className="text-xs px-1.5 py-0.5 bg-green-900/50 text-green-300 rounded border border-green-600/60 font-bold"
                    title={`+${killBonus} level from ${kills} kills — next bonus at ${nextAt} kills`}>
                    +{killBonus} lvl
                  </span>
                );
              }
              if (kills > 0) {
                return (
                  <span className="text-xs px-1.5 py-0.5 bg-slate-800/50 text-slate-200 rounded border border-slate-600/40 tabular-nums"
                    title={`${fmtN(nextAt - kills)} more kills for +1 level bonus`}>
                    {fmtN(kills)}/{fmtN(nextAt)}
                  </span>
                );
              }
              return null;
            })()}
            {(state.enemyKillCounts?.[enemy.name] ?? 0) > 0 && (
              <span className="text-xs px-1.5 py-0.5 bg-slate-800/60 text-slate-200 rounded border border-slate-500/60">
                💀 ×{fmtN(state.enemyKillCounts?.[enemy.name] ?? 0)}
              </span>
            )}
          </div>

          {/* HP bar */}
          <div>
            <div className="flex justify-between text-sm text-white mb-1">
              <span>❤️ HP</span>
              <span className="font-mono tabular-nums">{fmtN(enemy.hp)}/{fmtN(enemy.maxHp)}</span>
            </div>
            <HpBar current={enemy.hp} max={enemy.maxHp} color="red" size="sm" showText={false} />
          </div>

          {/* Stat totals row — all values include kill-level bonuses, rarity mult & reward bonus */}
          {(() => {
            const rewardMult = enemy.rewardMult ?? 1;
            const bonus      = ENEMY_REWARD_BONUS[enemy.name];
            const bonusMult  = bonus?.mult ?? 1;
            const approxGold = Math.round((5 + enemy.level * 3) * 0.5 * rewardMult * bonusMult);
            const approxXp   = Math.round((10 + enemy.level * 5) * 0.5 * rewardMult * bonusMult);
            const stats = [
              { label: 'HP',    value: enemy.maxHp },
              { label: 'ATK',   value: enemy.attack },
              { label: 'DEF',   value: enemy.defense },
              { label: '~Gold', value: approxGold },
              { label: '~XP',   value: approxXp },
            ];
            return (
              <div className="flex flex-col gap-1">
                {/* Bonus label — always reserves space so grid never shifts */}
                <div className={`min-h-[20px] ${bonus && bonus.mult > 1 ? '' : 'invisible pointer-events-none'}`}>
                  <div className={`self-start text-[12px] font-bold px-2 py-0.5 rounded border border-amber-600/50 bg-amber-900/30 ${bonus?.color ?? ''}`}>
                    💰 {bonus?.label ?? '—'} Gold &amp; XP
                  </div>
                </div>
                <div className="grid grid-cols-5 gap-1">
                  {stats.map(s => (
                    <div key={s.label} className="flex flex-col items-center py-1.5 rounded-lg border border-green-700/40 bg-green-900/20">
                      <span className="text-[12px] text-green-400/70 uppercase tracking-wide font-semibold leading-none mb-0.5">{s.label}</span>
                      <span className="text-sm font-black text-green-300 tabular-nums leading-none">{fmtN(s.value as number)}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })()}

          {/* Category */}
          <div>
            <span className="text-xs px-2 py-0.5 bg-slate-800/60 text-slate-200 rounded border border-slate-500/60 capitalize">
              {enemy.category}
            </span>
          </div>

        </div>
          );
        })()}

        {/* Action buttons — vertical column left of enemy image */}
        {!playerDead && (
          <div className="flex flex-col gap-1.5 justify-center px-1.5 py-2 flex-shrink-0" style={{ background: 'rgba(0,0,0,0.2)' }}>
            <button
              onClick={handleAttack}
              disabled={locked || autoAttack}
              className="py-1 px-2 rounded font-bold text-[12px] uppercase tracking-wide
                bg-primary text-primary-foreground border border-primary/50
                hover:brightness-110 active:scale-95
                disabled:opacity-40 disabled:cursor-not-allowed
                transition-all duration-150 shadow-sm shadow-primary/20"
            >
              {locked ? '⚡…' : '⚔ ATK'}
            </button>
            <button
              onPointerDown={player.potions > 0 && player.hp < player.maxHp ? startPotionHold : undefined}
              onPointerUp={stopPotionHold}
              onPointerLeave={stopPotionHold}
              disabled={player.potions <= 0 || player.hp >= player.maxHp}
              className="py-1 px-2 rounded font-bold text-[12px] uppercase tracking-wide
                bg-emerald-800/60 text-emerald-300 border border-emerald-700/50
                hover:brightness-110 active:scale-95
                disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-150"
            >
              🧪 {player.potions}
            </button>
            <button
              onClick={() => setAutoAttack(a => !a)}
              className={`py-1 px-2 rounded font-bold text-[12px] uppercase tracking-wide
                border transition-all duration-150 active:scale-95
                ${autoAttack
                  ? 'bg-amber-600/80 text-amber-100 border-amber-500/70 shadow-sm shadow-amber-500/20'
                  : 'bg-slate-700/60 text-white border-slate-600/50 hover:brightness-110'
                }`}
            >
              {autoAttack ? '⚡ ON' : '💤 AUTO'}
            </button>
          </div>
        )}

        {/* Pit info panel — between buttons and enemy image */}
        {state.pitMode && (
          <div className="flex flex-col items-center justify-center gap-2 px-3 py-3 flex-shrink-0 border-l border-purple-800/40" style={{ background: 'rgba(88,28,135,0.18)', minWidth: '80px' }}>
            <span className="text-[10px] font-black uppercase tracking-widest text-purple-300">💀 The Pit</span>
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-[10px] text-purple-400 uppercase tracking-wide">Wave</span>
              <span className="text-2xl font-black text-purple-200 tabular-nums leading-none">{state.pitWave ?? 1}</span>
            </div>
            <div className="w-full h-px bg-purple-700/40" />
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-[10px] text-purple-400 uppercase tracking-wide">Souls</span>
              <span className="text-xl font-black text-purple-300 tabular-nums leading-none">{state.pitSoulsThisRun ?? 0}</span>
            </div>
          </div>
        )}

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
