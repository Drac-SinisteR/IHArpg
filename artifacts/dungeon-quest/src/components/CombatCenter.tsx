import { useState, useEffect, useRef, useCallback } from 'react';
import { wSetTimeout, wClearTimer, wSetInterval } from '@/lib/workerTimer';
import { useGame } from '@/game/useGame';
import { ZONES, WEAPONS, ENEMY_IMAGES, RARITY_TIERS, ENEMY_REWARD_BONUS, VOID_ZONE_ID, BEYOND_ARENA_ID, getPotionCount, GATHER_NODE_INFO, FIELD_NODE_TIERS, FIELD_NODE_DROPS, FIELD_DROP_RATES, rollFieldDrop } from '@/game/data';
import { HpBar } from './HpBar';
import { FloatingNumbers } from './FloatingNumbers';
import { EnemySprite } from './CharacterSprite';
import { fmtN } from '@/lib/utils';

function fmtC(n: number): string {
  if (n >= 1_000_000_000_000) return (n / 1_000_000_000_000).toFixed(1).replace(/\.0$/, '') + 'T';
  if (n >= 1_000_000_000)     return (n / 1_000_000_000).toFixed(1).replace(/\.0$/, '') + 'B';
  if (n >= 1_000_000)         return (n / 1_000_000).toFixed(1).replace(/\.0$/, '') + 'M';
  if (n >= 10_000)            return (n / 1_000).toFixed(1).replace(/\.0$/, '') + 'K';
  return n.toLocaleString();
}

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

