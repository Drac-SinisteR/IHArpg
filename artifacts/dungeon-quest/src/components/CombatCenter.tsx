import { useState, useEffect, useRef, useCallback } from 'react';
import { wSetTimeout, wClearTimer, wSetInterval } from '@/lib/workerTimer';
import { useGame } from '@/game/useGame';
import { ZONES, WEAPONS, ENEMY_IMAGES, RARITY_TIERS, ENEMY_REWARD_BONUS, VOID_ZONE_ID, BEYOND_ARENA_ID } from '@/game/data';
import { HpBar } from './HpBar';
import { FloatingNumbers } from './FloatingNumbers';
import { EnemySprite } from './CharacterSprite';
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

interface CombatCenterProps {
  autoAttack: boolean;
  setAutoAttack: React.Dispatch<React.SetStateAction<boolean>>;
  speedMultiplier?: number;
}

export function CombatCenter({ autoAttack, setAutoAttack, speedMultiplier = 1 }: CombatCenterProps) {
  const { state, dispatch, handleAttack, handlePotion, locked } = useGame();
  const { player, enemy, zone, phase } = state;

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
  useEffect(() => stopPotionHold, [stopPotionHold]);

  useEffect(() => {
    if (!state.skyLockStruck) return;
    const t = wSetTimeout(() => dispatch({ type: 'CLEAR_SKY_LOCK_STRIKE' }), 3500);
    return () => wClearTimer(t);
  }, [state.skyLockStruck, dispatch]);

  const [atkBonusSecsLeft, setAtkBonusSecsLeft] = useState(0);
  useEffect(() => {
    if (!state.atkBonusExpiry) { setAtkBonusSecsLeft(0); return; }
    const tick = () => setAtkBonusSecsLeft(Math.max(0, Math.ceil((state.atkBonusExpiry! - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [state.atkBonusExpiry]);

  const [zerkSecsLeft, setZerkSecsLeft] = useState(0);
  useEffect(() => {
    if (!state.zerkExpiry) { setZerkSecsLeft(0); return; }
    const tick = () => setZerkSecsLeft(Math.max(0, Math.ceil((state.zerkExpiry! - Date.now()) / 1000)));
    tick();
    const id = setInterval(tick, 500);
    return () => clearInterval(id);
  }, [state.zerkExpiry]);

  const [chargeKey, setChargeKey] = useState(0);
  const prevLockedRef = useRef(locked);
  useEffect(() => {
    if (!prevLockedRef.current && locked && phase !== 'player-dead') setChargeKey(k => k + 1);
    prevLockedRef.current = locked;
  }, [locked, phase]);

  const playerDead = phase === 'player-dead';
  const enemyDead  = phase === 'enemy-dead';
  const zerkActive = zerkSecsLeft > 0;
  const autoRef = useRef(autoAttack);
  autoRef.current = autoAttack;

  useEffect(() => {
    if (!autoAttack || locked || playerDead) return;
    const delay = Math.max(50, Math.round((zerkActive ? 125 : 500) / speedMultiplier));
    const id = wSetTimeout(() => { if (autoRef.current) handleAttack(); }, delay);
    return () => wClearTimer(id);
  }, [autoAttack, locked, playerDead, handleAttack, zerkActive, speedMultiplier]);

  const zoneData   = ZONES[zone.zoneId] ?? ZONES[0];
  const zoneBg     = ZONE_BG_CLASSES[zone.zoneId] ?? 'zone-forest';
  const pitMode    = state.pitMode;
  const rarity     = enemy.rarityTier !== undefined ? RARITY_TIERS[enemy.rarityTier] : null;
  const weapon     = WEAPONS[player.equipment.weaponTier];
  const killsToAdvance = pitMode ? Infinity : (zoneData.killsToAdvance ?? Infinity);
  const kills = state.enemyKillCounts?.[enemy.name] ?? 0;
  const killBonus = Math.floor(kills / 500);

  const rewardMult = enemy.rewardMult ?? 1;
  const bonus      = ENEMY_REWARD_BONUS[enemy.name];
  const bonusMult  = bonus?.mult ?? 1;
  const approxGold = Math.round((5 + enemy.level * 3) * 0.5 * rewardMult * bonusMult);
  const approxXp   = Math.round((10 + enemy.level * 5) * 0.5 * rewardMult * bonusMult);

  return (
    <div className={`combat-center-col flex flex-col h-full relative overflow-hidden ${zoneBg}`}>

      {/* Sky Lock overlay */}
      {state.skyLockStruck && (
        <div className="sky-lock-overlay absolute inset-0 z-50 flex items-center justify-center">
          <div className="sky-lock-inner flex flex-col items-center gap-3 px-10 py-8 rounded-3xl">
            <div className="sky-lock-icon" style={{ fontSize: '52px', lineHeight: 1 }}>⛓️</div>
            <div className="sky-lock-title">THE LOCK WEAKENS</div>
            <div className="sky-lock-sub">The Sky Fortress Lock surges — you are struck down</div>
            <div className="sky-lock-divider" />
            <div className="sky-lock-rise">✦ You rise in the Dark Woods ✦</div>
          </div>
        </div>
      )}

      {/* Level-up banner */}
      {state.justLeveledUp && (
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-6 py-2 bg-yellow-400/20 border border-yellow-400/50 rounded-full level-up-glow pointer-events-none">
          <span className="text-yellow-300 font-bold text-sm tracking-wide">⬆ Level {state.newLevel}! ⬆</span>
        </div>
      )}

      {/* ── Zone header ── */}
      <div
        className="flex-shrink-0 px-4 py-2 flex items-center justify-between border-b"
        style={{ background: 'rgba(0,0,0,0.45)', borderColor: 'rgba(255,255,255,0.08)' }}
      >
        <div className="flex flex-col">
          <span className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400">
            {pitMode ? '⚔ THE PIT' : zone.zoneId === BEYOND_ARENA_ID ? '🌟 THE BEYOND' : zone.zoneId === VOID_ZONE_ID ? '🌟 THE BEYOND' : `Zone ${zone.zoneId + 1}`}
          </span>
          <span className="text-lg font-black text-white leading-tight" style={{ textShadow: '0 0 12px rgba(255,255,255,0.3)' }}>
            {pitMode ? `WAVE ${state.pitWave}` : zone.zoneId === BEYOND_ARENA_ID ? 'Combat Arena' : zone.zoneId === VOID_ZONE_ID ? 'The Void' : zoneData.name}
          </span>
        </div>
        {!pitMode && killsToAdvance < Infinity && (
          <div className="flex flex-col items-end gap-1">
            <span className="text-xs font-mono tabular-nums text-slate-300">
              <span className="text-amber-300 font-bold">{fmtN(zone.killsInZone)}</span>
              <span className="text-slate-500 mx-0.5">/</span>
              {fmtN(killsToAdvance)}
            </span>
            <div className="w-24 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(4,8,20,0.95)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(100, (zone.killsInZone / killsToAdvance) * 100)}%`,
                  background: 'linear-gradient(90deg, #0e7490, #06b6d4, #38bdf8)',
                  boxShadow: '0 0 8px rgba(6,182,212,0.8)',
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* ── Enemy name + badges ── */}
      <div className="flex-shrink-0 px-4 py-2 flex items-center gap-2 flex-wrap" style={{ background: 'rgba(0,0,0,0.3)' }}>
        <span className={`font-black text-base ${rarity ? rarity.textColor : 'text-white'}`}
          style={rarity ? { textShadow: `0 0 10px ${rarity.glowColor}` } : { textShadow: '0 0 8px rgba(255,255,255,0.3)' }}>
          {enemy.name}
        </span>
        <span className="text-xs px-2 py-0.5 bg-red-900/50 text-red-300 rounded border border-red-700/40 font-bold">
          Lv. {enemy.level}
        </span>
        <span className="text-xs px-2 py-0.5 bg-slate-800/60 text-slate-300 rounded border border-slate-600/40 capitalize">
          {enemy.category}
        </span>
        {killBonus > 0 && (
          <span className="text-xs px-1.5 py-0.5 bg-green-900/50 text-green-300 rounded border border-green-600/60 font-bold">
            +{killBonus} lvl
          </span>
        )}
        {kills > 0 && killBonus === 0 && (
          <span className="text-xs px-1.5 py-0.5 bg-slate-800/50 text-slate-300 rounded border border-slate-600/40 tabular-nums">
            💀 ×{fmtN(kills)}
          </span>
        )}
        {kills > 0 && killBonus > 0 && (
          <span className="text-xs px-1.5 py-0.5 bg-slate-800/50 text-slate-300 rounded border border-slate-600/40 tabular-nums">
            💀 ×{fmtN(kills)}
          </span>
        )}
        {rarity && (
          <div className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-extrabold uppercase tracking-wide border ${rarity.bgColor} ${rarity.textColor} ${rarity.borderColor} animate-pulse`}
            style={{ textShadow: `0 0 8px ${rarity.glowColor}` }}>
            {rarity.emoji} {rarity.name}
          </div>
        )}
        {enemy.isBoss && (
          <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-extrabold uppercase tracking-wide border bg-red-950/90 text-red-200 border-red-500 animate-pulse">
            {enemy.bossLabel}
          </div>
        )}
      </div>

      {/* ── Enemy HP bar ── */}
      <div className="flex-shrink-0 px-4 py-1" style={{ background: 'rgba(0,0,0,0.3)' }}>
        {bonus && bonus.mult > 1 && (
          <div className={`text-[10px] font-bold px-2 py-0.5 mb-1 rounded border border-amber-600/50 bg-amber-900/30 inline-block ${bonus.color}`}>
            💰 {bonus.label} Gold &amp; XP
          </div>
        )}
        <div className="flex justify-between text-xs text-white mb-1">
          <span>❤️ HP</span>
          <span className="font-mono tabular-nums">{fmtN(enemy.hp)} / {fmtN(enemy.maxHp)}</span>
        </div>
        <HpBar current={enemy.hp} max={enemy.maxHp} color="red" size="sm" showText={false} />
        {/* Enemy stat row */}
        <div className="flex gap-2 mt-1.5">
          {[
            { label: 'ATK',   value: enemy.attack },
            { label: 'DEF',   value: enemy.defense },
            { label: '~Gold', value: approxGold },
            { label: '~XP',   value: approxXp },
          ].map(s => (
            <div key={s.label} className="flex-1 flex flex-col items-center py-1 rounded border border-green-700/30 bg-green-900/15">
              <span className="text-[9px] text-green-400/60 uppercase font-semibold">{s.label}</span>
              <span className="text-xs font-black text-green-300 tabular-nums">{fmtN(s.value)}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Enemy image ── */}
      <div className="relative flex-1 flex items-center justify-center overflow-hidden min-h-[160px]">
        {ENEMY_IMAGES[enemy.name] ? (
          <img
            src={ENEMY_IMAGES[enemy.name]}
            alt={enemy.name}
            className="absolute inset-0 w-full h-full object-contain select-none"
          />
        ) : (
          <EnemySprite emoji={enemy.emoji} category={enemy.category} phase={phase} isDead={enemyDead} />
        )}
        <FloatingNumbers isPlayer={false} />
      </div>

      {/* ── Action buttons ── */}
      {!playerDead && (
        <div className="flex-shrink-0 px-3 py-2 flex gap-2" style={{ background: 'rgba(0,0,0,0.5)', borderTop: '1px solid rgba(255,255,255,0.08)' }}>
          <button
            onClick={handleAttack}
            disabled={locked || autoAttack}
            className="flex-1 py-2 rounded-lg font-black text-sm uppercase tracking-wide
              bg-primary text-primary-foreground border border-primary/50
              hover:brightness-110 active:scale-95
              disabled:opacity-40 disabled:cursor-not-allowed
              transition-all duration-150 shadow-md shadow-primary/20"
          >
            {locked ? '⚡ …' : '⚔ Attack'}
          </button>
          <button
            onPointerDown={player.potions > 0 && player.hp < player.maxHp ? startPotionHold : undefined}
            onPointerUp={stopPotionHold}
            onPointerLeave={stopPotionHold}
            disabled={player.potions <= 0 || player.hp >= player.maxHp}
            className="flex-1 py-2 rounded-lg font-black text-sm uppercase tracking-wide
              bg-emerald-800/60 text-emerald-300 border border-emerald-700/50
              hover:brightness-110 active:scale-95
              disabled:opacity-30 disabled:cursor-not-allowed transition-all duration-150"
          >
            🧪 {player.potions}
          </button>
          <button
            onClick={() => setAutoAttack(a => !a)}
            className={`flex-1 py-2 rounded-lg font-black text-sm uppercase tracking-wide border transition-all duration-150 active:scale-95
              ${autoAttack
                ? 'bg-amber-600/80 text-amber-100 border-amber-500/70 shadow-md shadow-amber-500/20'
                : 'bg-slate-700/60 text-white border-slate-600/50 hover:brightness-110'}`}
          >
            {autoAttack ? '⚡ ON' : '💤 Auto'}
          </button>
        </div>
      )}

      {/* ── Charge bar ── */}
      <div
        className={`flex-shrink-0 px-3 py-2 ${playerDead ? 'invisible' : ''}`}
        style={{ background: 'rgba(0,0,0,0.4)', borderTop: '1px solid rgba(255,255,255,0.06)' }}
      >
        <div className="flex justify-between text-xs text-white mb-1">
          <span className="flex items-center gap-1.5">
            <span>{weapon.emoji}</span>
            <span className="text-amber-200 text-[11px]">{weapon.name}</span>
          </span>
          <span className={locked ? 'text-amber-400 font-bold' : 'text-emerald-400 font-bold'}>
            {locked ? 'charging…' : 'READY'}
          </span>
        </div>
        <div className="w-full h-2 rounded-full overflow-hidden" style={{ background: 'rgba(15,23,42,0.85)', boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.6)' }}>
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

      <FloatingNumbers isPlayer={true} />
    </div>
  );
}
