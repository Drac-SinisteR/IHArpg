import { useState, useEffect, useRef, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGame } from '@/game/useGame';
import type { DropLogEntry } from '@/game/types';
import { computeGatheringBonuses } from '@/game/gatheringGearData';
import { isMeadowWindowActive } from '@/lib/meadowWindowUtils';

const GATHER_MS_NORMAL = 10_000;
const GATHER_MS_RUSH   = 3_000;

const NODES = [
  { key: 'forest'   as const, label: 'Forest',   resource: 'Lumber', emoji: '🌲', color: '#4ade80', border: 'rgba(74,222,128,0.55)',  glow: 'rgba(74,222,128,0.35)'  },
  { key: 'mountain' as const, label: 'Mountain', resource: 'Ore',    emoji: '⛰️', color: '#94a3b8', border: 'rgba(148,163,184,0.55)', glow: 'rgba(148,163,184,0.3)'  },
  { key: 'quarry'   as const, label: 'Quarry',   resource: 'Stone',  emoji: '🪨', color: '#fb923c', border: 'rgba(251,146,60,0.55)',  glow: 'rgba(251,146,60,0.35)'  },
  { key: 'fishing'  as const, label: 'Fishing',  resource: 'Fish',   emoji: '🐟', color: '#38bdf8', border: 'rgba(56,189,248,0.55)',  glow: 'rgba(56,189,248,0.35)'  },
] as const;

type NodeKey = typeof NODES[number]['key'];
type Outcome = 'fail' | 'normal' | 'crit' | 'omega';

const RARITY_RANK: Record<string, number> = {
  common: 0, uncommon: 1, rare: 2, very_rare: 3, scarce: 4,
  epic: 5, ultra_rare: 6, mythic: 7, ancient: 8, legendary: 9,
};

interface GatherPopup {
  id: number;
  type: Outcome;
  amount: number;
  nodeKey: NodeKey;
  resource: string;
  color: string;
}

// omegaChance/critChance: absolute probabilities (0–1). 0 = use base rates.
function rollOutcome(omegaChance = 0, critChance = 0): Outcome {
  const r = Math.random();
  const omegaT = omegaChance > 0 ? omegaChance : 0.0002;
  const critT  = omegaT + (critChance  > 0 ? critChance  : 0.0508);
  const failT  = critT + 0.010;
  if (r < omegaT) return 'omega';
  if (r < critT)  return 'crit';
  if (r < failT)  return 'fail';
  return 'normal';
}

function rollYield(level: number): number {
  const min = level;
  const max = level % 2 === 0 ? Math.floor(level * 2.5) : level * 2 + 1;
  return min + Math.floor(Math.random() * (max - min + 1));
}

function fmtRes(n: number | undefined): string {
  return (n ?? 0).toLocaleString('en-US', { maximumFractionDigits: 3 });
}

let popupId = 0;

interface GlobalPool { ticks: number; goal: number; tier: number; filled: boolean; pct: number; }

const TIER_COLORS: Record<number, string> = {
  1: '#4ade80', 2: '#86efac', 3: '#38bdf8', 4: '#60a5fa',
  5: '#a78bfa', 6: '#c084fc', 7: '#f472b6', 8: '#fb923c',
  9: '#fbbf24', 10: '#fde047',
};
const TIER_LABELS: Record<number, string> = {
  1: 'Common', 2: 'Uncommon', 3: 'Rare', 4: 'Very Rare',
  5: 'Epic', 6: 'Ultra Rare', 7: 'Mythic', 8: 'Ancient',
  9: 'Legendary', 10: 'Celestial',
};
function tierColor(t: number) { return TIER_COLORS[t] ?? '#4ade80'; }
function tierLabel(t: number) { return TIER_LABELS[t] ?? `Tier ${t}`; }

