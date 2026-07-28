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
  bg0:        'rgba(6,8,14,0.99)',
  bg1:        'rgba(8,12,20,0.98)',
  bg2:        'rgba(9,11,16,0.97)',
  bdr:        '1px solid rgba(74,98,120,0.5)',
  bdrDim:     '1px solid rgba(40,55,75,0.4)',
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

  const potionHoldRef = useRef<number | null>(null);
  const stopPotionHold = useCallback(() => {
    if (potionHoldRef.current !== null) { wClearTimer(potionHoldRef.current); potionHoldRef.current = null; }
  }, []);
  const startPotionHold = useCallback(() => {
    handlePotion();
    potionHoldRef.current = wSetInterval(handlePotion, 100);
  }, [handlePotion]);
  useEffect(() => stopPotionHold, [stopPotionHold]);

  const [atkBonusSecsLeft, setAtkBonusSecsLeft] = useState(0);
  useEffect(() => {
    if (!state.atkBonusExpiry) { setAtkBonusSecsLeft(0); return; }
    const tick = () => setAtkBonusSecsLeft(Math.max(0, Math.ceil((state.atkBonusExpiry! - Date.now()) / 1000)));
    tick(); const id = setInterval(tick, 500); return () => clearInterval(id);
  }, [state.atkBonusExpiry]);

  const [zerkSecsLeft, setZerkSecsLeft] = useState(0);
  useEffect(() => {
    if (!state.zerkExpiry) { setZerkSecsLeft(0); return; }
    const tick = () => setZerkSecsLeft(Math.max(0, Math.ceil((state.zerkExpiry! - Date.now()) / 1000)));
    tick(); const id = setInterval(tick, 500); return () => clearInterval(id);
  }, [state.zerkExpiry]);

  const playerDead = phase === 'player-dead';
  const enemyDead  = phase === 'enemy-dead';
  const zoneBg     = ZONE_BG_CLASSES[zone.zoneId] ?? 'zone-forest';
  const zerkActive = zerkSecsLeft > 0;
  const autoRef    = useRef(autoAttack);
  autoRef.current  = autoAttack;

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

  // Derived player data
  const weapon    = WEAPONS[player.equipment.weaponTier];
  const armor     = ARMORS[player.equipment.armorTier];
  const accessory = ACCESSORIES[player.equipment.accessoryTier];
  const sfLevel   = state.skyFortressLevel ?? 0;
  const stones    = state.foundationStones ?? 0;
  const wood      = state.meadowResources?.forest   ?? 0;
  const ore       = state.meadowResources?.mountain ?? 0;
  const stone     = state.meadowResources?.quarry   ?? 0;
  const fish      = state.meadowResources?.fishing  ?? 0;

  // Derived enemy data
  const rarity      = enemy.rarityTier !== undefined ? RARITY_TIERS[enemy.rarityTier] : null;
  const rewardMult  = enemy.rewardMult ?? 1;
  const bonusMult   = (ENEMY_REWARD_BONUS[enemy.name]?.mult ?? 1);
  const bonus       = ENEMY_REWARD_BONUS[enemy.name];
  const kills       = state.enemyKillCounts?.[enemy.name] ?? 0;
  const killBonus   = Math.floor(kills / 500);
  const nextKillAt  = (killBonus + 1) * 500;
  const xpMin = Math.round((10 + enemy.level * 5) * 0.5 * rewardMult * bonusMult);
  const xpMax = Math.round((10 + enemy.level * 5 + 5) * 0.5 * rewardMult * bonusMult);
  const gpMin = Math.round((5 + enemy.level * 3) * 0.325 * rewardMult * bonusMult);
  const gpMax = Math.round((5 + enemy.level * 3 + 8) * 0.325 * rewardMult * bonusMult);

  return (
    <div className={`combat-outer flex flex-col relative ${zoneBg}`}>

      {/* ══════════════════════════════════════════════
          PLAYER PANEL — top half
      ══════════════════════════════════════════════ */}
      <div className="combat-player-panel flex border-b" style={{ borderColor: 'rgba(74,98,120,0.45)' }}>

        {/* Hero image */}
        <div className="combat-hero-img w-52 sm:w-72 flex-shrink-0 relative flex items-center justify-center bg-black/10 self-stretch overflow-hidden">
          {heroImage && <img src={heroImage} alt="Hero" className="absolute inset-0 w-full h-full object-contain select-none" />}
          <FloatingNumbers isPlayer={true} />
          <PlayerSprite weaponTier={player.equipment.weaponTier} isDead={playerDead} heroImage={heroImage} />
        </div>

        {/* Player data */}
        <div className="combat-data flex-1 flex flex-col min-w-0 overflow-hidden" style={{ background: 'rgba(4,6,12,0.82)', backdropFilter: 'blur(3px)' }}>

          {/* ── Command header: level + core stats ── */}
          <div style={{ background: G.bg0, borderBottom: G.bdr }}>
            <div className="flex items-center gap-x-3 gap-y-0.5 px-2.5 py-1 flex-wrap">
              {/* Level badge */}
              <span className="text-sm font-black px-1.5 py-0.5 rounded" style={{ background: 'rgba(74,98,120,0.25)', color: G.bright, border: G.bdrDim }}>
                Lv.{fmtN(player.level)}
              </span>
              {/* ATK */}
              <span className="text-sm font-bold" style={{ color: '#fbbf24' }}>
                ⚔ {fmtN(player.baseAttack + (weapon?.attackBonus ?? 0))}
              </span>
              {/* DEF */}
              <span className="text-sm font-bold" style={{ color: '#60a5fa' }}>
                🛡 {fmtN(player.baseDefense + (armor?.defenseBonus ?? 0))}
              </span>
              {/* Dodge */}
              <span className="text-sm font-bold" style={{ color: '#22d3ee' }}>
                💨 {Math.round((player.dodge ?? 0.03) * 100)}%
              </span>
              {/* Crit */}
              <span className="text-sm font-bold" style={{ color: '#facc15' }}>
                🎯 {Math.round((player.critChance ?? 0.05) * 100)}%
              </span>
              {/* Crit dmg */}
              <span className="text-sm font-bold" style={{ color: '#fb923c' }}>
                💥 ×{(player.critDamage ?? 1.5).toFixed(3).replace(/\.?0+$/, '')}
              </span>
              {/* Agility */}
              <span className="text-sm font-bold" style={{ color: '#86efac' }}>
                ⚡ {fmtN(player.agility ?? 3)} agi
              </span>
              {/* ATK surge (conditional) */}
              {atkBonusSecsLeft > 0 && (
                <span className="text-sm font-bold animate-pulse" style={{ color: '#fde68a' }}>
                  ⚡ +50 ATK ({atkBonusSecsLeft}s)
                </span>
              )}
              {/* Berserk (conditional) */}
              {zerkActive && (
                <span className="text-sm font-bold animate-pulse" style={{ color: '#f87171' }}>
                  ⚡ ×4 BERSERK ({zerkSecsLeft}s)
                </span>
              )}
              {/* Gold */}
              <span className="ml-auto text-sm font-bold tabular-nums" style={{ color: '#fbbf24' }}>
                💰 {fmtN(player.gold)}
              </span>
              {/* Potions */}
              <span className="text-sm font-bold" style={{ color: '#4ade80' }}>
                🧪 {player.potions}
              </span>
            </div>
          </div>

          {/* ── Resources row ── */}
          <div style={{ background: G.bg1, borderBottom: G.bdrDim }}>
            <div className="flex items-center gap-x-4 gap-y-0 px-2.5 py-1 flex-wrap">
              {([
                { emoji: '🏰', label: 'Fortress', value: `Lv.${sfLevel}`, color: '#7dd3fc'  },
                { emoji: '🧱', label: 'Stones',   value: fmtN(stones),    color: '#fcd34d'  },
                { emoji: '🌲', label: 'Wood',      value: fmtN(wood),      color: '#86efac'  },
                { emoji: '⛰️', label: 'Ore',       value: fmtN(ore),       color: '#cbd5e1'  },
                { emoji: '🪨', label: 'Stone',     value: fmtN(stone),     color: '#fdba74'  },
                { emoji: '🐟', label: 'Fish',      value: fmtN(fish),      color: '#67e8f9'  },
              ] as const).map(r => (
                <div key={r.label} className="flex items-center gap-1">
                  <span className="text-sm" style={{ color: G.boneDim }}>{r.emoji}</span>
                  <span className="text-sm font-bold tabular-nums" style={{ color: r.color }}>{r.value}</span>
                </div>
              ))}
            </div>
          </div>

          {/* ── Gear row ── */}
          <div style={{ background: G.bg1, borderBottom: G.bdrDim }}>
            <div className="flex items-center gap-1.5 px-2.5 py-1 flex-wrap">
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded" style={{ background: 'rgba(120,53,15,0.35)', border: '1px solid rgba(217,119,6,0.35)' }}>
                <span className="text-sm">{weapon.emoji}</span>
                <span className="text-sm font-semibold" style={{ color: '#fef3c7' }}>{weapon.name}</span>
                <span className="text-sm font-bold" style={{ color: '#fbbf24' }}>+{fmtN(weapon.attackBonus)}</span>
              </span>
              <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded" style={{ background: 'rgba(30,58,138,0.35)', border: '1px solid rgba(59,130,246,0.35)' }}>
                <span className="text-sm">{armor.emoji}</span>
                <span className="text-sm font-semibold" style={{ color: '#dbeafe' }}>{armor.name}</span>
                <span className="text-sm font-bold" style={{ color: '#60a5fa' }}>+{fmtN(armor.defenseBonus)}</span>
              </span>
              {player.equipment.accessoryTier > 0 && (
                <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded" style={{ background: 'rgba(6,78,59,0.35)', border: '1px solid rgba(16,185,129,0.35)' }}>
                  <span className="text-sm">{accessory.emoji}</span>
                  <span className="text-sm font-semibold" style={{ color: '#d1fae5' }}>{accessory.name}</span>
                  <span className="text-sm font-bold" style={{ color: '#34d399' }}>+{fmtN(accessory.hpBonus)} HP</span>
                </span>
              )}
            </div>
          </div>

          {/* ── HP bar ── */}
          <div className="px-2.5 py-1" style={{ background: G.bg2, borderBottom: G.bdrDim }}>
            <div className="flex justify-between mb-0.5">
              <span className="text-sm font-bold" style={{ color: G.bone }}>❤ HP</span>
              <span className="text-sm font-mono tabular-nums font-bold" style={{ color: G.bone }}>{fmtN(player.hp)}/{fmtN(player.maxHp)}</span>
            </div>
            <HpBar current={player.hp} max={player.maxHp} size="sm" showText={false} />
          </div>

          {/* ── XP bar ── */}
          <div className="px-2.5 py-1" style={{ background: G.bg2, borderBottom: G.bdrDim }}>
            <div className="flex justify-between mb-0.5">
              <span className="text-sm font-bold" style={{ color: G.bone }}>✨ XP</span>
              <span className="text-sm font-mono tabular-nums font-bold" style={{ color: G.bone }}>{fmtN(player.xp)}/{fmtN(player.xpToNext)}</span>
            </div>
            <HpBar current={player.xp} max={player.xpToNext} color="xp" size="sm" showText={false} />
          </div>

          {/* ── Charge bar ── */}
          <div className={`px-2.5 py-1 ${playerDead ? 'invisible' : ''}`} style={{ background: G.bg2 }}>
            <div className="flex justify-between mb-0.5">
              <span className="text-sm font-bold" style={{ color: G.bone }}>⚡ Charge</span>
              <span className="text-sm font-bold" style={{ color: locked ? '#fbbf24' : '#34d399' }}>
                {locked ? 'charging…' : 'READY'}
              </span>
            </div>
            <div className="w-full h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(15,23,42,0.85)', boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.6)' }}>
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

      {/* ══════════════════════════════════════════════
          ENEMY PANEL — bottom half
      ══════════════════════════════════════════════ */}
      <div className="flex-1 flex">

        {/* Enemy data */}
        <div
          className="combat-enemy-data flex-1 flex flex-col min-w-0 overflow-hidden"
          style={{
            background: rarity ? `rgba(4,6,12,0.88)` : 'rgba(4,6,12,0.82)',
            backdropFilter: 'blur(3px)',
            ...(rarity ? { boxShadow: `inset 0 0 24px ${rarity.glowColor}44` } : {}),
          }}
        >

          {/* ── Command header: name + level + rarity + kills + rewards ── */}
          <div style={{ background: G.bg0, borderBottom: G.bdr }}>
            <div className="flex items-center gap-x-2 gap-y-0.5 px-2.5 py-1.5 flex-wrap">
              {/* Enemy name */}
              <span
                className="text-sm font-black leading-tight"
                style={rarity ? { color: rarity.glowColor, textShadow: `0 0 8px ${rarity.glowColor}` } : { color: G.bone }}
              >
                {enemy.name}
              </span>
              {/* Level */}
              <span className="text-sm font-bold px-1.5 py-0.5 rounded" style={{ background: 'rgba(153,27,27,0.3)', color: '#fca5a5', border: '1px solid rgba(239,68,68,0.3)' }}>
                Lv.{fmtN(enemy.level)}
              </span>
              {/* Rarity badge */}
              {rarity && (
                <span
                  className={`text-sm font-black px-2 py-0.5 rounded ${rarity.bgColor} ${rarity.textColor} ${rarity.borderColor} animate-pulse`}
                  style={{ textShadow: `0 0 6px ${rarity.glowColor}` }}
                >
                  {rarity.emoji} {rarity.name}
                </span>
              )}
              {/* Boss badge */}
              {enemy.isBoss && (
                <span className="text-sm font-black px-2 py-0.5 rounded animate-pulse"
                  style={{ background: 'rgba(127,29,29,0.6)', color: '#fca5a5', border: '1px solid rgba(239,68,68,0.5)', textShadow: '0 0 8px rgba(248,113,113,0.7)' }}>
                  {enemy.bossLabel}
                </span>
              )}
              {/* Kill bonus */}
              {killBonus > 0 && (
                <span className="text-sm font-bold px-1.5 py-0.5 rounded" style={{ background: 'rgba(20,83,45,0.4)', color: '#86efac', border: '1px solid rgba(74,222,128,0.35)' }}
                  title={`+${killBonus} level from ${fmtN(kills)} kills`}>
                  +{killBonus} lvl
                </span>
              )}
              {/* Kill count */}
              {kills > 0 && (
                <span className="text-sm tabular-nums" style={{ color: G.boneDim }}>
                  💀 {fmtN(kills)}{kills < nextKillAt && killBonus === 0 ? `/${fmtN(nextKillAt)}` : ''}
                </span>
              )}
              {/* Reward chips */}
              <span className="text-sm tabular-nums ml-auto" style={{ color: '#a78bfa' }}>✨ {xpMin}–{xpMax}</span>
              <span className="text-sm tabular-nums" style={{ color: '#fbbf24' }}>💰 {gpMin}–{gpMax}</span>
              {bonus && bonus.mult > 1 && (
                <span className="text-sm font-bold" style={{ color: bonus.color ?? '#fbbf24' }}>💰 {bonus.label} bonus</span>
              )}
            </div>
          </div>

          {/* ── HP bar ── */}
          <div className="px-2.5 py-1.5" style={{ background: G.bg1, borderBottom: G.bdrDim }}>
            <div className="flex justify-between mb-0.5">
              <span className="text-sm font-bold" style={{ color: G.bone }}>❤️ HP</span>
              <span className="text-sm font-mono tabular-nums font-bold" style={{ color: G.bone }}>{fmtN(enemy.hp)}/{fmtN(enemy.maxHp)}</span>
            </div>
            <HpBar current={enemy.hp} max={enemy.maxHp} color="red" size="sm" showText={false} />
          </div>

          {/* ── Stat row (flat, no cards) ── */}
          <div style={{ background: G.bg2, borderBottom: G.bdrDim }}>
            <div className="flex items-center gap-x-5 gap-y-0 px-2.5 py-1.5 flex-wrap">
              {[
                { label: 'MAX HP', value: fmtN(enemy.maxHp),  color: '#f87171' },
                { label: 'ATK',    value: fmtN(enemy.attack),  color: '#fbbf24' },
                { label: 'DEF',    value: fmtN(enemy.defense), color: '#60a5fa' },
                { label: '~GOLD',  value: fmtN(Math.round((5 + enemy.level * 3) * 0.5 * rewardMult * bonusMult)), color: '#fbbf24' },
                { label: '~XP',    value: fmtN(Math.round((10 + enemy.level * 5) * 0.5 * rewardMult * bonusMult)), color: '#a78bfa' },
              ].map(s => (
                <div key={s.label} className="flex flex-col leading-none">
                  <span className="text-sm uppercase tracking-wide" style={{ color: G.boneDim }}>{s.label}</span>
                  <span className="text-sm font-black tabular-nums" style={{ color: s.color }}>{s.value}</span>
                </div>
              ))}
              {/* Category chip */}
              <span className="ml-auto text-sm px-2 py-0.5 rounded capitalize" style={{ background: 'rgba(30,41,59,0.6)', color: G.boneDim, border: '1px solid rgba(50,65,85,0.4)' }}>
                {enemy.category}
              </span>
            </div>
          </div>

        </div>

        {/* ── Action buttons ── */}
        {!playerDead && (
          <div className="flex flex-col gap-1.5 justify-center px-1.5 py-2 flex-shrink-0" style={{ background: 'rgba(4,6,12,0.7)', borderLeft: G.bdrDim }}>
            <button
              onClick={handleAttack}
              disabled={locked || autoAttack}
              className="py-1 px-2 rounded font-bold text-sm uppercase tracking-wide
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
              className="py-1 px-2 rounded font-bold text-sm uppercase tracking-wide
                bg-emerald-800/60 text-emerald-300 border border-emerald-700/50
                hover:brightness-110 active:scale-95
                disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-150"
            >
              🧪 {player.potions}
            </button>
            <button
              onClick={() => setAutoAttack(a => !a)}
              className={`py-1 px-2 rounded font-bold text-sm uppercase tracking-wide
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

        {/* ── Pit info panel ── */}
        {state.pitMode && (
          <div className="flex flex-col items-center justify-center gap-2 px-3 py-3 flex-shrink-0" style={{ background: 'rgba(59,7,100,0.2)', borderLeft: '1px solid rgba(139,92,246,0.3)', minWidth: '80px' }}>
            <span className="text-sm font-black uppercase tracking-widest" style={{ color: '#c4b5fd' }}>💀 The Pit</span>
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-sm uppercase tracking-wide" style={{ color: '#a78bfa' }}>Wave</span>
              <span className="text-2xl font-black tabular-nums leading-none" style={{ color: '#e9d5ff' }}>{state.pitWave ?? 1}</span>
            </div>
            <div className="w-full h-px" style={{ background: 'rgba(139,92,246,0.3)' }} />
            <div className="flex flex-col items-center gap-0.5">
              <span className="text-sm uppercase tracking-wide" style={{ color: '#a78bfa' }}>Souls</span>
              <span className="text-xl font-black tabular-nums leading-none" style={{ color: '#c4b5fd' }}>{state.pitSoulsThisRun ?? 0}</span>
            </div>
          </div>
        )}

        {/* ── Enemy image ── */}
        <div className="combat-enemy-img w-64 sm:w-[352px] flex-shrink-0 relative flex items-center justify-center bg-black/10 overflow-hidden">
          {ENEMY_IMAGES[enemy.name] ? (
            <img src={ENEMY_IMAGES[enemy.name]} alt={enemy.name} className="absolute inset-0 w-full h-full object-contain select-none" />
          ) : (
            <EnemySprite emoji={enemy.emoji} category={enemy.category} phase={phase} isDead={enemyDead} />
          )}
          <FloatingNumbers isPlayer={false} />
        </div>

      </div>

    </div>
  );
}