interface FieldPopup { id: number; amount: number; outcome: 'normal' | 'crit' | 'omega' | 'fail'; materialEmoji: string; materialLabel: string; materialColor: string }
interface SessionDrop { emoji: string; label: string; rarity: string; color: string; qty: number }
interface GatherSession { type: string; tier: number; startedAt: number; omegas: number; crits: number; fails: number; drops: Record<string, SessionDrop>; totalGathered: number }
type GatherSummary = GatherSession & { gathered: number; endedAt: number }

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

  const [_nodeTick, setNodeTick] = useState(0);
  const [fieldAutoGather, setFieldAutoGather] = useState(false);
  const [fieldPopups, setFieldPopups] = useState<FieldPopup[]>([]);
  const fieldPopupCounter = useRef(0);
  const activeNode = (state.fieldNodes ?? []).find(n => n.active) ?? null;
  const fieldNodeRef = useRef(activeNode);
  fieldNodeRef.current = activeNode;
  const fieldNodesRef = useRef(state.fieldNodes ?? []);
  fieldNodesRef.current = state.fieldNodes ?? [];
  const meadowNodeLevelRef = useRef(state.meadowNodeLevel);
  meadowNodeLevelRef.current = state.meadowNodeLevel;
  const prevActiveRef = useRef<typeof activeNode>(null);
  const gatherSessionRef = useRef<GatherSession | null>(null);
  const [gatherSummary, setGatherSummary] = useState<GatherSummary | null>(null);

  useEffect(() => {
    const id = setInterval(() => {
      setNodeTick(t => t + 1);
      const now = Date.now();
      fieldNodesRef.current.filter(n => !n.active && now > n.expiresAt).forEach(n => {
        dispatch({ type: 'FIELD_NODE_EXPIRE', payload: { id: n.id } });
      });
    }, 1000);
    return () => clearInterval(id);
  }, [dispatch]);

  useEffect(() => {
    const prev = prevActiveRef.current;
    prevActiveRef.current = activeNode;
    if (!prev?.active && activeNode?.active) {
      gatherSessionRef.current = {
        type: activeNode.type, tier: activeNode.tier,
        startedAt: Date.now(), omegas: 0, crits: 0, fails: 0, drops: {}, totalGathered: 0,
      };
    } else if (prev?.active && !activeNode?.active) {
      if (gatherSessionRef.current) {
        setGatherSummary({ ...gatherSessionRef.current, gathered: gatherSessionRef.current.totalGathered, endedAt: Date.now() });
        gatherSessionRef.current = null;
      }
      setFieldAutoGather(false);
      setFieldPopups([]);
    }
  }, [activeNode?.active, activeNode?.id]);

  useEffect(() => {
    if (!gatherSummary) return;
    const id = wSetTimeout(() => setGatherSummary(null), 20000);
    return () => wClearTimer(id);
  }, [gatherSummary]);

  const handleGather = useCallback(() => {
    const fn = fieldNodeRef.current;
    if (!fn?.active) return;
    const material = rollFieldDrop(fn.type as 'forest' | 'mountain' | 'quarry' | 'fishing');
    const r = Math.random();
    let outcome: FieldPopup['outcome'];
    if (r < 0.001) outcome = 'omega';
    else if (r < 0.051) outcome = 'crit';
    else if (r < 0.061) outcome = 'fail';
    else outcome = 'normal';
    const base = material.minQty + Math.floor(Math.random() * (material.maxQty - material.minQty + 1));
    const amount = outcome === 'omega' ? base * 15 : outcome === 'crit' ? base * 2 : outcome === 'fail' ? 0 : base;
    dispatch({ type: 'FIELD_NODE_GATHER', payload: { amount, materialKey: material.key } });
    if (gatherSessionRef.current) {
      if (outcome === 'omega') gatherSessionRef.current.omegas++;
      else if (outcome === 'crit') gatherSessionRef.current.crits++;
      else if (outcome === 'fail') gatherSessionRef.current.fails++;
      if (amount > 0) {
        gatherSessionRef.current.totalGathered += amount;
        const d = gatherSessionRef.current.drops;
        if (d[material.key]) d[material.key] = { ...d[material.key], qty: d[material.key].qty + amount };
        else d[material.key] = { emoji: material.emoji, label: material.label, rarity: material.rarity, color: material.color, qty: amount };
      }
    }
    const popId = ++fieldPopupCounter.current;
    setFieldPopups(prev => [...prev, { id: popId, amount, outcome, materialEmoji: material.emoji, materialLabel: material.label, materialColor: material.color }]);
    const dur = outcome === 'omega' ? 2500 : outcome === 'crit' ? 2000 : 1200;
    setTimeout(() => setFieldPopups(prev => prev.filter(p => p.id !== popId)), dur);
  }, [dispatch]);

  useEffect(() => {
    if (!fieldAutoGather || !activeNode) return;
    const id = wSetInterval(handleGather, 1500);
    return () => wClearTimer(id);
  }, [fieldAutoGather, !!activeNode, handleGather]);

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

  const gatheringActive = !!activeNode || !!gatherSummary;

  useEffect(() => {
    if (!autoAttack || locked || playerDead || gatheringActive) return;
    const delay = Math.max(50, Math.round((zerkActive ? 125 : 500) / speedMultiplier));
    const id = wSetTimeout(() => { if (autoRef.current) handleAttack(); }, delay);
    return () => wClearTimer(id);
  }, [autoAttack, locked, playerDead, gatheringActive, handleAttack, zerkActive, speedMultiplier]);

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

      {/* ── Field node full-screen gathering overlay ── */}
      {activeNode && (() => {
        const fn = activeNode;
        const nInfo = GATHER_NODE_INFO[fn.type];
        const tierDef = FIELD_NODE_TIERS[fn.tier - 1];
        const gatherLevel = Math.max(1, (state.meadowNodeLevel ?? {})[fn.type] ?? 1);
        const gatherXp    = (state.meadowNodeXp ?? {})[fn.type] ?? 0;
        const xpRequired  = Math.floor(41 * Math.pow(2, gatherLevel - 1));
        const xpPct       = Math.min(100, (gatherXp / xpRequired) * 100);
        const minYield    = gatherLevel;
        const maxYield    = gatherLevel % 2 === 0 ? Math.floor(gatherLevel * 2.5) : gatherLevel * 2 + 1;
        const border      = `${nInfo.color}88`;
        return (
          <div
            className="absolute inset-0 z-30 flex flex-col items-center justify-center p-4"
            style={{ background: 'rgba(0,10,5,0.93)', backdropFilter: 'blur(3px)' }}
          >
            {/* Floating number popups */}
            <div className="absolute inset-0 pointer-events-none overflow-hidden flex items-center justify-center">
              {fieldPopups.map(p => {
                const isFail  = p.outcome === 'fail';
                const isOmega = p.outcome === 'omega';
                const isCrit  = p.outcome === 'crit';
                const popColor = isFail ? '#fca5a5' : isOmega ? '#fde047' : isCrit ? '#86efac' : p.materialColor;
                const popSize  = isOmega ? 20 : isCrit ? 17 : isFail ? 13 : 14;
                const popLabel = isFail ? '✕ Miss!' : `+${p.amount} ${p.materialEmoji}${isOmega ? ' ⚡' : isCrit ? ' ✦' : ''}`;
                return (
                  <div key={p.id} className="field-node-popup absolute"
                    style={{ color: popColor, fontSize: `${popSize}px`, fontWeight: 900, textShadow: `0 0 12px ${popColor}`, whiteSpace: 'nowrap' }}>
                    {popLabel}
                  </div>
                );
              })}
            </div>

            {/* ── Meadow-style node card ── */}
            <div
              className="relative rounded-2xl flex flex-col gap-2.5 p-4 w-full max-w-[300px]"
              style={{
                background: 'rgba(0,18,8,0.90)',
                border: `1px solid ${border}`,
                boxShadow: `0 0 36px ${nInfo.glow}, inset 0 0 24px rgba(0,0,0,0.6)`,
                zIndex: 2,
              }}
            >
              {/* Header row — emoji + name + badges */}
              <div className="flex items-center gap-2">
                <span className="text-[28px] leading-none select-none flex-shrink-0"
                  style={{ filter: `drop-shadow(0 0 10px ${nInfo.color})` }}>
                  {nInfo.emoji}
                </span>
                <div className="flex-1 min-w-0">
                  <div className="font-black text-sm leading-tight uppercase tracking-wide truncate" style={{ color: nInfo.color }}>
                    {nInfo.label} Node
                  </div>
                  <div className="text-xs font-medium" style={{ color: 'rgba(203,213,225,0.7)' }}>
                    +{nInfo.resource} · {minYield}–{maxYield}/gather
                  </div>
                </div>
                {fieldAutoGather && (
                  <span className="flex-shrink-0 text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full"
                    style={{ background: 'rgba(74,222,128,0.18)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.45)' }}>
                    AUTO
                  </span>
                )}
                <div className="text-xs font-black px-2 py-0.5 rounded-full border flex-shrink-0"
                  style={{ borderColor: border, color: nInfo.color, background: 'rgba(0,0,0,0.55)' }}>
                  Lv {gatherLevel}
                </div>
              </div>

              {/* Tier + player level sub-row */}
              <div className="flex items-center gap-2 -mt-1">
                <span className="text-[10px] font-black uppercase tracking-widest px-2 py-0.5 rounded-md"
                  style={{ background: `${tierDef.color}22`, color: tierDef.color, border: `1px solid ${tierDef.color}44` }}>
                  {tierDef.label} · T{fn.tier}
                </span>
                <span className="text-[10px] font-medium" style={{ color: '#475569' }}>
                  Player Lv.{player.level}
                </span>
              </div>

              <div className="h-px w-full" style={{ background: `${nInfo.color}22` }} />

              {/* Gathered this session */}
              <div className="text-[22px] font-black leading-none tabular-nums" style={{ color: nInfo.color }}>
                +{fn.gathered} <span className="text-sm font-semibold opacity-70">{nInfo.resource}</span>
              </div>

              {/* XP bar — identical to Meadow */}
              <div>
                <div className="flex justify-between text-xs mb-1 font-medium" style={{ color: 'rgba(203,213,225,0.75)' }}>
                  <span>Gather XP</span>
                  <span className="tabular-nums">{gatherXp} / {xpRequired}</span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.5)' }}>
                  <div className="h-full rounded-full"
                    style={{ width: `${xpPct}%`, background: `linear-gradient(90deg, ${nInfo.color}66, ${nInfo.color})`, transition: 'width 0.3s ease' }} />
                </div>
              </div>

              {/* Possible drops — discovery system: ❓ until first found */}
              <div>
                <div className="text-[10px] font-bold uppercase tracking-widest mb-1.5" style={{ color: '#475569' }}>What you can find</div>
                <div className="flex flex-wrap gap-1.5">
                  {FIELD_NODE_DROPS[fn.type as 'forest'|'mountain'|'quarry'|'fishing'].map((d, i) => {
                    const found = (state.discoveredMaterials ?? []).includes(d.key);
                    return found ? (
                      <span key={d.key}
                        title={`${d.label} · ${d.rarity.replace(/_/g, ' ')} · ${FIELD_DROP_RATES[d.rarity]} drop rate`}
                        style={{ fontSize: '15px', filter: `drop-shadow(0 0 4px ${d.color})` }}>
                        {d.emoji}
                      </span>
                    ) : (
                      <span key={d.key}
                        title={`Item ${i + 1} of 10 — not yet discovered`}
                        style={{ fontSize: '15px', filter: 'grayscale(1)', opacity: 0.3 }}>
                        ❓
                      </span>
                    );
                  })}
                </div>
              </div>

              <div className="h-px w-full" style={{ background: `${nInfo.color}22` }} />

              {/* Gather button — matching Meadow's Auto Gather style */}
              <button
                onClick={handleGather}
                disabled={fieldAutoGather}
                className="py-2.5 rounded-xl text-sm font-black uppercase tracking-widest transition-all duration-200 active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                style={{
                  background: fieldAutoGather ? 'rgba(0,0,0,0.25)' : 'rgba(0,20,8,0.65)',
                  border: `1px solid ${fieldAutoGather ? 'rgba(71,85,105,0.2)' : border}`,
                  color: fieldAutoGather ? '#64748b' : nInfo.color,
                  boxShadow: fieldAutoGather ? 'none' : `0 0 14px ${nInfo.glow}`,
                }}
              >
                ⛏ Gather
              </button>

              {/* AUTO + Leave row */}
              <div className="flex gap-2">
                <button
                  onClick={() => setFieldAutoGather(a => !a)}
                  className="flex-1 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all active:scale-95"
                  style={{
                    background: fieldAutoGather ? 'rgba(74,222,128,0.15)' : 'rgba(0,20,8,0.5)',
                    border: `1px solid ${fieldAutoGather ? 'rgba(74,222,128,0.45)' : border}`,
                    color: fieldAutoGather ? '#4ade80' : nInfo.color,
                    boxShadow: fieldAutoGather ? '0 0 14px rgba(74,222,128,0.3)' : 'none',
                  }}
                >
                  ⚡ Auto {fieldAutoGather ? 'On' : 'Off'}
                </button>
                <button
                  onClick={() => { setFieldAutoGather(false); dispatch({ type: 'FIELD_NODE_LEAVE' }); }}
                  className="flex-1 py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all active:scale-95"
                  style={{ background: 'rgba(100,0,0,0.35)', border: '1px solid rgba(239,68,68,0.35)', color: '#fca5a5' }}
                >
                  ◼ Leave
                </button>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ── Node session summary overlay ── */}
      {gatherSummary && (() => {
        const nInfo = GATHER_NODE_INFO[gatherSummary.type as 'forest'|'mountain'|'quarry'|'fishing'];
        const tierDef = FIELD_NODE_TIERS[gatherSummary.tier - 1];
        const elapsed = gatherSummary.endedAt - gatherSummary.startedAt;
        const mins = Math.floor(elapsed / 60000);
        const secs = Math.floor((elapsed % 60000) / 1000);
        const timeStr = mins > 0 ? `${mins}m ${secs}s` : `${secs}s`;
        return (
          <div
            className="absolute inset-0 z-[35] flex flex-col items-center justify-center"
            style={{ background: 'rgba(13,17,23,0.93)', backdropFilter: 'blur(4px)' }}
          >
            <div
              className="flex flex-col items-center gap-3 px-6 py-5 rounded-2xl w-full max-w-[290px]"
              style={{ background: 'rgba(8,10,15,0.9)', border: `2px solid ${nInfo.color}44`, boxShadow: `0 0 50px ${nInfo.glow}55` }}
            >
              {/* Node identity */}
              <div className="flex items-center gap-3 w-full">
                <span style={{ fontSize: '34px', lineHeight: 1, filter: `drop-shadow(0 0 12px ${nInfo.color})` }}>{nInfo.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-black uppercase tracking-wider leading-tight" style={{ color: tierDef.color }}>{tierDef.label}</div>
                  <div className="text-xs font-bold" style={{ color: nInfo.color }}>{nInfo.label} Node · Tier {gatherSummary.tier}</div>
                </div>
                <span className="text-[10px] font-black uppercase tracking-widest px-2 py-1 rounded-lg flex-shrink-0"
                  style={{ background: 'rgba(74,222,128,0.12)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.28)' }}>
                  DONE
                </span>
              </div>

              <div className="h-px w-full" style={{ background: 'rgba(255,255,255,0.07)' }} />

              {/* Main stats */}
              <div className="w-full flex justify-around items-center">
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-3xl font-black tabular-nums" style={{ color: nInfo.color, textShadow: `0 0 14px ${nInfo.glow}` }}>+{gatherSummary.gathered}</span>
                  <span className="text-[10px] uppercase tracking-widest font-bold" style={{ color: '#64748b' }}>{nInfo.resource}</span>
                </div>
                <div className="w-px self-stretch" style={{ background: 'rgba(255,255,255,0.07)' }} />
                <div className="flex flex-col items-center gap-0.5">
                  <span className="text-xl font-black" style={{ color: '#e2e8f0' }}>⏱ {timeStr}</span>
                  <span className="text-[10px] uppercase tracking-widest font-bold" style={{ color: '#64748b' }}>time spent</span>
                </div>
              </div>

              {/* Special outcomes */}
              {(gatherSummary.omegas > 0 || gatherSummary.crits > 0 || gatherSummary.fails > 0) && (
                <>
                  <div className="h-px w-full" style={{ background: 'rgba(255,255,255,0.07)' }} />
                  <div className="w-full flex flex-col gap-1.5">
                    {gatherSummary.omegas > 0 && (
                      <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg"
                        style={{ background: 'rgba(251,191,36,0.1)', border: '1px solid rgba(251,191,36,0.28)' }}>
                        <span style={{ fontSize: '20px' }}>⚡</span>
                        <div>
                          <div className="text-[11px] font-black uppercase tracking-wider" style={{ color: '#fde047' }}>Omega Load{gatherSummary.omegas > 1 ? 's' : ''}!</div>
                          <div className="text-[10px] font-bold" style={{ color: '#fbbf24' }}>{gatherSummary.omegas}× triggered · ×15 bonus each</div>
                        </div>
                      </div>
                    )}
                    {gatherSummary.crits > 0 && (
                      <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-lg"
                        style={{ background: 'rgba(134,239,172,0.1)', border: '1px solid rgba(134,239,172,0.28)' }}>
                        <span style={{ fontSize: '18px' }}>✦</span>
                        <div>
                          <div className="text-[11px] font-black uppercase tracking-wider" style={{ color: '#86efac' }}>Critical Gathers</div>
                          <div className="text-[10px] font-bold" style={{ color: '#4ade80' }}>{gatherSummary.crits}× triggered · ×2 bonus each</div>
                        </div>
                      </div>
                    )}
                    {gatherSummary.fails > 0 && (
                      <div className="flex items-center gap-2 px-3 py-1 rounded-lg"
                        style={{ background: 'rgba(239,68,68,0.07)', border: '1px solid rgba(239,68,68,0.18)' }}>
                        <span style={{ fontSize: '14px', color: '#f87171' }}>✕</span>
                        <div className="text-[10px] font-medium" style={{ color: '#94a3b8' }}>
                          {gatherSummary.fails} attempt{gatherSummary.fails > 1 ? 's' : ''} missed
                        </div>
                      </div>
                    )}
                  </div>
                </>
              )}

              {/* Materials obtained this session */}
              {Object.keys(gatherSummary.drops).length > 0 && (() => {
                const rarityOrder = ['legendary','ultra_rare','very_rare','rare','uncommon','common'];
                const sorted = Object.entries(gatherSummary.drops).sort((a, b) => rarityOrder.indexOf(a[1].rarity) - rarityOrder.indexOf(b[1].rarity));
                return (
                  <>
                    <div className="h-px w-full" style={{ background: 'rgba(255,255,255,0.07)' }} />
                    <div className="w-full flex flex-col gap-1">
                      <div className="text-[10px] font-bold uppercase tracking-widest mb-0.5" style={{ color: '#64748b' }}>Items collected</div>
                      {sorted.map(([key, d]) => (
                        <div key={key} className="flex items-center justify-between text-xs">
                          <span className="font-bold" style={{ color: d.color }}>
                            {d.emoji} {d.label}
                            <span className="ml-1.5 text-[9px] uppercase tracking-widest opacity-60">{d.rarity.replace(/_/g,' ')}</span>
                          </span>
                          <span className="font-black tabular-nums" style={{ color: d.color }}>×{d.qty}</span>
                        </div>
                      ))}
                    </div>
                  </>
                );
              })()}

              <div className="h-px w-full" style={{ background: 'rgba(255,255,255,0.07)' }} />

              {/* 20s countdown */}
              <div className="w-full">
                <div className="text-[10px] text-center mb-1.5 font-bold uppercase tracking-wider" style={{ color: '#334155' }}>
                  Combat resumes automatically in 20s
                </div>
                <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
                  <div className="gather-summary-countdown h-full rounded-full"
                    style={{ background: `linear-gradient(90deg, ${nInfo.color}, ${nInfo.color}77)` }} />
                </div>
              </div>

              <button
                onClick={() => setGatherSummary(null)}
                className="w-full py-2.5 rounded-xl text-sm font-black uppercase tracking-wider active:scale-95 transition-all"
                style={{ background: 'rgba(255,255,255,0.07)', border: '1px solid rgba(255,255,255,0.14)', color: '#e2e8f0' }}
              >
                ⚔ Resume Combat
              </button>
            </div>
          </div>
        );
      })()}

      {/* ── Enemy header (compact) ── */}
      <div
        className="flex-shrink-0 px-3 pt-2 pb-1.5 border-b"
        style={{ background: 'rgba(13,17,23,0.82)', borderColor: 'rgba(255,255,255,0.07)' }}
      >
        {/* Name + badges row */}
        <div className="flex items-center gap-1.5 flex-wrap mb-1">
          <span className="text-[17px] font-bold leading-tight" style={{ color: rarity ? rarity.glowColor : '#e2e8f0' }}>
            {enemy.name}
          </span>
          <span className="text-[12px] font-semibold px-1.5 py-0.5 rounded tabular-nums"
            style={{ background: 'rgba(239,68,68,0.12)', color: '#f87171', border: '1px solid rgba(239,68,68,0.18)' }}>
            Lv.{enemy.level}
          </span>
          <span className="text-[12px] capitalize px-1.5 py-0.5 rounded"
            style={{ background: 'rgba(255,255,255,0.07)', color: '#94a3b8', border: '1px solid rgba(255,255,255,0.12)' }}>
            {enemy.category}
          </span>
          {rarity && (
            <span className={`text-[11px] font-bold uppercase px-1.5 py-0.5 rounded border ${rarity.bgColor} ${rarity.textColor} ${rarity.borderColor}`}>
              {rarity.emoji} {rarity.name}
            </span>
          )}
          {enemy.isBoss && (
            <span className="text-[11px] font-bold uppercase px-1.5 py-0.5 rounded border"
              style={{ background: 'rgba(127,29,29,0.6)', color: '#fca5a5', borderColor: 'rgba(239,68,68,0.5)' }}>
              {enemy.bossLabel}
            </span>
          )}
          {kills > 0 && (
            <span className="text-[14px] font-black tabular-nums ml-auto" style={{ color: '#cbd5e1' }}>💀 <span style={{ color: '#e2e8f0' }}>{fmtN(kills)}</span></span>
          )}
        </div>

        {/* HP bar row */}
        <div className="flex items-center gap-2">
          {bonus && bonus.mult > 1 && (
            <span className={`text-[12px] font-bold flex-shrink-0 ${bonus.color}`}>+{bonus.label}</span>
          )}
          <div className="flex-1 min-w-0">
            <div className="flex justify-between text-[12px] mb-0.5" style={{ color: '#94a3b8' }}>
              <span>HP</span>
              <span className="tabular-nums font-medium" style={{ color: '#e2e8f0' }}>{fmtN(enemy.hp)}/{fmtN(enemy.maxHp)}</span>
            </div>
            <HpBar current={enemy.hp} max={enemy.maxHp} color="red" size="sm" showText={false} />
          </div>
        </div>
      </div>

      {/* ── Enemy image + right stats ── */}
      <div className="relative flex-1 min-h-0 flex overflow-hidden">

        {/* Button column — left of image */}
        {pitMode ? (
          <div className="flex flex-col gap-1.5 justify-center px-1.5 py-2 flex-shrink-0 border-r"
            style={{ background: 'rgba(13,17,23,0.75)', borderColor: 'rgba(168,85,247,0.2)', width: '108px', minWidth: '108px' }}>

            {/* Wave counter */}
            <div className="flex flex-col items-center gap-0 pt-0.5">
              <span className="text-[9px] uppercase tracking-widest font-black" style={{ color: '#a78bfa' }}>WAVE</span>
              <span className="text-[42px] font-black tabular-nums leading-none" style={{ color: '#e879f9', textShadow: '0 0 18px rgba(232,121,249,0.55)' }}>
                {state.pitWave}
              </span>
            </div>

            <div className="h-px w-full" style={{ background: 'rgba(168,85,247,0.2)' }} />

            {/* Best / Last */}
            <div className="flex flex-col gap-1 px-0.5">
              <div className="flex items-center justify-between">
                <span className="text-[9px] uppercase tracking-wider font-bold" style={{ color: '#fbbf24' }}>BEST</span>
                <span className="text-[15px] font-black tabular-nums" style={{ color: '#fbbf24' }}>
                  {state.pitBestWave > 0 ? state.pitBestWave : '—'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-[9px] uppercase tracking-wider font-bold" style={{ color: '#94a3b8' }}>LAST</span>
                <span className="text-[15px] font-black tabular-nums" style={{ color: '#94a3b8' }}>
                  {state.pitRunHistory[0]?.wave ?? '—'}
                </span>
              </div>
            </div>

            <div className="h-px w-full" style={{ background: 'rgba(168,85,247,0.2)' }} />

            {/* Escape button */}
            <button
              onClick={() => dispatch({ type: 'PIT_ESCAPE' })}
              className="py-1.5 px-1 rounded text-[11px] font-black transition-all active:scale-95"
              style={{ background: 'rgba(239,68,68,0.15)', color: '#f87171', border: '1px solid rgba(239,68,68,0.35)' }}
            >
              🚪 ESCAPE
            </button>

            <div className="h-px w-full" style={{ background: 'rgba(255,255,255,0.06)' }} />

            {/* Combat buttons */}
            <button
              onClick={handleAttack}
              disabled={locked || autoAttack}
              className="py-1.5 px-2 rounded text-[12px] font-bold transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                background: locked || autoAttack ? 'rgba(99,102,241,0.12)' : 'rgba(99,102,241,0.25)',
                color: '#a5b4fc',
                border: '1px solid rgba(99,102,241,0.35)',
              }}
            >
              {locked ? '…' : '⚔ ATK'}
            </button>
            {(() => {
              const sel = state.selectedPotionTier ?? 0;
              const counts = [player.potions, player.midPotions ?? 0, player.largePotions ?? 0, player.superPotions ?? 0];
              const selCount = sel > 0 ? counts[sel - 1] : 0;
              const totalPotions = counts.reduce((a, b) => a + b, 0);
              const hasPotions = sel > 0 ? selCount > 0 : totalPotions > 0;
              const EMOJIS = ['🧪','🧪','🍶','⚗️','🔮'];
              const emoji = EMOJIS[sel] ?? '🧪';
              const displayCount = sel > 0 ? selCount : totalPotions;
              return (
                <button
                  onPointerDown={hasPotions && player.hp < player.maxHp ? startPotionHold : undefined}
                  onPointerUp={stopPotionHold}
                  onPointerLeave={stopPotionHold}
                  disabled={!hasPotions || player.hp >= player.maxHp}
                  className="py-1.5 px-2 rounded text-[12px] font-bold transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                  style={{ background: 'rgba(16,185,129,0.1)', color: '#34d399', border: '1px solid rgba(16,185,129,0.2)' }}
                >
                  {emoji} {fmtN(displayCount)}
                </button>
              );
            })()}
            <button
              onClick={() => setAutoAttack(a => !a)}
              className="py-1.5 px-2 rounded text-[12px] font-bold transition-all active:scale-95"
              style={{
                background: autoAttack ? 'rgba(245,158,11,0.2)' : 'rgba(255,255,255,0.04)',
                color: autoAttack ? '#f59e0b' : '#64748b',
                border: autoAttack ? '1px solid rgba(245,158,11,0.35)' : '1px solid rgba(255,255,255,0.08)',
              }}
            >
              {autoAttack ? '⚡ ON' : 'AUTO'}
            </button>
          </div>
        ) : !playerDead && (
          <div className="flex flex-col gap-2 justify-center px-1.5 py-2 flex-shrink-0 border-r"
            style={{ background: 'rgba(13,17,23,0.7)', borderColor: 'rgba(255,255,255,0.06)', width: '90px', minWidth: '90px' }}>
            <button
              onClick={handleAttack}
              disabled={locked || autoAttack}
              className="py-1.5 px-2 rounded text-[12px] font-bold transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
              style={{
                background: locked || autoAttack ? 'rgba(99,102,241,0.12)' : 'rgba(99,102,241,0.25)',
                color: '#a5b4fc',
                border: '1px solid rgba(99,102,241,0.35)',
              }}
            >
              {locked ? '…' : '⚔ ATK'}
            </button>
            {(() => {
              const sel = state.selectedPotionTier ?? 0;
              const counts = [player.potions, player.midPotions ?? 0, player.largePotions ?? 0, player.superPotions ?? 0];
              const selCount = sel > 0 ? counts[sel - 1] : 0;
              const totalPotions = counts.reduce((a, b) => a + b, 0);
              const hasPotions = sel > 0 ? selCount > 0 : totalPotions > 0;
              const EMOJIS = ['🧪','🧪','🍶','⚗️','🔮'];
              const emoji = EMOJIS[sel] ?? '🧪';
              const displayCount = sel > 0 ? selCount : totalPotions;
              return (
                <button
                  onPointerDown={hasPotions && player.hp < player.maxHp ? startPotionHold : undefined}
                  onPointerUp={stopPotionHold}
                  onPointerLeave={stopPotionHold}
                  disabled={!hasPotions || player.hp >= player.maxHp}
                  className="py-1.5 px-2 rounded text-[12px] font-bold transition-all active:scale-95 disabled:opacity-30 disabled:cursor-not-allowed"
                  style={{ background: 'rgba(16,185,129,0.1)', color: '#34d399', border: '1px solid rgba(16,185,129,0.2)' }}
                >
                  {emoji} {fmtN(displayCount)}
                </button>
              );
            })()}
            <button
              onClick={() => setAutoAttack(a => !a)}
              className="py-1.5 px-2 rounded text-[12px] font-bold transition-all active:scale-95"
              style={{
                background: autoAttack ? 'rgba(245,158,11,0.2)' : 'rgba(255,255,255,0.04)',
                color: autoAttack ? '#f59e0b' : '#64748b',
                border: autoAttack ? '1px solid rgba(245,158,11,0.35)' : '1px solid rgba(255,255,255,0.08)',
              }}
            >
              {autoAttack ? '⚡ ON' : 'AUTO'}
            </button>
          </div>
        )}

        {/* Image */}
        <div className={`relative flex-1 min-w-0${player.maxHp > 0 && player.hp / player.maxHp < 0.4 && !enemyDead ? ' danger-border-blink' : ''}`}>
          {ENEMY_IMAGES[enemy.name] ? (
            <img
              src={ENEMY_IMAGES[enemy.name]}
              alt={enemy.name}
              className="absolute inset-0 w-full h-full object-contain select-none"
            />
          ) : (
            <div className="absolute inset-0 flex items-center justify-center">
              <EnemySprite emoji={enemy.emoji} category={enemy.category} phase={phase} isDead={enemyDead} />
            </div>
          )}
          <FloatingNumbers isPlayer={false} />

          {/* ── Multi-node sigil panel — dark-fantasy badge style ── */}
          {!gatheringActive && (state.fieldNodes ?? []).filter(n => !n.active).length > 0 && (
            <div
              className="absolute right-0 top-0 h-full flex flex-col gap-1.5 py-2 px-1"
              style={{ width: '58px', zIndex: 10, background: 'linear-gradient(to left, rgba(8,11,20,0.95) 60%, transparent 100%)', pointerEvents: 'none' }}
            >
              {(state.fieldNodes ?? []).filter(n => !n.active).map(n => {
                const nInfo = GATHER_NODE_INFO[n.type as 'forest'|'mountain'|'quarry'|'fishing'];
                const tierDef = FIELD_NODE_TIERS[n.tier - 1];
                const secsLeft = Math.max(0, Math.ceil((n.expiresAt - Date.now()) / 1000));
                const mins = Math.floor(secsLeft / 60);
                const secs = secsLeft % 60;
                const timeStr = `${mins}:${String(secs).padStart(2, '0')}`;
                const isUrgent = secsLeft < 60;
                const pct = Math.min(100, Math.max(0, (n.expiresAt - Date.now()) / (10 * 60 * 1000) * 100));
                const accentColor = isUrgent ? '#ef4444' : nInfo.color;
                const glowColor  = isUrgent ? 'rgba(239,68,68,0.55)' : nInfo.glow;
                return (
                  <button
                    key={n.id}
                    onClick={() => dispatch({ type: 'FIELD_NODE_ACTIVATE', payload: { id: n.id } })}
                    className={`relative flex-1 flex flex-col items-center justify-center select-none transition-all active:scale-95${isUrgent ? ' animate-pulse' : ''}`}
                    style={{
                      pointerEvents: 'auto',
                      background: 'linear-gradient(160deg, #0d1528 0%, #080c18 100%)',
                      border: `1px solid ${accentColor}55`,
                      boxShadow: `0 0 14px ${glowColor}, inset 0 0 14px rgba(0,0,0,0.7), inset 0 1px 0 rgba(201,162,39,0.08)`,
                      clipPath: 'polygon(0 7px, 7px 0, calc(100% - 7px) 0, 100% 7px, 100% calc(100% - 7px), calc(100% - 7px) 100%, 7px 100%, 0 calc(100% - 7px))',
                    }}
                    title={`${tierDef.label} ${nInfo.label} Node — ${timeStr} left. Click to gather!`}
                  >
                    {/* Inner inset frame */}
                    <div style={{
                      position: 'absolute', inset: 3, pointerEvents: 'none',
                      border: `1px solid ${accentColor}22`,
                      clipPath: 'polygon(0 4px, 4px 0, calc(100% - 4px) 0, 100% 4px, 100% calc(100% - 4px), calc(100% - 4px) 100%, 4px 100%, 0 calc(100% - 4px))',
                    }} />

                    {/* Gold top-rule */}
                    <div style={{
                      position: 'absolute', top: 6, left: '18%', right: '18%', height: '1px',
                      background: `linear-gradient(90deg, transparent, #c9a22766, transparent)`,
                    }} />

                    {/* Node emoji */}
                    <span style={{ fontSize: '19px', lineHeight: 1, zIndex: 1, filter: `drop-shadow(0 0 8px ${accentColor}) drop-shadow(0 0 3px ${accentColor})` }}>
                      {nInfo.emoji}
                    </span>

                    {/* Tier label — gold like the logo */}
                    <span style={{ fontSize: '7px', fontWeight: 900, letterSpacing: '0.08em', textTransform: 'uppercase', color: isUrgent ? '#fca5a5' : '#c9a227', lineHeight: 1, zIndex: 1, marginTop: '2px' }}>
                      T·{n.tier}
                    </span>

                    {/* Countdown */}
                    <span style={{ fontSize: '7px', fontWeight: 700, letterSpacing: '0.03em', color: isUrgent ? '#ef4444' : '#475569', lineHeight: 1, zIndex: 1 }}>
                      {timeStr}
                    </span>

                    {/* Gold bottom-rule */}
                    <div style={{
                      position: 'absolute', bottom: 6, left: '18%', right: '18%', height: '1px',
                      background: `linear-gradient(90deg, transparent, #c9a22766, transparent)`,
                    }} />

                    {/* Progress bar */}
                    <div style={{
                      position: 'absolute', bottom: 3, left: '12%', right: '12%',
                      height: '2px', background: 'rgba(255,255,255,0.05)', overflow: 'hidden',
                    }}>
                      <div style={{
                        width: `${pct}%`, height: '100%',
                        background: isUrgent
                          ? 'linear-gradient(90deg, #7f1d1d, #ef4444)'
                          : `linear-gradient(90deg, ${accentColor}88, ${accentColor})`,
                        transition: 'width 1s linear',
                      }} />
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Stats column — right of image */}
        <div
          className="flex-shrink-0 flex flex-col justify-center gap-3 px-2 py-3"
          style={{ background: 'rgba(13,17,23,0.65)', borderLeft: '1px solid rgba(255,255,255,0.06)', width: '90px', minWidth: '90px' }}
        >
          <div className="flex flex-col items-center gap-0.5">
            <span className="text-[11px] uppercase tracking-widest font-bold" style={{ color: '#6ee7b7' }}>HP</span>
            <span className="text-[13px] font-black tabular-nums text-center leading-tight w-full truncate" style={{ color: '#4ade80' }}>{fmtC(enemy.maxHp)}</span>
          </div>
          <div className="h-px w-full" style={{ background: 'rgba(255,255,255,0.06)' }} />
          <div className="flex flex-col items-center gap-0.5">
            <span className="text-[11px] uppercase tracking-widest font-bold" style={{ color: '#fca5a5' }}>ATK</span>
            <span className="text-[13px] font-black tabular-nums text-center leading-tight w-full truncate" style={{ color: '#f87171' }}>{fmtC(enemy.attack)}</span>
          </div>
          <div className="h-px w-full" style={{ background: 'rgba(255,255,255,0.06)' }} />
          <div className="flex flex-col items-center gap-0.5">
            <span className="text-[11px] uppercase tracking-widest font-bold" style={{ color: '#93c5fd' }}>DEF</span>
            <span className="text-[13px] font-black tabular-nums text-center leading-tight w-full truncate" style={{ color: '#60a5fa' }}>{fmtC(enemy.defense)}</span>
          </div>
        </div>
      </div>

      {/* ── Weapon / Charge bar ── */}
      <div
        className={`flex-shrink-0 px-3 py-2 border-t ${playerDead ? 'invisible' : ''}`}
        style={{ background: 'rgba(13,17,23,0.9)', borderColor: 'rgba(255,255,255,0.05)' }}
      >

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
