import { useState, useEffect } from 'react';
import { useGame } from '@/game/useGame';

const GATHER_MS = 10_000;

const NODES = [
  { key: 'forest'   as const, label: 'Forest',   resource: 'Lumber', emoji: '🌲', color: '#4ade80', border: 'rgba(74,222,128,0.55)',  glow: 'rgba(74,222,128,0.35)'  },
  { key: 'mountain' as const, label: 'Mountain', resource: 'Ore',    emoji: '⛰️', color: '#94a3b8', border: 'rgba(148,163,184,0.55)', glow: 'rgba(148,163,184,0.3)'  },
  { key: 'quarry'   as const, label: 'Quarry',   resource: 'Stone',  emoji: '🪨', color: '#fb923c', border: 'rgba(251,146,60,0.55)',  glow: 'rgba(251,146,60,0.35)'  },
  { key: 'fishing'  as const, label: 'Fishing',  resource: 'Fish',   emoji: '🐟', color: '#38bdf8', border: 'rgba(56,189,248,0.55)',  glow: 'rgba(56,189,248,0.35)'  },
] as const;

type NodeKey = typeof NODES[number]['key'];

function fmtRes(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(2)}M`;
  if (n >= 1_000)     return `${(n / 1_000).toFixed(1)}K`;
  return String(n);
}

export function MeadowZone() {
  const { state, dispatch } = useGame();
  const [now, setNow] = useState(Date.now);

  const activeNode   = (state.meadowActiveNode  ?? null) as NodeKey | null;
  const gatherStart  = state.meadowGatherStart  ?? null;
  const nodeLevel    = { forest: 1, mountain: 1, quarry: 1, fishing: 1, ...(state.meadowNodeLevel  ?? {}) };
  const nodeXp       = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowNodeXp    ?? {}) };
  const resources    = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };

  useEffect(() => {
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (activeNode && gatherStart !== null && t - gatherStart >= GATHER_MS) {
        dispatch({ type: 'COMPLETE_GATHER' });
      }
    }, 100);
    return () => clearInterval(id);
  }, [activeNode, gatherStart, dispatch]);

  return (
    <div className="combat-outer flex flex-col zone-meadow" style={{ minHeight: 0 }}>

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
          <div className="text-[10px] text-slate-500 uppercase tracking-wide">Gathering Zone · 10s per gather</div>
        </div>
        <div className="ml-auto flex gap-4 text-[11px] text-slate-500">
          <span>🌲 {fmtRes(resources.forest)}</span>
          <span>⛰️ {fmtRes(resources.mountain)}</span>
          <span>🪨 {fmtRes(resources.quarry)}</span>
          <span>🐟 {fmtRes(resources.fishing)}</span>
        </div>
      </div>

      {/* ── Node cards ── */}
      <div className="flex-1 grid grid-cols-2 gap-3 p-4 content-start">
        {NODES.map(node => {
          const level      = nodeLevel[node.key];
          const xp         = nodeXp[node.key];
          const xpRequired = Math.floor(41 * Math.pow(2, level - 1));
          const res        = resources[node.key];
          const isActive   = activeNode === node.key;
          const isOther    = activeNode !== null && !isActive;
          const elapsed    = isActive && gatherStart !== null ? Math.min(now - gatherStart, GATHER_MS) : 0;
          const pct        = isActive ? (elapsed / GATHER_MS) * 100 : 0;
          const secsLeft   = isActive ? Math.max(0, Math.ceil((GATHER_MS - elapsed) / 1000)) : 0;
          const xpPct      = Math.min(100, (xp / xpRequired) * 100);

          const minYield = level;
          const maxYield = level % 2 === 0 ? Math.floor(level * 2.5) : level * 2 + 1;

          return (
            <div
              key={node.key}
              className="rounded-2xl flex flex-col gap-2.5 p-4"
              style={{
                background: isActive
                  ? 'rgba(0,18,8,0.8)'
                  : isOther
                  ? 'rgba(0,10,5,0.35)'
                  : 'rgba(0,14,6,0.55)',
                border: `1px solid ${isActive ? node.border : isOther ? 'rgba(71,85,105,0.25)' : 'rgba(255,255,255,0.1)'}`,
                boxShadow: isActive ? `0 0 24px ${node.glow}` : 'none',
                transition: 'border-color 0.3s, box-shadow 0.3s',
              }}
            >
              {/* Header row */}
              <div className="flex items-center gap-2.5">
                <span className="text-3xl leading-none select-none">{node.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="font-black text-sm leading-tight" style={{ color: isOther ? '#475569' : node.color }}>
                    {node.label} Node
                  </div>
                  <div className="text-[10px] text-slate-500">+{node.resource} · {minYield}–{maxYield} per gather</div>
                </div>
                <div
                  className="text-[10px] font-black px-2 py-0.5 rounded-full border flex-shrink-0"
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
                {fmtRes(res)} <span className="text-xs font-semibold opacity-70">{node.resource}</span>
              </div>

              {/* XP bar */}
              <div>
                <div className="flex justify-between text-[9px] text-slate-600 mb-1">
                  <span>Node XP</span>
                  <span>{xp} / {xpRequired}</span>
                </div>
                <div className="h-1 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.5)' }}>
                  <div
                    className="h-full rounded-full"
                    style={{
                      width: `${xpPct}%`,
                      background: isOther
                        ? 'rgba(71,85,105,0.4)'
                        : `linear-gradient(90deg, ${node.color}66, ${node.color})`,
                      transition: 'width 0.4s ease',
                    }}
                  />
                </div>
              </div>

              {/* Gather button / progress */}
              {isActive ? (
                <div className="flex flex-col gap-1.5">
                  <div className="h-3 rounded-full overflow-hidden" style={{ background: 'rgba(0,0,0,0.55)' }}>
                    <div
                      className="h-full rounded-full"
                      style={{
                        width: `${pct}%`,
                        background: `linear-gradient(90deg, ${node.color}55, ${node.color})`,
                        boxShadow: `0 0 8px ${node.glow}`,
                        transition: 'none',
                      }}
                    />
                  </div>
                  <div className="text-xs font-bold text-center" style={{ color: node.color }}>
                    ⛏ Gathering… {secsLeft}s
                  </div>
                </div>
              ) : (
                <button
                  disabled={isOther}
                  onClick={() => dispatch({ type: 'START_GATHER', payload: { node: node.key } })}
                  className="py-2 rounded-xl text-xs font-black uppercase tracking-widest transition-all duration-200 active:scale-95 disabled:opacity-25 disabled:cursor-not-allowed"
                  style={{
                    background: isOther
                      ? 'rgba(0,0,0,0.2)'
                      : `rgba(0,20,8,0.6)`,
                    border: `1px solid ${isOther ? 'rgba(71,85,105,0.2)' : node.border}`,
                    color: isOther ? '#475569' : node.color,
                    boxShadow: isOther ? 'none' : `0 0 12px ${node.glow}`,
                  }}
                >
                  ⛏ Gather
                </button>
              )}
            </div>
          );
        })}
      </div>

      {/* ── Tip footer ── */}
      <div
        className="px-4 py-2 border-t text-[10px] text-slate-600 text-center"
        style={{ borderColor: 'rgba(74,222,128,0.1)', background: 'rgba(0,0,0,0.3)' }}
      >
        Gather materials here to unlock the gates in the 🏰 Sky Fortress tab
      </div>

    </div>
  );
}
