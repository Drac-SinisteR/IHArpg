import { useState, useEffect, useRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useGame } from '@/game/useGame';

const GATHER_MS = 10_000;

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
  type: 'fail' | 'crit' | 'omega';
  amount: number;
  nodeKey: NodeKey;
  resource: string;
  color: string;
}

function rollOutcome(): Outcome {
  const r = Math.random();
  if (r < 0.001) return 'omega';   // 0.1%
  if (r < 0.051) return 'crit';    // 5%
  if (r < 0.061) return 'fail';    // 1%
  return 'normal';                  // ~93.9%
}

function rollYield(level: number): number {
  const min = level;
  const max = level % 2 === 0 ? Math.floor(level * 2.5) : level * 2 + 1;
  return min + Math.floor(Math.random() * (max - min + 1));
}

function fmtRes(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

let popupId = 0;

export function MeadowZone() {
  const { state, dispatch } = useGame();
  const [now, setNow]         = useState(Date.now);
  const [autoNode, setAutoNode] = useState<NodeKey | null>(null);
  const [popups, setPopups]   = useState<GatherPopup[]>([]);

  const autoNodeRef   = useRef<NodeKey | null>(null);
  autoNodeRef.current = autoNode;

  const dispatchedRef = useRef(false);
  const prevActiveRef = useRef<NodeKey | null>(null);
  const nodeLevelRef  = useRef<Record<NodeKey, number>>({ forest: 1, mountain: 1, quarry: 1, fishing: 1 });

  const activeNode  = (state.meadowActiveNode  ?? null) as NodeKey | null;
  const gatherStart = state.meadowGatherStart  ?? null;
  const nodeLevel   = { forest: 1, mountain: 1, quarry: 1, fishing: 1, ...(state.meadowNodeLevel  ?? {}) };
  const nodeXp      = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowNodeXp    ?? {}) };
  const resources   = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };

  nodeLevelRef.current = nodeLevel;

  // ── Gather timer ──────────────────────────────────────────────────────────
  useEffect(() => {
    dispatchedRef.current = false;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (
        activeNode &&
        gatherStart !== null &&
        t - gatherStart >= GATHER_MS &&
        !dispatchedRef.current
      ) {
        dispatchedRef.current = true;

        const outcome  = rollOutcome();
        const level    = nodeLevelRef.current[activeNode];
        const base     = rollYield(level);
        let   amount   = 0;

        if      (outcome === 'normal') amount = base;
        else if (outcome === 'crit')   amount = base * 2;
        else if (outcome === 'omega')  amount = base * 15;

        if (outcome !== 'normal') {
          const nodeInfo = NODES.find(n => n.key === activeNode)!;
          const popup: GatherPopup = {
            id: ++popupId,
            type: outcome as 'fail' | 'crit' | 'omega',
            amount,
            nodeKey: activeNode,
            resource: nodeInfo.resource,
            color: nodeInfo.color,
          };
          setPopups(prev => [...prev, popup]);
          const dur = outcome === 'omega' ? 4000 : outcome === 'crit' ? 2500 : 1600;
          setTimeout(() => setPopups(prev => prev.filter(p => p.id !== popup.id)), dur);
        }

        dispatch({ type: 'COMPLETE_GATHER', payload: { amount, success: outcome !== 'fail' } });
      }
    }, 100);
    return () => clearInterval(id);
  }, [activeNode, gatherStart, dispatch]);

  // ── Auto-restart after gather completes ───────────────────────────────────
  useEffect(() => {
    const was = prevActiveRef.current;
    prevActiveRef.current = activeNode;
    if (was !== null && activeNode === null && autoNodeRef.current !== null) {
      const node = autoNodeRef.current;
      const t = setTimeout(() => {
        if (autoNodeRef.current !== null) {
          dispatch({ type: 'START_GATHER', payload: { node } });
        }
      }, 280);
      return () => clearTimeout(t);
    }
    return undefined;
  }, [activeNode, dispatch]);

  function startAuto(nodeKey: NodeKey) {
    setAutoNode(nodeKey);
    dispatch({ type: 'START_GATHER', payload: { node: nodeKey } });
  }

  function stopAuto() {
    setAutoNode(null);
  }

  const omegaPopup  = popups.find(p => p.type === 'omega') ?? null;
  const critPopups  = popups.filter(p => p.type === 'crit');

  return (
    <div
      className="combat-outer flex flex-col zone-meadow"
      style={{ minHeight: 0, position: 'relative', overflow: 'hidden' }}
    >

      {/* ═══════════════ OMEGA OVERLAY ═══════════════ */}
      <AnimatePresence>
        {omegaPopup && (
          <motion.div
            key={omegaPopup.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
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
              initial={{ scale: 0.5, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.8, opacity: 0 }}
              transition={{ type: 'spring', stiffness: 320, damping: 18 }}
              style={{
                display: 'flex', flexDirection: 'column', alignItems: 'center',
                gap: '10px', padding: '32px 48px', borderRadius: '24px',
                border: '2px solid rgba(251,191,36,0.85)',
                background: 'rgba(0,0,0,0.82)',
                animation: 'meadow-omega-glow 1.4s ease-in-out infinite',
              }}
            >
              {/* Rainbow title */}
              <div
                style={{
                  fontSize: '28px', fontWeight: 900,
                  textTransform: 'uppercase', letterSpacing: '0.18em',
                  background: 'linear-gradient(90deg,#fbbf24,#f59e0b,#fcd34d,#fb923c,#fde68a,#fbbf24)',
                  WebkitBackgroundClip: 'text', WebkitTextFillColor: 'transparent',
                  backgroundSize: '200% auto',
                  animation: 'meadow-rainbow 1.2s linear infinite',
                  filter: 'drop-shadow(0 0 10px rgba(251,191,36,0.7))',
                }}
              >
                ⚡ OMEGA LOAD ⚡
              </div>

              {/* Amount */}
              <div style={{
                fontSize: '56px', fontWeight: 900, lineHeight: 1,
                color: '#fcd34d', textShadow: '0 0 36px rgba(251,191,36,0.9)',
                fontVariantNumeric: 'tabular-nums',
              }}>
                +{omegaPopup.amount}
              </div>

              <div style={{
                fontSize: '18px', fontWeight: 800, color: '#fbbf24',
                textTransform: 'uppercase', letterSpacing: '0.2em',
              }}>
                {omegaPopup.resource}
              </div>

              <div style={{
                fontSize: '13px', fontWeight: 700, color: '#d97706',
                textTransform: 'uppercase', letterSpacing: '0.25em', marginTop: '2px',
              }}>
                ×15 Multiplier
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* ═══════════════ CRIT BANNERS ═══════════════ */}
      <div style={{
        position: 'absolute', left: 0, right: 0, top: '52px',
        zIndex: 30, display: 'flex', flexDirection: 'column',
        alignItems: 'center', gap: '6px', pointerEvents: 'none',
      }}>
        <AnimatePresence>
          {critPopups.map(p => (
            <motion.div
              key={p.id}
              initial={{ y: -24, opacity: 0, scale: 0.65 }}
              animate={{ y: 0,  opacity: 1, scale: 1 }}
              exit={{   y: -12, opacity: 0, scale: 0.9 }}
              transition={{ type: 'spring', stiffness: 420, damping: 20 }}
              style={{
                display: 'flex', alignItems: 'center', gap: '12px',
                padding: '10px 22px', borderRadius: '16px',
                background: 'rgba(0,18,8,0.97)',
                border: `2px solid ${p.color}`,
                boxShadow: `0 0 30px ${p.color}99, 0 0 60px ${p.color}44`,
              }}
            >
              <span style={{ fontSize: '22px' }}>✨</span>
              <div>
                <div style={{
                  fontSize: '12px', fontWeight: 900, textTransform: 'uppercase',
                  letterSpacing: '0.2em', color: p.color,
                }}>
                  Critical Gather!
                </div>
                <div style={{
                  fontSize: '26px', fontWeight: 900,
                  color: p.color, textShadow: `0 0 14px ${p.color}`,
                  fontVariantNumeric: 'tabular-nums', lineHeight: 1.1,
                }}>
                  +{p.amount} <span style={{ fontSize: '14px', fontWeight: 600 }}>{p.resource}</span>
                </div>
              </div>
              <div style={{
                fontSize: '18px', fontWeight: 900, color: '#fbbf24',
                textShadow: '0 0 10px rgba(251,191,36,0.7)', marginLeft: '4px',
              }}>
                ×2
              </div>
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {/* ── Zone header ── */}
      <div
        className="flex items-center gap-3 px-4 py-2 border-b"
        style={{ background: 'rgba(0,0,0,0.45)', borderColor: 'rgba(74,222,128,0.18)' }}
      >
        <span className="text-xl leading-none">🌿</span>
        <div>
          <div className="text-sm font-black uppercase tracking-widest" style={{ color: '#4ade80', textShadow: '0 0 12px rgba(74,222,128,0.6)' }}>
            Meadow
          </div>
          <div className="text-xs text-slate-300 uppercase tracking-wide flex items-center gap-1.5">
            Auto Gather · 10s
            {autoNode && (
              <span style={{ color: '#4ade80', fontWeight: 700 }}>· AUTO ON</span>
            )}
          </div>
        </div>
        <div className="ml-auto flex gap-3 text-xs text-slate-200 font-semibold">
          <span>🌲 {fmtRes(resources.forest)}</span>
          <span>⛰️ {fmtRes(resources.mountain)}</span>
          <span>🪨 {fmtRes(resources.quarry)}</span>
          <span>🐟 {fmtRes(resources.fishing)}</span>
        </div>
      </div>

      {/* ── Node cards ── */}
      <div className="flex-1 grid grid-cols-2 gap-3 p-3 content-start overflow-y-auto">
        {NODES.map(node => {
          const level      = nodeLevel[node.key];
          const xp         = nodeXp[node.key];
          const xpRequired = Math.floor(41 * Math.pow(2, level - 1));
          const res        = resources[node.key];
          const isActive   = activeNode === node.key;
          const isAutoThis = autoNode === node.key;
          const isOther    = (!isActive && activeNode !== null) || (!isAutoThis && autoNode !== null);
          const elapsed    = isActive && gatherStart !== null ? Math.min(now - gatherStart, GATHER_MS) : 0;
          const pct        = isActive ? (elapsed / GATHER_MS) * 100 : 0;
          const secsLeft   = isActive ? Math.max(0, Math.ceil((GATHER_MS - elapsed) / 1000)) : 0;
          const xpPct      = Math.min(100, (xp / xpRequired) * 100);
          const minYield   = level;
          const maxYield   = level % 2 === 0 ? Math.floor(level * 2.5) : level * 2 + 1;
          const isPending  = isAutoThis && !isActive;
          const failPopup  = popups.find(p => p.type === 'fail' && p.nodeKey === node.key);

          return (
            <div
              key={node.key}
              className="rounded-2xl flex flex-col gap-2 p-3"
              style={{
                position: 'relative',
                background: (isActive || isPending)
                  ? 'rgba(0,18,8,0.85)'
                  : isOther ? 'rgba(0,10,5,0.35)' : 'rgba(0,14,6,0.55)',
                border: `1px solid ${(isActive || isPending) ? node.border : isOther ? 'rgba(71,85,105,0.2)' : 'rgba(255,255,255,0.09)'}`,
                boxShadow: isActive ? `0 0 24px ${node.glow}` : isAutoThis ? `0 0 14px ${node.glow}55` : 'none',
                opacity: isOther ? 0.45 : 1,
                transition: 'border-color 0.3s, box-shadow 0.3s, opacity 0.3s',
              }}
            >
              {/* Fail pop-up — floats above the gather button, doesn't overlap other content */}
              <AnimatePresence>
                {failPopup && (
                  <motion.div
                    key={failPopup.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 0.2 }}
                    style={{
                      position: 'absolute', left: '8px', right: '8px', bottom: '8px',
                      textAlign: 'center', fontSize: '12px', fontWeight: 700,
                      padding: '6px 0', borderRadius: '10px',
                      background: 'rgba(120,0,0,0.92)', color: '#fca5a5',
                      border: '1px solid rgba(239,68,68,0.5)',
                      zIndex: 5,
                    }}
                  >
                    💨 Gather failed…
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Header row: emoji · label+yield · [AUTO badge] · Lv badge */}
              <div className="flex items-center gap-2">
                <span className="text-2xl leading-none select-none flex-shrink-0">{node.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-black text-sm leading-tight truncate" style={{ color: isOther ? '#475569' : node.color }}>
                    {node.label} Node
                  </div>
                  <div className="text-xs font-medium" style={{ color: isOther ? '#475569' : 'rgba(203,213,225,0.85)' }}>
                    +{node.resource} · {minYield}–{maxYield}/gather
                  </div>
                </div>
                {/* AUTO badge inline — no absolute positioning */}
                {isAutoThis && (
                  <span
                    className="flex-shrink-0 text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded-full"
                    style={{
                      background: 'rgba(74,222,128,0.18)', color: '#4ade80',
                      border: '1px solid rgba(74,222,128,0.45)',
                    }}
                  >
                    AUTO
                  </span>
                )}
                {/* Level badge */}
                <div
                  className="text-xs font-black px-2 py-0.5 rounded-full border flex-shrink-0"
                  style={{
                    borderColor: isOther ? 'rgba(71,85,105,0.4)' : node.border,
                    color: isOther ? '#475569' : node.color,
                    background: 'rgba(0,0,0,0.5)',
                  }}
                >
                  Lv {level}
                </div>
              </div>

              {/* Resource count */}
              <div
                className="text-lg font-black leading-none tabular-nums"
                style={{ color: isOther ? '#334155' : node.color }}
              >
                {fmtRes(res)} <span className="text-xs font-semibold opacity-80">{node.resource}</span>
              </div>

              {/* XP bar */}
              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1 font-medium">
                  <span>Node XP</span>
                  <span className="tabular-nums">{xp} / {xpRequired}</span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.5)' }}>
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${xpPct}%`,
                      background: isOther ? 'rgba(71,85,105,0.4)' : `linear-gradient(90deg,${node.color}66,${node.color})`,
                      transition: 'width 0.4s ease',
                    }}
                  />
                </div>
              </div>

              {/* Gather control */}
              {isActive ? (
                <div className="flex flex-col gap-1.5">
                  {/* Progress bar */}
                  <div className="h-3 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.55)' }}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        background: `linear-gradient(90deg,${node.color}55,${node.color})`,
                        boxShadow: `0 0 8px ${node.glow}`,
                        transition: 'none',
                      }}
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 text-xs font-bold text-center" style={{ color: node.color }}>
                      ⛏ Gathering… {secsLeft}s{isAutoThis ? ' · Auto' : ''}
                    </div>
                    {isAutoThis && (
                      <button
                        onClick={stopAuto}
                        className="flex-shrink-0 text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded-lg transition-all active:scale-95"
                        style={{
                          background: 'rgba(100,0,0,0.55)',
                          border: '1px solid rgba(239,68,68,0.45)',
                          color: '#fca5a5',
                        }}
                      >
                        ◼ Stop
                      </button>
                    )}
                  </div>
                </div>
              ) : isPending ? (
                /* Between auto-gathers */
                <div className="flex items-center gap-2">
                  <div className="flex-1 text-xs font-bold text-center" style={{ color: node.color, opacity: 0.7 }}>
                    ↺ Restarting…
                  </div>
                  <button
                    onClick={stopAuto}
                    className="flex-shrink-0 text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded-lg transition-all active:scale-95"
                    style={{
                      background: 'rgba(100,0,0,0.55)',
                      border: '1px solid rgba(239,68,68,0.45)',
                      color: '#fca5a5',
                    }}
                  >
                    ◼ Stop
                  </button>
                </div>
              ) : (
                <button
                  disabled={isOther}
                  onClick={() => startAuto(node.key)}
                  className="py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-200 active:scale-95 disabled:opacity-25 disabled:cursor-not-allowed"
                  style={{
                    background: isOther ? 'rgba(0,0,0,0.2)' : 'rgba(0,20,8,0.65)',
                    border: `1px solid ${isOther ? 'rgba(71,85,105,0.2)' : node.border}`,
                    color: isOther ? '#475569' : node.color,
                    boxShadow: isOther ? 'none' : `0 0 14px ${node.glow}`,
                  }}
                >
                  ⚡ Auto Gather
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Footer ── */}
      <div
        className="px-4 py-2 border-t text-xs text-slate-300 text-center font-medium"
        style={{ borderColor: 'rgba(74,222,128,0.1)', background: 'rgba(0,0,0,0.3)' }}
      >
        1% fail · 5% crit ×2 · 0.1% OMEGA ×15 · Gather materials to unlock Sky Fortress gates
      </div>

    </div>
  );
}
