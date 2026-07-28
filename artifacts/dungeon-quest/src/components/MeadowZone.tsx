import { useState, useEffect, useRef, useMemo } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGame } from '@/game/useGame';
import type { DropLogEntry } from '@/game/types';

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

interface GatherPopup {
  id: number;
  type: Outcome;
  amount: number;
  nodeKey: NodeKey;
  resource: string;
  color: string;
}

function rollOutcome(): Outcome {
  const r = Math.random();
  if (r < 0.0002) return 'omega';
  if (r < 0.051)  return 'crit';
  if (r < 0.061)  return 'fail';
  return 'normal';
}

function rollYield(level: number): number {
  const min = level;
  const max = level % 2 === 0 ? Math.floor(level * 2.5) : level * 2 + 1;
  return min + Math.floor(Math.random() * (max - min + 1));
}

function fmtRes(n: number): string {
  return n.toLocaleString('en-US');
}

let popupId = 0;

/* ── Floating +amount popup — rises from centre of the node row ── */
function FloatNumber({ popup }: { popup: GatherPopup }) {
  const isFail  = popup.type === 'fail';
  const isCrit  = popup.type === 'crit';
  const isOmega = popup.type === 'omega';
  const color   = isFail ? '#fca5a5' : isOmega ? '#fde047' : popup.color;
  const size    = isOmega ? 52 : isCrit ? 40 : isFail ? 28 : 32;
  const label   = isFail ? '✕ Failed' : `+${typeof popup.amount === 'number' ? popup.amount.toFixed(3).replace(/\.?0+$/, '') : popup.amount}${isCrit ? ' ✦' : isOmega ? ' ⚡' : ''}`;
  const sub     = isFail ? '' : popup.resource;
  const riseY   = isOmega ? -90 : isCrit ? -75 : -60;
  return (
    <motion.div
      initial={{ opacity: 0, y: 0, scale: 0.55, x: '-50%' }}
      animate={{ opacity: 1, y: riseY, scale: 1, x: '-50%' }}
      exit={{ opacity: 0, y: riseY - 18, scale: 0.8, x: '-50%' }}
      transition={{ duration: isOmega ? 1.8 : isCrit ? 1.5 : 1.2, ease: 'easeOut' }}
      style={{
        position: 'absolute', left: '50%', top: '50%',
        zIndex: 20, pointerEvents: 'none',
        display: 'flex', flexDirection: 'column', alignItems: 'center',
        gap: '2px', whiteSpace: 'nowrap',
      }}
    >
      <span style={{
        fontSize: `${size}px`, fontWeight: 900, color,
        textShadow: isFail
          ? '0 0 14px rgba(239,68,68,0.8), 0 2px 0 rgba(0,0,0,0.8)'
          : isOmega
          ? '0 0 24px rgba(253,224,71,0.95), 0 0 48px rgba(253,224,71,0.55), 0 2px 0 rgba(0,0,0,0.9)'
          : isCrit
          ? `0 0 18px ${popup.color}dd, 0 0 36px ${popup.color}66, 0 2px 0 rgba(0,0,0,0.8)`
          : `0 0 12px ${popup.color}99, 0 2px 0 rgba(0,0,0,0.7)`,
        letterSpacing: isOmega ? '0.04em' : '0.01em',
        fontVariantNumeric: 'tabular-nums',
        lineHeight: 1,
      }}>{label}</span>
      {sub && (
        <span style={{ fontSize: '13px', fontWeight: 800, color, opacity: 0.85, letterSpacing: '0.1em', textTransform: 'uppercase' }}>{sub}</span>
      )}
    </motion.div>
  );
}

