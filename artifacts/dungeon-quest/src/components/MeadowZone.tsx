import { useState, useEffect, useRef } from 'react';
import { useGame } from '@/game/useGame';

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

function rollOutcome(): Outcome {
  const r = Math.random();
  if (r < 0.001) return 'omega';
  if (r < 0.051) return 'crit';
  if (r < 0.061) return 'fail';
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

export function MeadowZone() {
  const { state, dispatch } = useGame();
  const [now, setNow]           = useState(Date.now);
  const [autoNode, setAutoNode] = useState<NodeKey | null>(null);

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

  nodeLevelRef.current  = nodeLevel;
  rushUntilRef.current  = state.meadowRushUntil ?? 0;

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

        dispatch({ type: 'COMPLETE_GATHER', payload: { amount, success: outcome !== 'fail' } });
      }
    }, 100);
    return () => clearInterval(id);
  }, [activeNode, gatherStart, dispatch]);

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

  return (
    <div className="combat-outer flex flex-col zone-meadow" style={{ minHeight: 0, position: 'relative', overflow: 'hidden' }}>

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
          const rushActive  = (state.meadowRushUntil ?? 0) > now;
          const curGatherMs = rushActive ? GATHER_MS_RUSH : GATHER_MS_NORMAL;
          const elapsed    = isActive && gatherStart !== null ? Math.min(now - gatherStart, curGatherMs) : 0;
          const pct        = isActive ? (elapsed / curGatherMs) * 100 : 0;
          const secsLeft   = isActive ? Math.max(0, Math.ceil((curGatherMs - elapsed) / 1000)) : 0;
          const xpPct      = Math.min(100, (xp / xpRequired) * 100);
          const minYield   = level;
          const maxYield   = level % 2 === 0 ? Math.floor(level * 2.5) : level * 2 + 1;
          const isPending  = isAutoThis && !isActive;

          return (
            <div
              key={node.key}
              className="rounded-2xl flex flex-col gap-2 p-3"
              style={{
                position: 'relative',
                background: (isActive || isPending) ? 'rgba(0,18,8,0.85)' : isOther ? 'rgba(0,10,5,0.35)' : 'rgba(0,14,6,0.55)',
                border: `1px solid ${(isActive || isPending) ? node.border : isOther ? 'rgba(71,85,105,0.2)' : 'rgba(255,255,255,0.09)'}`,
                boxShadow: isActive ? `0 0 24px ${node.glow}` : isAutoThis ? `0 0 14px ${node.glow}55` : 'none',
                opacity: isOther ? 0.45 : 1,
                transition: 'border-color 0.3s, box-shadow 0.3s, opacity 0.3s',
                overflow: 'visible',
              }}
            >
              {/* Header row */}
              <div className="flex items-center gap-2">
                <span className="text-2xl leading-none select-none flex-shrink-0">{node.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-black text-sm leading-tight truncate" style={{ color: isOther ? '#64748b' : node.color }}>
                    {node.label} Node
                  </div>
                  <div className="text-xs font-medium" style={{ color: isOther ? '#64748b' : 'rgba(203,213,225,0.85)' }}>
                    +{node.resource} · {minYield}–{maxYield}/gather
                  </div>
                </div>
                {isAutoThis && (
                  <span className="flex-shrink-0 text-xs font-black uppercase tracking-wider px-2 py-0.5 rounded-full"
                    style={{ background: 'rgba(74,222,128,0.18)', color: '#4ade80', border: '1px solid rgba(74,222,128,0.45)' }}>
                    AUTO
                  </span>
                )}
                <div className="text-xs font-black px-2 py-0.5 rounded-full border flex-shrink-0"
                  style={{ borderColor: isOther ? 'rgba(71,85,105,0.4)' : node.border, color: isOther ? '#64748b' : node.color, background: 'rgba(0,0,0,0.5)' }}>
                  Lv {level}
                </div>
              </div>

              {/* Resource count */}
              <div className="text-lg font-black leading-none tabular-nums" style={{ color: isOther ? '#64748b' : node.color }}>
                {fmtRes(res)} <span className="text-xs font-semibold opacity-80">{node.resource}</span>
              </div>

              {/* XP bar */}
              <div>
                <div className="flex justify-between text-xs text-slate-300 mb-1 font-medium">
                  <span>Node XP</span>
                  <span className="tabular-nums">{xp} / {xpRequired}</span>
                </div>
                <div className="h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.5)' }}>
                  <div className="h-full rounded-full" style={{
                    width: `${xpPct}%`,
                    background: isOther ? 'rgba(71,85,105,0.4)' : `linear-gradient(90deg,${node.color}66,${node.color})`,
                    transition: 'width 0.4s ease',
                  }} />
                </div>
              </div>

              {/* Gather control — fixed height so card never resizes between states */}
              <div style={{ minHeight: '52px', display: 'flex', flexDirection: 'column', justifyContent: 'center' }}>
              {isActive ? (
                <div className="flex flex-col gap-1.5">
                  <div className="h-3 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.55)' }}>
                    <div className="h-full rounded-full" style={{
                      width: `${pct}%`,
                      background: `linear-gradient(90deg,${node.color}55,${node.color})`,
                      boxShadow: `0 0 8px ${node.glow}`,
                      transition: 'none',
                    }} />
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 text-xs font-bold text-center" style={{ color: node.color }}>
                      ⛏ Gathering… {secsLeft}s{isAutoThis ? ' · Auto' : ''}
                    </div>
                    {isAutoThis && (
                      <button onClick={stopAuto}
                        className="flex-shrink-0 text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded-lg transition-all active:scale-95"
                        style={{ background: 'rgba(100,0,0,0.55)', border: '1px solid rgba(239,68,68,0.45)', color: '#fca5a5' }}>
                        ◼ Stop
                      </button>
                    )}
                  </div>
                </div>
              ) : isPending ? (
                <div className="flex items-center gap-2">
                  <div className="flex-1 text-xs font-bold text-center" style={{ color: node.color, opacity: 0.7 }}>↺ Restarting…</div>
                  <button onClick={stopAuto}
                    className="flex-shrink-0 text-xs font-black uppercase tracking-wider px-2.5 py-1 rounded-lg transition-all active:scale-95"
                    style={{ background: 'rgba(100,0,0,0.55)', border: '1px solid rgba(239,68,68,0.45)', color: '#fca5a5' }}>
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
                    color: isOther ? '#64748b' : node.color,
                    boxShadow: isOther ? 'none' : `0 0 14px ${node.glow}`,
                  }}
                >
                  ⚡ Auto Gather
                </button>
              )}
              </div>
            </div>
          );
        })}
      </div>


    </div>
  );
}
