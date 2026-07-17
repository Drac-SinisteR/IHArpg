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
    if (potionHoldRef.current !== null) { wClearTimer(potionHoldRef.current); potionHoldRef.current = null; }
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

  const zoneData        = ZONES[zone.zoneId] ?? ZONES[0];
  const zoneBg          = ZONE_BG_CLASSES[zone.zoneId] ?? 'zone-forest';
  const pitMode         = state.pitMode;
  const rarity          = enemy.rarityTier !== undefined ? RARITY_TIERS[enemy.rarityTier] : null;
  const weapon          = WEAPONS[player.equipment.weaponTier];
  const killsToAdvance  = pitMode ? Infinity : (zoneData.killsToAdvance ?? Infinity);
  const kills           = state.enemyKillCounts?.[enemy.name] ?? 0;
  const killBonus       = Math.floor(kills / 500);
  const rewardMult      = enemy.rewardMult ?? 1;
  const bonus           = ENEMY_REWARD_BONUS[enemy.name];
  const bonusMult       = bonus?.mult ?? 1;
  const approxGold      = Math.round((5 + enemy.level * 3) * 0.5 * rewardMult * bonusMult);
  const approxXp        = Math.round((10 + enemy.level * 5) * 0.5 * rewardMult * bonusMult);

  const zoneName = pitMode ? `WAVE ${state.pitWave}` :
    zone.zoneId === BEYOND_ARENA_ID ? 'Combat Arena' :
    zone.zoneId === VOID_ZONE_ID ? 'The Void' :
    zoneData.name;
  const zoneLabel = pitMode ? '⚔ THE PIT' :
    zone.zoneId === BEYOND_ARENA_ID || zone.zoneId === VOID_ZONE_ID ? '🌟 THE BEYOND' :
    `ZONE ${zone.zoneId + 1}`;

  return (
    <div className={`flex flex-col h-full relative overflow-hidden ${zoneBg}`}>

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
        <div className="absolute top-3 left-1/2 -translate-x-1/2 z-20 px-6 py-2 rounded-full level-up-glow pointer-events-none"
          style={{ background: 'rgba(234,179,8,0.15)', border: '1px solid rgba(234,179,8,0.4)' }}>
          <span className="text-sm font-bold" style={{ color: '#fde047' }}>⬆ Level {state.newLevel}!</span>
        </div>
      )}

      {/* ── Zone header ── */}
      <div
        className="flex-shrink-0 flex items-center justify-between px-4 py-2 border-b"
        style={{ background: 'rgba(13,17,23,0.85)', borderColor: 'rgba(255,255,255,0.08)' }}
      >
        <div className="flex flex-col min-w-0">
          <span className="text-[10px] font-semibold uppercase tracking-widest" style={{ color: '#475569' }}>
            {zoneLabel}
          </span>
          <span className="text-[17px] font-bold leading-tight truncate" style={{ color: '#e2e8f0' }}>
            {zoneName}
          </span>
          {!pitMode && zoneData.difficulty && (
            <span className="text-[11px]" style={{ color: '#64748b' }}>{zoneData.difficulty}</span>
          )}
        </div>
        {!pitMode && killsToAdvance < Infinity && (
          <div className="flex flex-col items-end gap-1 flex-shrink-0">
            <span className="text-[11px] font-medium tabular-nums" style={{ color: '#94a3b8' }}>
              <span style={{ color: '#e2e8f0', fontWeight: 700 }}>{fmtN(zone.killsInZone)}</span>
              <span style={{ color: '#334155' }}> / </span>
              {fmtN(killsToAdvance)}
            </span>
            <div className="w-28 h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
              <div
                className="h-full rounded-full transition-all duration-700"
                style={{
                  width: `${Math.min(100, (zone.killsInZone / killsToAdvance) * 100)}%`,
                  background: '#6366f1',
                }}
              />
            </div>
          </div>
        )}
      </div>

      {/* ── Enemy header ── */}
      <div
        className="flex-shrink-0 px-4 py-2 border-b"
        style={{ background: 'rgba(13,17,23,0.75)', borderColor: 'rgba(255,255,255,0.06)' }}
      >
        {/* Name row */}
        <div className="flex items-center gap-2 flex-wrap mb-1.5">
          <span
            className="text-[17px] font-bold"
            style={{ color: rarity ? rarity.glowColor : '#e2e8f0' }}
          >
            {enemy.name}
          </span>
          <span
            className="text-[11px] font-semibold px-2 py-0.5 rounded"
            style={{ background: 'rgba(239,68,68,0.12)', color: '#f87171', border: '1px solid rgba(239,68,68,0.2)' }}
          >
            Lv. {enemy.level}
          </span>
          <span
            className="text-[11px] capitalize px-2 py-0.5 rounded"
            style={{ background: 'rgba(255,255,255,0.05)', color: '#94a3b8', border: '1px solid rgba(255,255,255,0.08)' }}
          >
            {enemy.category}
          </span>
          {killBonus > 0 && (
            <span className="text-[11px] font-semibold px-1.5 py-0.5 rounded"
              style={{ background: 'rgba(52,211,153,0.1)', color: '#34d399', border: '1px solid rgba(52,211,153,0.2)' }}>
              +{killBonus} lvl
            </span>
          )}
          {kills > 0 && (
            <span className="text-[10px] tabular-nums" style={{ color: '#334155' }}>💀 ×{fmtN(kills)}</span>
          )}
          {rarity && (
            <span
              className={`text-[10px] font-bold uppercase px-2 py-0.5 rounded border animate-pulse ${rarity.bgColor} ${rarity.textColor} ${rarity.borderColor}`}
            >
              {rarity.emoji} {rarity.name}
            </span>
          )}
          {enemy.isBoss && (
            <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded border animate-pulse"
              style={{ background: 'rgba(127,29,29,0.6)', color: '#fca5a5', borderColor: 'rgba(239,68,68,0.5)' }}>
              {enemy.bossLabel}
            </span>
          )}
        </div>

        {/* Bonus badge */}
        {bonus && bonus.mult > 1 && (
          <div className={`text-[11px] font-bold px-2 py-0.5 mb-1.5 rounded inline-block ${bonus.color}`}
            style={{ background: 'rgba(245,158,11,0.1)', border: '1px solid rgba(245,158,11,0.2)' }}>
            +{bonus.label} Gold &amp; XP
          </div>
        )}

        {/* HP bar */}
        <div className="flex justify-between text-[11px] mb-1" style={{ color: '#64748b' }}>
          <span>HP</span>
          <span className="tabular-nums font-medium" style={{ color: '#94a3b8' }}>
            {fmtN(enemy.hp)} / {fmtN(enemy.maxHp)}
          </span>
        </div>
        <HpBar current={enemy.hp} max={enemy.maxHp} color="red" size="sm" showText={false} />

        {/* Stat table */}
        <div className="flex gap-1 mt-2">
          {[
            { label: 'HP',     value: fmtN(enemy.maxHp),    color: '#86efac' },
            { label: 'ATK',    value: fmtN(enemy.attack),   color: '#fca5a5' },
            { label: 'DEF',    value: fmtN(enemy.defense),  color: '#93c5fd' },
            { label: '~Gold',  value: fmtN(approxGold),     color: '#fcd34d' },
            { label: '~XP',    value: fmtN(approxXp),       color: '#a5b4fc' },
          ].map(s => (
            <div
              key={s.label}
              className="flex-1 flex flex-col items-center py-1.5 rounded"
              style={{ background: 'rgba(255,255,255,0.03)', border: '1px solid rgba(255,255,255,0.06)' }}
            >
              <span className="text-[9px] font-semibold uppercase tracking-wide" style={{ color: '#475569' }}>{s.label}</span>
              <span className="text-[12px] font-bold tabular-nums mt-0.5" style={{ color: s.color }}>{s.value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── Enemy image ── */}
      <div className="relative flex-1 min-h-0 flex items-center justify-center overflow-hidden">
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
        <div
          className="flex-shrink-0 px-3 py-2 flex gap-2 border-t"
          style={{ background: 'rgba(13,17,23,0.9)', borderColor: 'rgba(255,255,255,0.06)' }}
        >
          {/* Attack */}
          <button
            onClick={handleAttack}
            disabled={locked || autoAttack}
            className="flex-1 py-2 rounded text-[13px] font-bold transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background: locked || autoAttack ? 'rgba(99,102,241,0.12)' : 'rgba(99,102,241,0.25)',
              color: '#a5b4fc',
              border: '1px solid rgba(99,102,241,0.35)',
            }}
          >
            {locked ? '…' : '⚔ Attack'}
          </button>

          {/* Potion */}
          <button
            onPointerDown={player.potions > 0 && player.hp < player.maxHp ? startPotionHold : undefined}
            onPointerUp={stopPotionHold}
            onPointerLeave={stopPotionHold}
            disabled={player.potions <= 0 || player.hp >= player.maxHp}
            className="flex-1 py-2 rounded text-[13px] font-bold transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
            style={{
              background: 'rgba(16,185,129,0.1)',
              color: '#34d399',
              border: '1px solid rgba(16,185,129,0.2)',
            }}
          >
            🧪 {fmtN(player.potions)}
          </button>

          {/* Auto Attack */}
          <button
            onClick={() => setAutoAttack(a => !a)}
            className="flex-1 py-2 rounded text-[13px] font-bold transition-all active:scale-95"
            style={{
              background: autoAttack ? 'rgba(245,158,11,0.2)' : 'rgba(255,255,255,0.04)',
              color: autoAttack ? '#f59e0b' : '#64748b',
              border: autoAttack ? '1px solid rgba(245,158,11,0.35)' : '1px solid rgba(255,255,255,0.08)',
            }}
          >
            {autoAttack ? '⚡ Auto ON' : 'Auto Off'}
          </button>
        </div>
      )}

      {/* ── Weapon / Charge bar ── */}
      <div
        className={`flex-shrink-0 px-3 py-2 border-t ${playerDead ? 'invisible' : ''}`}
        style={{ background: 'rgba(13,17,23,0.9)', borderColor: 'rgba(255,255,255,0.05)' }}
      >
        <div className="flex justify-between text-[11px] mb-1">
          <span style={{ color: '#64748b' }}>
            {weapon.emoji} {weapon.name}
          </span>
          <span style={{ color: locked ? '#f59e0b' : '#34d399', fontWeight: 600 }}>
            {locked ? 'charging…' : 'READY'}
          </span>
        </div>
        <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.05)' }}>
          <div
            key={chargeKey}
            className={locked ? 'attack-charge-bar' : 'bar-shimmer'}
            style={{
              height: '100%',
              borderRadius: '9999px',
              width: locked ? undefined : '100%',
              background: locked
                ? 'linear-gradient(90deg, #92400e, #f59e0b, #fbbf24)'
                : 'linear-gradient(90deg, #065f46, #10b981, #34d399)',
            }}
          />
        </div>
      </div>

      <FloatingNumbers isPlayer={true} />
    </div>
  );
}