export function MeadowZone() {
  const { state, dispatch, playerBoost } = useGame();
  const [now, setNow]           = useState(Date.now);
  const [autoNode, setAutoNode] = useState<NodeKey | null>(null);
  const [popups, setPopups]     = useState<GatherPopup[]>([]);

  const [feedSize, setFeedSize] = useState<'sm' | 'md' | 'lg'>('sm');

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

  useEffect(() => {
    dispatchedRef.current = false;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      const gatherMs = rushUntilRef.current > t ? GATHER_MS_RUSH : GATHER_MS_NORMAL;
      if (activeNode && gatherStart !== null && t - gatherStart >= gatherMs && !dispatchedRef.current) {
        dispatchedRef.current = true;
        const outcome  = rollOutcome();
        const level    = nodeLevelRef.current[activeNode];
        const base     = rollYield(level);
        let   amount   = 0;
        if      (outcome === 'normal') amount = base;
        else if (outcome === 'crit')   amount = base * 2;
        else if (outcome === 'omega')  amount = base * 15;
        const nodeInfo = NODES.find(n => n.key === activeNode)!;
        const popup: GatherPopup = {
          id: ++popupId, type: outcome, amount,
          nodeKey: activeNode, resource: nodeInfo.resource, color: nodeInfo.color,
        };
        setPopups(prev => [...prev, popup]);
        const dur = outcome === 'omega' ? 2400 : outcome === 'crit' ? 2000 : outcome === 'fail' ? 1600 : 1400;
        setTimeout(() => setPopups(prev => prev.filter(p => p.id !== popup.id)), dur);
        const _gXpMult = (playerBoost.active && playerBoost.remainingMs > 0) ? playerBoost.xpMultiplier : 1;
        dispatch({ type: 'COMPLETE_GATHER', payload: { amount, success: outcome !== 'fail', xpMult: _gXpMult } });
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

  function startAuto(nodeKey: NodeKey) {
    setAutoNode(nodeKey);
    dispatch({ type: 'START_GATHER', payload: { node: nodeKey } });
  }
  function stopAuto() { setAutoNode(null); }

  const omegaPopup = popups.find(p => p.type === 'omega') ?? null;
  const critPopups = popups.filter(p => p.type === 'crit');

  const rushActive   = (state.meadowRushUntil ?? 0) > now;
  const rushSecsLeft = rushActive ? Math.max(0, Math.ceil(((state.meadowRushUntil ?? 0) - now) / 1000)) : 0;
  const rushMins     = Math.floor(rushSecsLeft / 60);
  const rushSecs     = rushSecsLeft % 60;

  const totalLevels = NODES.reduce((s, n) => s + nodeLevel[n.key], 0);

  // Filter drop log to gathering-only entries (meadow nodes + field nodes)
  const gatherDrops = useMemo<DropLogEntry[]>(() => {
    const entries = (state.dropLog ?? []).filter(
      e => e.source.includes('meadow') || e.source.includes(' node')
    );
    return entries.slice(-20).reverse();
  }, [state.dropLog]);

  return (
    <div className="flex flex-col h-full zone-meadow" style={{ position: 'relative', overflow: 'hidden', background: 'rgba(6,8,14,0.99)' }}>

      {/* ── OMEGA OVERLAY ── */}
      <AnimatePresence>
        {omegaPopup && (
          <motion.div
            key={omegaPopup.id}
            initial={{ opacity: 0 }} animate={{ opacity: 1 }}
            exit={{ opacity: 0, transition: { duration: 0.5 } }}
            transition={{ duration: 0.15 }}
            style={{
              position: 'absolute', inset: 0, zIndex: 40,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'radial-gradient(ellipse at center, rgba(251,191,36,0.22) 0%, rgba(0,0,0,0.93) 68%)',
              backdropFilter: 'blur(3px)',
            }}
          >
            <motion.div
              initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 18 }}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                gap: '10px', padding: '32px 48px', borderRadius: '24px',
                border: '2px solid rgba(251,191,36,0.85)', background: 'rgba(0,0,0,0.82)',
                animation: 'meadow-omega-glow 1.4s ease-in-out infinite',
              }}
            >
              <div style={{
                fontSize: '28px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.18em',
                background: 'linear-gradient(90deg,#fbbf24,#f59e0b,#fcd34d,#fb923c,#fde68a,#fbbf24)',
                WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                backgroundSize: '200% auto', animation: 'meadow-rainbow 1.2s linear infinite',
                filter: 'drop-shadow(0 0 10px rgba(251,191,36,0.7))',
              }}>⚡ OMEGA LOAD ⚡</div>
              <div style={{ fontSize: '56px', fontWeight: 900, lineHeight: 1, color: '#fcd34d', textShadow: '0 0 36px rgba(251,191,36,0.9)', fontVariantNumeric: 'tabular-nums' }}>
                +{typeof omegaPopup.amount === 'number' ? omegaPopup.amount.toFixed(3).replace(/\.?0+$/, '') : omegaPopup.amount}
              </div>
              <div style={{ fontSize: '18px', fontWeight: 800, color: '#fbbf24', textTransform: 'uppercase', letterSpacing: '0.2em' }}>
                {omegaPopup.resource}
              </div>
              <div style={{ fontSize: '13px', fontWeight: 700, color: '#d97706', textTransform: 'uppercase', letterSpacing: '0.25em', marginTop: '2px' }}>
                ×15 Multiplier
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ── CRIT BANNERS ── */}
      <div style={{ position: 'absolute', left: 0, right: 0, top: '44px', zIndex: 30, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '6px', pointerEvents: 'none' }}>
        <AnimatePresence>
          {critPopups.map(p => (
            <motion.div
              key={p.id}
              initial={{ y: -24, opacity: 0, scale: 0.65 }} animate={{ y: 0, opacity: 1, scale: 1 }} exit={{ y: -12, opacity: 0, scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 420, damping: 20 }}
              style={{
                display: 'flex', alignItems: 'center', gap: '12px', padding: '8px 20px', borderRadius: '10px',
                background: 'rgba(0,6,14,0.97)', border: `1px solid ${p.color}`,
                boxShadow: `0 0 20px ${p.color}88, 0 0 40px ${p.color}33`,
              }}
            >
              <span style={{ fontSize: '18px' }}>✨</span>
              <div>
                <div style={{ fontSize: '13px', fontWeight: 900, textTransform: 'uppercase', letterSpacing: '0.12em', color: p.color }}>Critical Gather!</div>
                <div style={{ fontSize: '22px', fontWeight: 900, color: p.color, textShadow: `0 0 10px ${p.color}`, fontVariantNumeric: 'tabular-nums', lineHeight: 1.1 }}>
                  +{typeof p.amount === 'number' ? p.amount.toFixed(3).replace(/\.?0+$/, '') : p.amount} <span style={{ fontSize: '13px', fontWeight: 600 }}>{p.resource}</span>
                </div>
              </div>
              <div style={{ fontSize: '16px', fontWeight: 900, color: '#fbbf24', textShadow: '0 0 10px rgba(251,191,36,0.7)', marginLeft: '4px' }}>×2</div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* ── COMMAND HEADER ── */}
      <div style={{ flexShrink: 0, background: 'rgba(6,8,14,0.99)', borderBottom: '1px solid rgba(74,98,120,0.5)', zIndex: 10 }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '6px 10px', flexWrap: 'wrap' }}>
          <span style={{ fontSize: '13px', fontWeight: 900, color: '#4ade80' }}>🌿 Gathering</span>
          <span style={{ fontSize: '13px', fontWeight: 700, color: '#86efac' }}>Σ Lv {totalLevels}</span>
          {activeNode && (
            <span style={{ fontSize: '13px', fontWeight: 700, color: '#4ade80' }} className="animate-pulse">
              ⛏ {NODES.find(n => n.key === activeNode)?.label}{autoNode ? ' · AUTO' : ''}
            </span>
          )}
          {rushActive && (
            <span style={{ fontSize: '13px', fontWeight: 900, color: '#fb923c' }} className="animate-pulse">
              🔥 Zerk Rush · {rushMins}:{String(rushSecs).padStart(2, '0')}
            </span>
          )}
          <span style={{ marginLeft: 'auto', fontSize: '13px', color: 'rgba(195,215,235,0.95)' }}>
            12am–2am &amp; 12pm–2pm ET
          </span>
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
          <span key={i} style={{ color: '#b0d8c8', fontSize: '11px', fontWeight: 900, letterSpacing: '0.06em', textTransform: 'uppercase' }}>{h}</span>
        ))}
      </div>

      {/* ── NODE ROWS ── */}
      <div style={{ flex: feedSize === 'lg' ? '0 0 auto' : 1, minHeight: 0, overflowY: 'auto', scrollbarWidth: 'thin', scrollbarColor: 'rgba(50,65,85,0.5) transparent' }}>
        {NODES.map((node, idx) => {
          const level       = nodeLevel[node.key];
          const xp          = nodeXp[node.key];
          const xpRequired  = Math.floor(41 * Math.pow(2, level - 1));
          const res         = resources[node.key];
          const isActive    = activeNode === node.key;
          const isAutoThis  = autoNode === node.key;
          const isOther     = (!isActive && activeNode !== null) || (!isAutoThis && autoNode !== null);
          const nodeRush    = (state.meadowRushUntil ?? 0) > now;
          const curGatherMs = nodeRush ? GATHER_MS_RUSH : GATHER_MS_NORMAL;
          const elapsed     = isActive && gatherStart !== null ? Math.max(0, Math.min(now - gatherStart, curGatherMs)) : 0;
          const pct         = isActive ? (elapsed / curGatherMs) * 100 : 0;
          const secsLeft    = isActive ? Math.max(0, Math.ceil((curGatherMs - elapsed) / 1000)) : 0;
          const xpPct       = Math.min(100, (xp / xpRequired) * 100);
          const minYield    = level;
          const maxYield    = level % 2 === 0 ? Math.floor(level * 2.5) : level * 2 + 1;
          const isPending   = isAutoThis && !isActive;
          const nodePopups  = popups.filter(p => p.nodeKey === node.key);

          const rowBg = isActive
            ? `rgba(${node.key === 'forest' ? '20,60,20' : node.key === 'mountain' ? '20,30,45' : node.key === 'quarry' ? '50,25,10' : '10,35,55'},0.55)`
            : idx % 2 === 0 ? 'rgba(9,11,16,0.97)' : 'rgba(6,8,12,0.97)';

          return (
            <div key={node.key} style={{ position: 'relative' }}>
              {/* Main row */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '28px 80px 32px 55px 1fr 1fr',
                gap: '0 8px',
                alignItems: 'center',
                padding: '7px 10px',
                background: rowBg,
                borderBottom: '1px solid rgba(40,55,75,0.35)',
                borderLeft: isActive ? `3px solid ${node.color}` : '3px solid transparent',
                opacity: isOther ? 0.45 : 1,
                transition: 'background 0.3s, opacity 0.3s, border-left-color 0.3s',
                position: 'relative',
              }}>
                {/* Float popups */}
                <AnimatePresence>
                  {nodePopups.map(p => <FloatNumber key={p.id} popup={p} />)}
                </AnimatePresence>

                {/* Emoji */}
                <span style={{ fontSize: '18px', lineHeight: 1, userSelect: 'none' }}>{node.emoji}</span>

                {/* Name + resource label */}
                <div style={{ minWidth: 0 }}>
                  <div style={{ fontSize: '12px', fontWeight: 900, color: isOther ? 'rgba(140,160,185,0.4)' : node.color, lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {node.label}
                  </div>
                  <div style={{ fontSize: '10px', color: 'rgba(195,215,235,0.85)', lineHeight: 1.2 }}>
                    {node.resource}
                  </div>
                </div>

                {/* Level */}
                <div style={{
                  fontSize: '12px', fontWeight: 900, textAlign: 'center', color: isOther ? 'rgba(140,160,185,0.4)' : node.color,
                  border: `1px solid ${isOther ? 'rgba(50,65,85,0.3)' : node.border}`, borderRadius: '4px',
                  padding: '1px 0', background: isOther ? 'transparent' : `${node.color}14`,
                }}>
                  {level}
                </div>

                {/* Stock */}
                <div style={{ fontSize: '13px', fontWeight: 700, color: isOther ? 'rgba(180,200,220,0.55)' : '#edf3f8', fontVariantNumeric: 'tabular-nums' }}>
                  {fmtRes(res)}
                </div>

                {/* XP bar + text */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                  <div style={{ height: '5px', borderRadius: '3px', overflow: 'hidden', background: 'rgba(0,0,0,0.45)' }}>
                    <div style={{
                      height: '100%', width: `${xpPct}%`,
                      background: isOther ? 'rgba(71,85,105,0.3)' : `linear-gradient(90deg,${node.color}55,${node.color})`,
                      transition: 'width 0.4s ease',
                    }} />
                  </div>
                  <div style={{ fontSize: '10px', color: 'rgba(195,215,235,0.88)', fontVariantNumeric: 'tabular-nums' }}>
                    {xp.toFixed(3).replace(/\.?0+$/, '')}/{xpRequired.toLocaleString('en-US')}
                  </div>
                  <div style={{
                    fontSize: '10px', fontWeight: 700,
                    color: isOther ? 'rgba(163,230,53,0.4)' : '#a3e635',
                    letterSpacing: '0.03em',
                  }}>
                    +{(level * 0.1).toFixed(1)}% XP/tick
                    {(state.titleGatherXpBonus ?? 0) > 0 && (
                      <span style={{ marginLeft: '4px', color: isOther ? 'rgba(251,191,36,0.25)' : '#fbbf24' }}>
                        +{state.titleGatherXpBonus} 🏆
                      </span>
                    )}
                  </div>
                </div>

                {/* Gather control */}
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: '6px' }}>
                  {isActive ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: '2px', flex: 1 }}>
                      <div style={{ height: '5px', borderRadius: '3px', overflow: 'hidden', background: 'rgba(0,0,0,0.55)' }}>
                        <div style={{
                          height: '100%', width: `${pct}%`,
                          background: `linear-gradient(90deg,${node.color}55,${node.color})`,
                          boxShadow: `0 0 6px ${node.glow}`,
                        }} />
                      </div>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                        <span style={{ fontSize: '10px', fontWeight: 700, color: node.color, flex: 1 }}>
                          ⛏ {secsLeft}s{isAutoThis ? ' · AUTO' : ''}
                        </span>
                        {isAutoThis && (
                          <button onClick={stopAuto}
                            style={{ fontSize: '10px', fontWeight: 900, padding: '1px 6px', borderRadius: '3px',
                              background: 'rgba(100,0,0,0.5)', border: '1px solid rgba(239,68,68,0.4)', color: '#fca5a5', cursor: 'pointer' }}>
                            ◼
                          </button>
                        )}
                      </div>
                    </div>
                  ) : isPending ? (
                    <span style={{ fontSize: '10px', fontWeight: 700, color: node.color, opacity: 0.7 }}>↺ …</span>
                  ) : (
                    <button
                      disabled={isOther}
                      onClick={() => startAuto(node.key)}
                      style={{
                        fontSize: '11px', fontWeight: 900, padding: '3px 10px', borderRadius: '4px',
                        border: `1px solid ${isOther ? 'rgba(50,65,85,0.25)' : node.border}`,
                        background: isOther ? 'transparent' : `${node.color}14`,
                        color: isOther ? 'rgba(140,160,185,0.3)' : node.color,
                        cursor: isOther ? 'not-allowed' : 'pointer',
                        transition: 'background 0.2s',
                        letterSpacing: '0.04em',
                        textTransform: 'uppercase',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      ⚡ Auto
                    </button>
                  )}
                </div>
              </div>

              {/* Gather progress strip (full-width) when active */}
              {isActive && (
                <div style={{ height: '2px', background: 'rgba(0,0,0,0.6)' }}>
                  <div style={{
                    height: '100%', width: `${pct}%`,
                    background: node.color,
                    boxShadow: `0 0 8px ${node.glow}`,
                    transition: 'none',
                  }} />
                </div>
              )}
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
              <span style={{ fontSize: '10px', color: 'rgba(195,215,235,0.82)' }}>{node.resource}</span>
            </div>
          ))}
        </div>
      </div>

      {/* ── GATHERING DROP FEED (always visible, outside scroll) ── */}
      <div style={{
        flex: feedSize === 'lg' ? 1 : '0 0 auto',
        minHeight: 0,
        display: 'flex',
        flexDirection: 'column',
        borderTop: '1px solid rgba(74,98,120,0.4)',
        background: 'rgba(5,7,12,0.99)',
      }}>
        {/* header */}
        <div style={{
          flexShrink: 0,
          display: 'flex', alignItems: 'center', gap: '6px',
          padding: '4px 10px',
          borderBottom: '1px solid rgba(40,55,75,0.35)',
        }}>
          <span style={{ fontSize: '10px', fontWeight: 900, color: '#b0d8c8', textTransform: 'uppercase', letterSpacing: '0.07em' }}>
            ⛏ Drop Feed
          </span>
          {gatherDrops.length > 0 && (
            <span style={{ fontSize: '10px', color: 'rgba(195,215,235,0.7)' }}>
              last {Math.min(gatherDrops.length, 20)}
            </span>
          )}
          <button
            onClick={() => setFeedSize(s => s === 'sm' ? 'md' : s === 'md' ? 'lg' : 'sm')}
            title={feedSize === 'sm' ? 'Expand' : feedSize === 'md' ? 'Maximise' : 'Collapse'}
            style={{
              marginLeft: 'auto',
              fontSize: '11px', fontWeight: 900,
              padding: '1px 8px', borderRadius: '3px',
              background: 'rgba(74,98,120,0.2)',
              border: '1px solid rgba(74,98,120,0.4)',
              color: '#b0d8c8', cursor: 'pointer',
              letterSpacing: '0.04em',
            }}
          >
            {feedSize === 'sm' ? '▲ More' : feedSize === 'md' ? '▲▲ Max' : '▼ Less'}
          </button>
        </div>

        {/* rows — newest first */}
        <div style={{
          flex: 1,
          height: feedSize === 'sm' ? '126px' : feedSize === 'md' ? '260px' : undefined,
          minHeight: feedSize === 'sm' ? '126px' : feedSize === 'md' ? '260px' : 0,
          overflowY: 'auto',
          scrollbarWidth: 'thin',
          scrollbarColor: 'rgba(50,65,85,0.5) transparent',
        }}>
          {gatherDrops.length === 0 ? (
            <div style={{
              height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: '11px', color: 'rgba(195,215,235,0.6)', fontStyle: 'italic',
            }}>
              Start gathering to see drops here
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
                      fontSize: '11px', fontWeight: isCommon ? 700 : 800,
                      color: entry.color,
                      textShadow: isCommon ? 'none' : `0 0 8px ${entry.color}66`,
                      flex: 1, minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap',
                    }}>
                      {entry.rarity === 'common' ? `+${Number(entry.qty).toFixed(3).replace(/\.?0+$/, '')} ` : entry.qty > 1 ? `+${entry.qty} ` : ''}{entry.label}
                    </span>
                    {!isCommon && (
                      <span style={{
                        fontSize: '9px', fontWeight: 900, textTransform: 'uppercase',
                        letterSpacing: '0.06em', color: entry.color, opacity: 0.75,
                        flexShrink: 0,
                      }}>
                        {entry.rarity}
                      </span>
                    )}
                    <span style={{
                      fontSize: '10px', color: 'rgba(195,215,235,0.65)',
                      flexShrink: 0, whiteSpace: 'nowrap',
                    }}>
                      {entry.source}
                    </span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          )}
        </div>
      </div>

    </div>
  );
}