export function MeadowZone() {
  const { state, dispatch, playerBoost, omegaBoost, gatherEvent } = useGame();
  const gatherEventRef  = useRef(gatherEvent);  gatherEventRef.current  = gatherEvent;
  const omegaBoostRef   = useRef(omegaBoost);   omegaBoostRef.current   = omegaBoost;
  const playerBoostRef  = useRef(playerBoost);  playerBoostRef.current  = playerBoost;
  const [now, setNow]           = useState(Date.now);
  const [autoNode, setAutoNode] = useState<NodeKey | null>(null);
  const [popups, setPopups]     = useState<GatherPopup[]>([]);

  const [feedSize, setFeedSize] = useState<'sm' | 'md' | 'lg'>('sm');
  const [feedOpen, setFeedOpen] = useState(false);

  const [globalPool, setGlobalPool] = useState<GlobalPool>({ ticks: 0, goal: 100000, tier: 1, filled: false, pct: 0 });
  const [tierToast, setTierToast]   = useState<{ fromTier: number; toTier: number } | null>(null);
  const globalFilledRef = useRef(false);

  const autoNodeRef   = useRef<NodeKey | null>(null);
  autoNodeRef.current = autoNode;

  const dispatchedRef = useRef(false);
  const prevActiveRef = useRef<NodeKey | null>(null);
  const nodeLevelRef  = useRef<Record<NodeKey, number>>({ forest: 1, mountain: 1, quarry: 1, fishing: 1 });
  const rushUntilRef  = useRef<number>(0);

  const activeNode  = (state.meadowActiveNode  ?? null) as NodeKey | null;
  const gatherStart = state.meadowGatherStart  ?? null;
  const nodeLevel   = { forest: 1, mountain: 1, quarry: 1, fishing: 1, ...(state.meadowNodeLevel  ?? {}) };
  const nodeXp      = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowNodeXp    ?? {}) };
  const resources   = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };

  nodeLevelRef.current = nodeLevel;
  rushUntilRef.current = state.meadowRushUntil ?? 0;

  // ── Global pool: poll status every 5 s ──────────────────────────────────────
  useEffect(() => {
    function applyPool(data: GlobalPool) {
      setGlobalPool(data);
      // Tiers auto-cycle on the server — no kick-back needed here
    }
    function poll() {
      fetch('/api/meadow/status')
        .then(r => r.ok ? r.json() : null)
        .then(data => { if (data) applyPool(data as GlobalPool); })
        .catch(() => {});
    }
    poll();
    const id = setInterval(poll, 3000);
    return () => clearInterval(id);
  }, []);

  // ── Gather tick timer ────────────────────────────────────────────────────────
  useEffect(() => {
    dispatchedRef.current = false;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      const gatherMs = rushUntilRef.current > t ? GATHER_MS_RUSH : GATHER_MS_NORMAL;
      if (activeNode && gatherStart !== null && t - gatherStart >= gatherMs && !dispatchedRef.current) {
        dispatchedRef.current = true;
        const _ge = gatherEventRef.current;
        const _evActive = _ge.active && _ge.remainingMs > 0;
        const outcome  = rollOutcome(
          _evActive ? _ge.omegaChance : 0,
          _evActive ? _ge.critChance  : 0,
        );
        const level    = nodeLevelRef.current[activeNode];
        const base     = rollYield(level);
        let   amount   = 0;
        if      (outcome === 'normal') amount = base;
        else if (outcome === 'crit')   amount = base * 2;
        else if (outcome === 'omega')  amount = base * 15;
        const nodeInfo = NODES.find(n => n.key === activeNode)!;

        // ── Compute displayAmount (matches what reducer will store) ──
        const _meadowUpg = (state.zoneUpgrades ?? {})[12] ?? {};
        const _nodeBaseLv = (_meadowUpg[`${activeNode}_base`] ?? 0) as number;
        const _nodeTwinLv = (_meadowUpg[`${activeNode}_twin`] ?? 0) as number;
        let displayAmount = amount;
        if (_nodeBaseLv > 0 && displayAmount > 0) displayAmount *= (1 + 0.05 * _nodeBaseLv);
        const twinFired = _nodeTwinLv > 0 && displayAmount > 0 && Math.random() < 0.005 * _nodeTwinLv;
        if (twinFired) displayAmount *= 2;
        if ((state.meadowPotionExpiry ?? 0) > Date.now() && isMeadowWindowActive() && displayAmount > 0) displayAmount *= 2;
        if ((state.gatherRagePotionTicksLeft ?? 0) > 0 && displayAmount > 0) displayAmount *= (state.gatherRagePotionMult ?? 1);
        const { yieldMult: _meadowGearYield } = computeGatheringBonuses(state.gatheringEquipment ?? {});
        if (_meadowGearYield > 1 && displayAmount > 0) displayAmount *= _meadowGearYield;
        displayAmount = Math.round(displayAmount * 1000) / 1000;

        // Broadcast omega gathers to world chat + trigger global XP boost
        if (outcome === 'omega') {
          const pName = state.player?.name;
          if (pName && pName !== 'Hero') {
            const msg = `⚡ ${pName} hit an OMEGA gather on the ${nodeInfo.label} Node! ${nodeInfo.emoji} ×${displayAmount} ${nodeInfo.resource} — an incredible pull! ⚡`;
            fetch('/api/chat', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ username: '🌍 World', message: msg }),
            }).catch(() => {});
          }
          // Grant all players 5-min ×10 XP boost (stackable)
          fetch('/api/omega-boost/trigger', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              triggeredBy: state.player?.name ?? 'A player',
              node: nodeInfo.label,
            }),
          }).catch(() => {});
        }

        const popup: GatherPopup = {
          id: ++popupId, type: outcome, amount: displayAmount,
          nodeKey: activeNode, resource: nodeInfo.resource, color: nodeInfo.color,
        };
        setPopups(prev => [...prev, popup]);
        const dur = outcome === 'omega' ? 2400 : outcome === 'crit' ? 2000 : outcome === 'fail' ? 1600 : 1400;
        setTimeout(() => setPopups(prev => prev.filter(p => p.id !== popup.id)), dur);
        const _pb = playerBoostRef.current;
        const _ob = omegaBoostRef.current;
        const _pbXp = (_pb.active && _pb.remainingMs > 0) ? _pb.xpMultiplier : 1;
        const _obXp = (_ob.active && _ob.remainingMs > 0) ? 10 : 1;
        const _gXpMult = _pbXp * _obXp;
        dispatch({ type: 'COMPLETE_GATHER', payload: { amount, success: outcome !== 'fail', xpMult: _gXpMult, outcome: outcome === 'fail' ? 'normal' : outcome, twinFired } });
        // Contribute this tick to the global community pool
        fetch('/api/meadow/tick', { method: 'POST', credentials: 'include' })
          .then(r => r.ok ? r.json() : null)
          .then(data => {
            if (!data) return;
            const d = data as GlobalPool & { tierComplete?: boolean; nextTier?: number };
            if (d.tierComplete && d.nextTier !== undefined) {
              // Tier complete — show toast then re-fetch the fresh status (new tier)
              setTierToast({ fromTier: d.tier, toTier: d.nextTier });
              setTimeout(() => setTierToast(null), 6000);
              fetch('/api/meadow/status')
                .then(r => r.ok ? r.json() : null)
                .then(s => { if (s) setGlobalPool(s as GlobalPool); })
                .catch(() => {});
            } else {
              setGlobalPool(d);
            }
          })
          .catch(() => {});
      }
    }, 100);
    return () => clearInterval(id);
  }, [activeNode, gatherStart, dispatch, playerBoost]);

  useEffect(() => {
    const was = prevActiveRef.current;
    prevActiveRef.current = activeNode;
    if (was !== null && activeNode === null && autoNodeRef.current !== null) {
      const node = autoNodeRef.current;
      const t = setTimeout(() => {
        if (autoNodeRef.current !== null) dispatch({ type: 'START_GATHER', payload: { node } });
      }, 280);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [activeNode, dispatch]);

  function startGather(nodeKey: NodeKey) {
    setAutoNode(nodeKey);
    dispatch({ type: 'START_GATHER', payload: { node: nodeKey } });
  }
  function stopGather() {
    setAutoNode(null);
    dispatch({ type: 'CANCEL_MEADOW_GATHER' });
  }

  const omegaPopup = popups.find(p => p.type === 'omega') ?? null;

  const rushActive   = (state.meadowRushUntil ?? 0) > now;
  const rushSecsLeft = rushActive ? Math.max(0, Math.ceil(((state.meadowRushUntil ?? 0) - now) / 1000)) : 0;
  const rushMins     = Math.floor(rushSecsLeft / 60);
  const rushSecs     = rushSecsLeft % 60;

  const totalLevels = NODES.reduce((s, n) => s + nodeLevel[n.key], 0);

  // All gather drops for the feed
  const gatherDrops = useMemo<DropLogEntry[]>(() => {
    const entries = (state.dropLog ?? []).filter(
      e => e.source.includes('meadow') || e.source.includes(' node')
    );
    return entries.slice(-30).reverse();
  }, [state.dropLog]);

  // ── ACTIVE GATHERING VIEW ──────────────────────────────────────────────────
  // Use autoNode as fallback so the view stays visible during the 280ms
  // gap between COMPLETE_GATHER (nulls activeNode) and the auto-restart.
  const displayNode = activeNode ?? autoNode;
  if (displayNode !== null) {
    const nodeInfo = NODES.find(n => n.key === displayNode)!;
    const level    = nodeLevel[displayNode];
    const xp       = nodeXp[displayNode];
    const xpReq    = Math.floor(41 * Math.pow(2, level - 1));
    const xpPct    = Math.min(100, (xp / xpReq) * 100);
    const stock    = resources[displayNode];
    const border   = `${nodeInfo.color}88`;

    const nodeRush    = (state.meadowRushUntil ?? 0) > now;
    const curGatherMs = nodeRush ? GATHER_MS_RUSH : GATHER_MS_NORMAL;
    // Only show progress when actively gathering (not in the brief restart gap)
    const elapsed     = activeNode !== null && gatherStart !== null
      ? Math.min(curGatherMs, now - gatherStart)
      : 0;
    const gatherPct      = (elapsed / curGatherMs) * 100;
    const gatherSecsLeft = activeNode !== null
      ? Math.max(0, Math.ceil((curGatherMs - elapsed) / 1000))
      : curGatherMs / 1000;

    // Float popups for the display node
    const activePopups = popups.filter(p => p.nodeKey === displayNode);
    const lastPop  = activePopups[activePopups.length - 1] ?? null;
    const showOmega = lastPop?.type === 'omega';
    const showCrit  = lastPop?.type === 'crit' && !showOmega;

    // Show ALL gather drops across every node (not just the active one)
    const activeFeed = gatherDrops;

    const tc = tierColor(globalPool.tier);
    return (
      <div
        className="flex flex-col h-full zone-meadow"
        style={{ position: 'relative', overflow: 'hidden', background: 'rgba(0,10,5,0.94)' }}
      >
        {/* ── TIER-COMPLETE TOAST ── */}
        <AnimatePresence>
          {tierToast && (
            <motion.div
              key="tier-toast"
              className="absolute top-2 left-1/2 z-50 px-4 py-2 rounded-xl text-center pointer-events-none"
              style={{
                transform: 'translateX(-50%)',
                background: `${tierColor(tierToast.toTier)}18`,
                border: `1px solid ${tierColor(tierToast.toTier)}55`,
                boxShadow: `0 0 20px ${tierColor(tierToast.toTier)}44`,
                minWidth: '220px',
              }}
              initial={{ opacity: 0, y: -12, scale: 0.9 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ type: 'spring', stiffness: 300, damping: 22 }}
            >
              <div className="text-[13px] font-black" style={{ color: tierColor(tierToast.fromTier) }}>
                🎉 Tier {tierToast.fromTier} {tierLabel(tierToast.fromTier)} Complete!
              </div>
              <div className="text-xs mt-0.5 font-semibold" style={{ color: tierColor(tierToast.toTier) }}>
                ✦ New Tier {tierToast.toTier} {tierLabel(tierToast.toTier)} Spawned
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ── COMMUNITY GOAL BAR (active view) ── */}
        <div style={{ flexShrink: 0, padding: '5px 10px 4px', background: 'rgba(0,8,4,0.96)', borderBottom: `1px solid ${tc}22` }}>
          <div style={{ marginBottom: '3px' }}>
            <span style={{ fontSize: '12px', fontWeight: 900, color: tc, letterSpacing: '0.07em', textTransform: 'uppercase' }}>
              🌐 Tier {globalPool.tier} — {tierLabel(globalPool.tier)} Meadow
            </span>
          </div>
          <div style={{ height: '5px', borderRadius: '3px', overflow: 'hidden', background: 'rgba(0,0,0,0.5)' }}>
            <motion.div
              style={{ height: '100%', background: `linear-gradient(90deg, ${tc}55, ${tc})`, boxShadow: `0 0 6px ${tc}55` }}
              animate={{ width: `${globalPool.pct}%` }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          </div>
        </div>

        {/* ── OMEGA flash ── */}
        <AnimatePresence>
          {omegaPopup && (
            <motion.div
              key={omegaPopup.id}
              className="absolute inset-0 pointer-events-none z-10"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              transition={{ duration: 0.18 }}
              style={{ background: 'radial-gradient(ellipse at 50% 30%, rgba(253,224,71,0.22) 0%, rgba(0,0,0,0) 70%)' }}
            />
          )}
        </AnimatePresence>

        {/* ── TOP: floating numbers + crit/omega banners — 88px zone ── */}
        <div className="relative flex-shrink-0 overflow-visible pointer-events-none" style={{ height: '88px' }}>

          {/* OMEGA label */}
          <AnimatePresence>
            {showOmega && (
              <motion.div
                key={`omega-lbl-${lastPop!.id}`}
                className="absolute inset-0 flex flex-col items-center justify-center gap-1 z-20"
                initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 1.2 }}
                transition={{ type: 'spring', stiffness: 320, damping: 18 }}
              >
                <span style={{ fontSize: '36px', lineHeight: 1, filter: 'drop-shadow(0 0 20px #fde047)' }}>⚡</span>
                <span className="text-[14px] font-black uppercase tracking-[0.22em]"
                  style={{ color: '#fde047', textShadow: '0 0 16px #fde047' }}>
                  OMEGA
                </span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* CRIT banner */}
          <AnimatePresence>
            {showCrit && (
              <motion.div
                key={`crit-${lastPop!.id}`}
                className="absolute bottom-2 left-1/2 -translate-x-1/2 z-20 px-5 py-1.5 rounded-full whitespace-nowrap"
                style={{ background: 'rgba(134,239,172,0.15)', border: '1px solid rgba(134,239,172,0.5)', color: '#86efac', textShadow: '0 0 12px #86efac' }}
                initial={{ y: 10, opacity: 0, scale: 0.85 }}
                animate={{ y: 0, opacity: 1, scale: 1 }}
                exit={{ y: -6, opacity: 0 }}
                transition={{ type: 'spring', stiffness: 300, damping: 20 }}
              >
                <span className="text-[14px] font-black uppercase tracking-widest">✦ Critical Gather!</span>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Floating numbers — anchor at bottom of this zone, float upward */}
          <div className="absolute inset-0 overflow-visible z-30">
            <AnimatePresence>
              {activePopups.map((p, i) => {
                const isOmega = p.type === 'omega';
                const isCrit  = p.type === 'crit';
                const isFail  = p.type === 'fail';
                const popColor = isFail ? '#fca5a5' : isOmega ? '#fde047' : isCrit ? '#86efac' : p.color;
                const popSize  = isOmega ? 22 : isCrit ? 19 : isFail ? 15 : 16;
                const popLabel = isFail
                  ? '✕ Miss!'
                  : `+${p.amount} ${nodeInfo.emoji}${isOmega ? ' ⚡' : isCrit ? ' ✦' : ''}`;
                const offsetX  = ((i % 7) - 3) * 34;
                return (
                  <motion.div
                    key={p.id}
                    className="absolute whitespace-nowrap select-none"
                    style={{
                      color: popColor, fontSize: `${popSize}px`, fontWeight: 900,
                      textShadow: `0 0 14px ${popColor}`,
                      bottom: '4px',
                      left: `calc(50% + ${offsetX}px)`,
                      transform: 'translateX(-50%)',
                    }}
                    initial={{ opacity: 0, y: 0, scale: 0.65 }}
                    animate={{ opacity: 1, y: isOmega ? -72 : isCrit ? -58 : -44, scale: isOmega ? 1.3 : isCrit ? 1.15 : 1 }}
                    exit={{ opacity: 0, y: isOmega ? -100 : isCrit ? -80 : -60 }}
                    transition={{ duration: isOmega ? 0.55 : isCrit ? 0.45 : 0.35, ease: 'easeOut' }}
                  >
                    {popLabel}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        {/* Divider under float zone */}
        <div style={{ height: '1px', background: `linear-gradient(to right, transparent, ${nodeInfo.color}33, transparent)`, flexShrink: 0 }} />

        {/* ── MIDDLE: node card + drop feed ── */}
        <div className="flex-1 min-h-0 flex items-center gap-3 px-4 py-3">

          {/* ── Node card ── */}
          <div
            className="relative rounded-2xl flex flex-col gap-2.5 p-4 flex-shrink-0"
            style={{
              width: '220px',
              background: 'rgba(0,18,8,0.92)',
              border: `1px solid ${border}`,
              boxShadow: `0 0 32px ${nodeInfo.glow}, inset 0 0 20px rgba(0,0,0,0.5)`,
            }}
          >
            {/* Header */}
            <div className="flex items-center gap-2.5">
              <motion.span
                className="text-[40px] leading-none select-none flex-shrink-0"
                style={{ filter: `drop-shadow(0 0 14px ${nodeInfo.color})` }}
                animate={{ scale: [1, 1.15, 1], rotate: [0, 4, -4, 0] }}
                transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
              >
                {nodeInfo.emoji}
              </motion.span>
              <div className="flex-1 min-w-0">
                <div className="font-black text-[15px] leading-tight uppercase tracking-wide" style={{ color: nodeInfo.color }}>
                  {nodeInfo.label} Node
                </div>
                <div className="text-[12px] font-semibold mt-0.5" style={{ color: 'rgba(203,213,225,0.65)' }}>
                  Gather Lv {level}
                  {rushActive && (
                    <span className="ml-1.5 font-black" style={{ color: '#fb923c' }}>
                      🔥 Zerk {rushMins}:{String(rushSecs).padStart(2,'0')}
                    </span>
                  )}
                </div>
              </div>
            </div>

            {/* Divider */}
            <div style={{ height: '1px', background: `${nodeInfo.color}22` }} />

            {/* Stock counter */}
            <div className="leading-none">
              <div className="text-[26px] font-black tabular-nums" style={{ color: nodeInfo.color }}>
                {fmtRes(stock)}
              </div>
              <div className="text-xs font-semibold uppercase tracking-widest mt-0.5" style={{ color: 'rgba(203,213,225,0.9)' }}>
                {nodeInfo.resource} stocked
              </div>
            </div>

            {/* Gather progress bar */}
            <div>
              <div className="flex justify-between text-xs mb-1.5 font-bold" style={{ color: 'rgba(203,213,225,0.9)' }}>
                <span>Next in {gatherSecsLeft}s{rushActive ? ' 🔥' : ''}</span>
              </div>
              <div className="h-2.5 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.55)' }}>
                <motion.div
                  className="h-full rounded-full"
                  style={{ background: `linear-gradient(90deg, ${nodeInfo.color}44, ${nodeInfo.color}cc, ${nodeInfo.color})` }}
                  animate={{ width: `${gatherPct}%` }}
                  transition={{ duration: 0.1, ease: 'linear' }}
                />
              </div>
            </div>

            {/* XP bar */}
            <div>
              <div className="flex justify-between text-xs mb-1 font-medium" style={{ color: 'rgba(203,213,225,0.9)' }}>
                <span>Gather XP — Lv {level}</span>
                <span className="tabular-nums">{xp.toFixed(3).replace(/\.?0+$/, '')}/{xpReq}</span>
              </div>
              <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.5)' }}>
                <div className="h-full rounded-full"
                  style={{ width: `${xpPct}%`, background: `linear-gradient(90deg, ${nodeInfo.color}55, ${nodeInfo.color})`, transition: 'width 0.3s ease' }} />
              </div>
            </div>

            {/* Divider */}
            <div style={{ height: '1px', background: `${nodeInfo.color}22` }} />

            {/* Stop button */}
            <button
              onClick={stopGather}
              className="w-full py-2.5 rounded-xl text-[12px] font-black uppercase tracking-widest transition-all active:scale-95"
              style={{ background: 'rgba(100,0,0,0.3)', border: '1px solid rgba(239,68,68,0.3)', color: '#fca5a5' }}
            >
              ◼ Stop Gathering
            </button>
          </div>

          {/* ── Drop feed panel ── */}
          <div
            className="flex-1 min-w-0 self-stretch flex flex-col rounded-2xl overflow-hidden"
            style={{
              background: 'rgba(2,12,6,0.75)',
              border: `1px solid ${nodeInfo.color}22`,
            }}
          >
            {/* Feed header */}
            <div className="flex items-center justify-between px-3 py-2 flex-shrink-0"
              style={{ borderBottom: `1px solid ${nodeInfo.color}18`, background: 'rgba(0,0,0,0.3)' }}>
              <span className="text-xs font-black uppercase tracking-[0.18em]" style={{ color: nodeInfo.color + 'bb' }}>
                Recent Drops
              </span>
              {activeFeed.length === 0 && (
                <span className="text-xs" style={{ color: '#a8c0d0' }}>gathering…</span>
              )}
            </div>

            {/* Drop list */}
            <div className="flex-1 min-h-0 overflow-y-auto px-2 py-1.5 flex flex-col gap-1">
              {activeFeed.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full gap-1.5 opacity-40">
                  <span style={{ fontSize: '28px' }}>{nodeInfo.emoji}</span>
                  <span className="text-xs" style={{ color: '#4a7060' }}>
                    First drop soon…
                  </span>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {activeFeed.map(d => {
                    const rank = RARITY_RANK[d.rarity] ?? 0;
                    const isRare      = rank >= 2;
                    const isEpic      = rank >= 5;
                    const isLegendary = rank >= 7;
                    return (
                      <motion.div
                        key={d.id}
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg flex-shrink-0"
                        style={{
                          background: isLegendary ? `${d.color}18` : isEpic ? `${d.color}10` : isRare ? 'rgba(255,255,255,0.04)' : 'rgba(255,255,255,0.02)',
                          border: isEpic ? `1px solid ${d.color}40` : isRare ? `1px solid ${d.color}22` : '1px solid rgba(255,255,255,0.04)',
                          boxShadow: isLegendary ? `0 0 10px ${d.color}30` : 'none',
                        }}
                        initial={{ opacity: 0, x: 24, scale: 0.9 }}
                        animate={{ opacity: 1, x: 0, scale: 1 }}
                        exit={{ opacity: 0, x: -12 }}
                        transition={{ duration: 0.22, ease: 'easeOut' }}
                      >
                        <span style={{ fontSize: isEpic ? '20px' : '17px', lineHeight: 1, flexShrink: 0, filter: isRare ? `drop-shadow(0 0 6px ${d.color})` : 'none' }}>
                          {d.emoji}
                        </span>
                        <div className="flex-1 min-w-0">
                          <div className="font-bold leading-tight truncate"
                            style={{ fontSize: isEpic ? '13px' : '12px', color: isRare ? d.color : '#94afc8' }}>
                            {d.label}
                          </div>
                          {isRare && (
                            <div className="text-xs uppercase tracking-wider font-semibold" style={{ color: d.color }}>
                              {d.rarity.replace('_', ' ')}
                            </div>
                          )}
                        </div>
                        <span className="text-[13px] font-black tabular-nums flex-shrink-0"
                          style={{ color: d.outcome === 'omega' ? '#fde047' : d.outcome === 'crit' ? '#86efac' : isRare ? d.color : '#6a8a9a' }}>
                          ×{typeof d.qty === 'number' ? Number(d.qty).toFixed(3).replace(/\.?0+$/, '') : d.qty}{d.outcome === 'omega' ? ' ⚡' : d.outcome === 'crit' ? ' ✦' : ''}
                        </span>
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  // ── NODE PICKER VIEW (idle) ────────────────────────────────────────────────
  return (
    <div className="flex flex-col h-full zone-meadow" style={{ position: 'relative', overflow: 'hidden', background: 'rgba(6,8,14,0.99)' }}>

      {/* ── TIER-COMPLETE TOAST (idle view) ── */}
      <AnimatePresence>
        {tierToast && (
          <motion.div
            key="tier-toast-idle"
            className="absolute top-10 left-1/2 z-50 px-4 py-2 rounded-xl text-center pointer-events-none"
            style={{
              transform: 'translateX(-50%)',
              background: `${tierColor(tierToast.toTier)}18`,
              border: `1px solid ${tierColor(tierToast.toTier)}55`,
              boxShadow: `0 0 20px ${tierColor(tierToast.toTier)}44`,
              minWidth: '220px',
            }}
            initial={{ opacity: 0, y: -12, scale: 0.9 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ type: 'spring', stiffness: 300, damping: 22 }}
          >
            <div className="text-[13px] font-black" style={{ color: tierColor(tierToast.fromTier) }}>
              🎉 Tier {tierToast.fromTier} {tierLabel(tierToast.fromTier)} Complete!
            </div>
            <div className="text-xs mt-0.5 font-semibold" style={{ color: tierColor(tierToast.toTier) }}>
              ✦ New Tier {tierToast.toTier} {tierLabel(tierToast.toTier)} Spawned
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── COMMAND HEADER ── */}
      <div style={{ flexShrink: 0, background: 'rgba(6,8,14,0.99)', borderBottom: '1px solid rgba(74,98,120,0.5)', zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '6px 10px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '13px', fontWeight: 900, color: '#4ade80' }}>🌿 Gathering</span>
          <span style={{ fontSize: '13px', fontWeight: 700, color: '#86efac' }}>Σ Lv {totalLevels}</span>
          <span style={{ marginLeft: 'auto', fontSize: '13px', color: 'rgba(195,215,235,0.95)' }}>
            12am–2am &amp; 12pm–2pm ET
          </span>
        </div>

        {/* ── COMMUNITY GOAL BAR (idle view) ── */}
        <div style={{ padding: '0 10px 7px' }}>
          {(() => {
            const tc2 = tierColor(globalPool.tier);
            return (
              <>
                <div style={{ marginBottom: '3px' }}>
                  <span style={{ fontSize: '12px', fontWeight: 900, color: tc2, letterSpacing: '0.06em', textTransform: 'uppercase' }}>
                    🌐 Tier {globalPool.tier} — {tierLabel(globalPool.tier)} Meadow
                  </span>
                </div>
                <div style={{ height: '6px', borderRadius: '3px', overflow: 'hidden', background: 'rgba(0,0,0,0.5)', border: `1px solid ${tc2}22` }}>
                  <div style={{
                    height: '100%',
                    width: `${globalPool.pct}%`,
                    background: `linear-gradient(90deg, ${tc2}55, ${tc2})`,
                    transition: 'width 0.6s ease',
                    boxShadow: `0 0 8px ${tc2}66`,
                  }} />
                </div>
              </>
            );
          })()}
        </div>
      </div>

      {/* ── COLUMN HEADERS ── */}
      <div style={{
        flexShrink: 0,
        display: 'grid',
        gridTemplateColumns: '28px 80px 32px 55px 1fr 1fr',
        gap: '0 8px',
        alignItems: 'center',
        padding: '3px 10px',
        background: 'rgba(8,12,20,0.98)',
        borderBottom: '1px solid rgba(74,98,120,0.4)',
      }}>
        {['', 'NODE', 'LV', 'STOCK', 'NODE XP', 'GATHER'].map((h, i) => (
          <span key={i} style={{ color: '#b0d8c8', fontSize: '12px', fontWeight: 900, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{h}</span>
        ))}
      </div>

      {/* ── NODE ROWS ── */}
      <div style={{ flex: feedSize === 'lg' ? '0 0 auto' : 1, minHeight: 0, overflowY: 'auto', scrollbarWidth: 'thin', scrollbarColor: 'rgba(50,65,85,0.5) transparent' }}>
        {NODES.map((node, idx) => {
          const level      = nodeLevel[node.key];
          const xp         = nodeXp[node.key];
          const xpRequired = Math.floor(41 * Math.pow(2, level - 1));
          const res        = resources[node.key];
          const xpPct      = Math.min(100, (xp / xpRequired) * 100);

          const rowBg = idx % 2 === 0 ? 'rgba(9,11,16,0.97)' : 'rgba(6,8,12,0.97)';

          return (
            <div key={node.key} style={{ position: 'relative' }}>
              <div style={{
                display: 'grid',
                gridTemplateColumns: '28px 80px 32px 55px 1fr 1fr',
                gap: '0 8px',
                alignItems: 'center',
                padding: '7px 10px',
                background: rowBg,
                borderBottom: '1px solid rgba(40,55,75,0.35)',
                borderLeft: '3px solid transparent',
                transition: 'background 0.3s',
              }}>
                {/* Emoji */}
                <span style={{ fontSize: '18px', lineHeight: 1, userSelect: 'none' }}>{node.emoji}</span>

                {/* Name + resource */}
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '12px', fontWeight: 900, color: node.color, lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {node.label}
                  </div>
                  <div style={{ fontSize: '12px', color: 'rgba(195,215,235,0.85)', lineHeight: 1.2 }}>
                    {node.resource}
                  </div>
                </div>

                {/* Level */}
                <div style={{
                  fontSize: '12px', fontWeight: 900, textAlign: 'center', color: node.color,
                  border: `1px solid ${node.border}`, borderRadius: '4px',
                  padding: '1px 0', background: `${node.color}14`,
                }}>
                  {level}
                </div>

                {/* Stock */}
                <div style={{ fontSize: '13px', fontWeight: 700, color: '#edf3f8', fontVariantNumeric: 'tabular-nums' }}>
                  {fmtRes(res)}
                </div>

                {/* XP bar */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <div style={{ height: '5px', borderRadius: '3px', overflow: 'hidden', background: 'rgba(0,0,0,0.45)' }}>
                    <div style={{
                      height: '100%', width: `${xpPct}%`,
                      background: `linear-gradient(90deg,${node.color}55,${node.color})`,
                      transition: 'width 0.4s ease',
                    }} />
                  </div>
                  <div style={{ fontSize: '12px', color: 'rgba(195,215,235,0.88)', fontVariantNumeric: 'tabular-nums' }}>
                    {xp.toFixed(3).replace(/\.?0+$/, '')}/{xpRequired.toLocaleString('en-US')}
                  </div>
                  <div style={{ fontSize: '12px', fontWeight: 700, color: '#a3e635', letterSpacing: '0.03em' }}>
                    +{(level * 0.1).toFixed(1)}% XP/tick
                    {(state.titleGatherXpBonus ?? 0) > 0 && (
                      <span style={{ marginLeft: '4px', color: '#fbbf24' }}>+{state.titleGatherXpBonus} 🏆</span>
                    )}
                  </div>
                </div>

                {/* Gather button */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end' }}>
                  <button
                    onClick={() => startGather(node.key)}
                    style={{
                      fontSize: '12px', fontWeight: 900, padding: '3px 10px', borderRadius: '4px',
                      border: `1px solid ${node.border}`,
                      background: `${node.color}14`,
                      color: node.color,
                      cursor: 'pointer',
                      transition: 'background 0.2s',
                      letterSpacing: '0.04em',
                      textTransform: 'uppercase',
                      whiteSpace: 'nowrap',
                    }}
                  >
                    ⚡ Gather
                  </button>
                </div>
              </div>
            </div>
          );
        })}

        {/* ── STOCK SUMMARY ── */}
        <div style={{
          display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)',
          gap: '0', borderTop: '1px solid rgba(74,98,120,0.4)', marginTop: '2px',
        }}>
          {NODES.map((node, i) => (
            <div key={node.key} style={{
              display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '8px 4px',
              background: i % 2 === 0 ? 'rgba(8,12,20,0.98)' : 'rgba(6,9,15,0.98)',
              borderRight: i < 3 ? '1px solid rgba(40,55,75,0.35)' : undefined,
            }}>
              <span style={{ fontSize: '16px', lineHeight: 1, marginBottom: '2px' }}>{node.emoji}</span>
              <span style={{ fontSize: '13px', fontWeight: 900, color: node.color, fontVariantNumeric: 'tabular-nums' }}>
                {fmtRes(resources[node.key])}
              </span>
              <span style={{ fontSize: '12px', color: 'rgba(195,215,235,0.82)' }}>{node.resource}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── GATHERING DROP FEED ── */}
      <div style={{
        flex: feedSize === 'lg' ? 1 : '0 0 auto',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        borderTop: '1px solid rgba(74,98,120,0.4)',
        background: 'rgba(5,7,12,0.99)',
      }}>
        {/* header — clicking toggles open/closed; size button only appears when open */}
        <div style={{
          flexShrink: 0,
          display: 'flex', alignItems: 'center', gap: '6px',
          padding: '4px 10px',
          borderBottom: feedOpen ? '1px solid rgba(40,55,75,0.35)' : 'none',
          cursor: 'pointer',
        }} onClick={() => setFeedOpen(o => !o)}>
          <span style={{ fontSize: '12px', fontWeight: 900, color: '#b0d8c8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
            ⛏ Drop Feed
          </span>
          {gatherDrops.length > 0 && (
            <span style={{ fontSize: '12px', color: 'rgba(195,215,235,0.7)' }}>
              last {Math.min(gatherDrops.length, 30)}
            </span>
          )}
          {feedOpen && (
            <button
              onClick={e => { e.stopPropagation(); setFeedSize(s => s === 'sm' ? 'md' : s === 'md' ? 'lg' : 'sm'); }}
              title={feedSize === 'sm' ? 'Expand' : feedSize === 'md' ? 'Maximise' : 'Collapse'}
              style={{
                fontSize: '12px', fontWeight: 900, padding: '1px 8px', borderRadius: '3px',
                background: 'rgba(74,98,120,0.2)', border: '1px solid rgba(74,98,120,0.4)',
                color: '#b0d8c8', cursor: 'pointer', letterSpacing: '0.04em',
              }}
            >
              {feedSize === 'sm' ? '▲ More' : feedSize === 'md' ? '▲▲ Max' : '▼ Less'}
            </button>
          )}
          <span style={{ marginLeft: 'auto', fontSize: '12px', color: 'rgba(176,216,200,0.5)' }}>
            {feedOpen ? '▼' : '▲'}
          </span>
        </div>

        {/* rows — only rendered when open */}
        {feedOpen && <div style={{
          flex: 1,
          height: feedSize === 'sm' ? '126px' : feedSize === 'md' ? '260px' : undefined,
          minHeight: feedSize === 'sm' ? '126px' : feedSize === 'md' ? '260px' : 0,
          overflowY: 'auto', scrollbarWidth: 'thin', scrollbarColor: 'rgba(50,65,85,0.5) transparent',
        }}>
          {gatherDrops.length === 0 ? (
            <div style={{ height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px', color: 'rgba(195,215,235,0.9)', fontStyle: 'italic' }}>
              Choose a node above to start gathering
            </div>
          ) : (
            <AnimatePresence initial={false}>
              {gatherDrops.map((entry, i) => {
                const isCommon = entry.rarity === 'common';
                return (
                  <motion.div
                    key={entry.id}
                    initial={{ opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.18 }}
                    style={{
                      display: 'flex', alignItems: 'center', gap: '7px',
                      padding: '3px 10px',
                      borderBottom: '1px solid rgba(25,35,50,0.5)',
                      background: i % 2 === 0 ? 'transparent' : 'rgba(255,255,255,0.015)',
                      opacity: isCommon ? 0.90 : 1,
                    }}
                  >
                    <span style={{ fontSize: '13px', lineHeight: 1, flexShrink: 0 }}>{entry.emoji}</span>
                    <span style={{
                      fontSize: '12px', fontWeight: isCommon ? 700 : 800, color: entry.color,
                      textShadow: isCommon ? 'none' : `0 0 8px ${entry.color}66`,
                      flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                      {entry.rarity === 'common' ? `+${Number(entry.qty).toFixed(3).replace(/\.?0+$/, '')} ` : entry.qty > 1 ? `+${entry.qty} ` : ''}{entry.label}{entry.outcome === 'omega' ? <span style={{ color: '#fde047', marginLeft: '3px' }}>⚡</span> : entry.outcome === 'crit' ? <span style={{ color: '#86efac', marginLeft: '3px' }}>✦</span> : null}
                    </span>
                    {!isCommon && (
                      <span style={{ fontSize: '12px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.06em', color: entry.color, opacity: 0.75, flexShrink: 0 }}>
                        {entry.rarity}
                      </span>
                    )}
                    <span style={{ fontSize: '12px', color: 'rgba(195,215,235,0.9)', flexShrink: 0, whiteSpace: 'nowrap' }}>
                      {entry.source}
                    </span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>}
      </div>

    </div>
  );
}
