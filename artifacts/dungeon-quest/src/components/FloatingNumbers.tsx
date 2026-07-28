import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '@/game/useGame';
import type { FloatingNumber } from '@/game/types';

function fmtDmg(n: number): string {
  const v = Math.round(n);
  if (v >= 1_000_000_000) return (v / 1_000_000_000).toFixed(3).replace(/\.?0+$/, '') + 'B';
  if (v >= 1_000_000)     return (v / 1_000_000).toFixed(3).replace(/\.?0+$/, '') + 'M';
  if (v >= 10_000)        return (v / 1_000).toFixed(3).replace(/\.?0+$/, '') + 'K';
  return v.toLocaleString('en-US');
}

/* ── Inline variant — anchored to the parent's coordinate space ── */
function InlineItem({ num, onDone }: { num: FloatingNumber; onDone: (id: number) => void }) {
  useEffect(() => {
    const t = setTimeout(() => onDone(num.id), num.isCrit ? 1600 : 1200);
    return () => clearTimeout(t);
  }, [num.id, onDone]);

  // Slight random horizontal spread so rapid hits don't perfectly overlap
  const jitter = ((num.x - 50) / 50) * 18; // –18 … +18 px

  if (num.isCrit) {
    const color = num.isPlayer ? 'text-red-200' : 'text-yellow-200';
    return (
      // Outer div: centers horizontally; inner div: runs the Y animation
      <div
        className="absolute pointer-events-none select-none"
        style={{ left: `calc(50% + ${jitter}px)`, top: '38%', zIndex: 20 }}
      >
        <div style={{ transform: 'translateX(-50%)' }}>
          <div className={`float-number-crit ${color}`}>
            <div className="flex flex-col items-center gap-0.5">
              <span
                className="text-4xl font-black tracking-tight"
                style={{
                  textShadow: num.isPlayer
                    ? '0 0 12px rgba(248,113,113,0.9), 0 0 24px rgba(239,68,68,0.6), 0 2px 4px rgba(0,0,0,1)'
                    : '0 0 12px rgba(253,224,71,0.9), 0 0 24px rgba(234,179,8,0.6), 0 2px 4px rgba(0,0,0,1)',
                }}
              >
                {fmtDmg(num.value)}
              </span>
              <span
                className="text-[12px] font-black uppercase tracking-widest px-2 py-0.5 rounded"
                style={{
                  background: num.isPlayer ? 'rgba(239,68,68,0.3)' : 'rgba(234,179,8,0.3)',
                  border: `1px solid ${num.isPlayer ? 'rgba(239,68,68,0.6)' : 'rgba(234,179,8,0.6)'}`,
                  textShadow: '0 1px 2px rgba(0,0,0,0.8)',
                }}
              >
                ✦ CRITICAL ✦
              </span>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const color = num.isPlayer ? 'text-red-400' : 'text-amber-400';
  return (
    <div
      className="absolute pointer-events-none select-none"
      style={{ left: `calc(50% + ${jitter}px)`, top: '44%', zIndex: 20 }}
    >
      <div style={{ transform: 'translateX(-50%)' }}>
        <div className={`float-number ${color} text-xl drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]`}>
          -{fmtDmg(num.value)}
        </div>
      </div>
    </div>
  );
}

/* ── Portal variant — fixed to the viewport (used for player numbers) ── */
function PortalItem({ num, onDone }: { num: FloatingNumber; onDone: (id: number) => void }) {
  useEffect(() => {
    const t = setTimeout(() => onDone(num.id), num.isCrit ? 1600 : 1200);
    return () => clearTimeout(t);
  }, [num.id, onDone]);

  const viewportX = num.isPlayer
    ? 5  + (num.x - 30) * 0.5   // 30→5%,  70→25%
    : 65 + (num.x - 30) * 0.5;  // 30→65%, 70→85%

  if (num.isCrit) {
    const color = num.isPlayer ? 'text-red-200' : 'text-yellow-200';
    return (
      <div
        className={`float-number-crit absolute pointer-events-none select-none ${color}`}
        style={{ left: `${viewportX}%`, bottom: '55%' }}
      >
        <div className="flex flex-col items-center gap-0.5">
          <span
            className="text-4xl font-black tracking-tight"
            style={{
              textShadow: num.isPlayer
                ? '0 0 12px rgba(248,113,113,0.9), 0 0 24px rgba(239,68,68,0.6), 0 2px 4px rgba(0,0,0,1)'
                : '0 0 12px rgba(253,224,71,0.9), 0 0 24px rgba(234,179,8,0.6), 0 2px 4px rgba(0,0,0,1)',
            }}
          >
            {fmtDmg(num.value)}
          </span>
          <span
            className="text-[12px] font-black uppercase tracking-widest px-2 py-0.5 rounded"
            style={{
              background: num.isPlayer ? 'rgba(239,68,68,0.3)' : 'rgba(234,179,8,0.3)',
              border: `1px solid ${num.isPlayer ? 'rgba(239,68,68,0.6)' : 'rgba(234,179,8,0.6)'}`,
              textShadow: '0 1px 2px rgba(0,0,0,0.8)',
            }}
          >
            ✦ CRITICAL ✦
          </span>
        </div>
      </div>
    );
  }

  const color = num.isPlayer ? 'text-red-400' : 'text-amber-400';
  return (
    <div
      className={`float-number absolute ${color} text-xl drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)] pointer-events-none select-none`}
      style={{ left: `${viewportX}%`, bottom: '60%' }}
    >
      -{fmtDmg(num.value)}
    </div>
  );
}

/* ── Public component ─────────────────────────────────────────── */
export function FloatingNumbers({ isPlayer, usePortal = true }: { isPlayer: boolean; usePortal?: boolean }) {
  const { state, dispatch } = useGame();
  const nums = state.floatingNumbers.filter(n => n.isPlayer === isPlayer);

  if (nums.length === 0) return null;

  const onDone = (id: number) => dispatch({ type: 'DISMISS_FLOAT', payload: { id } });

  if (!usePortal) {
    // Inline: absolutely positioned within the nearest `position: relative` ancestor
    return (
      <div className="absolute inset-0 pointer-events-none" style={{ overflow: 'visible', zIndex: 10 }}>
        {nums.map(n => <InlineItem key={n.id} num={n} onDone={onDone} />)}
      </div>
    );
  }

  return createPortal(
    <div className="fixed inset-0 pointer-events-none overflow-visible" style={{ zIndex: 9999 }}>
      {nums.map(n => <PortalItem key={n.id} num={n} onDone={onDone} />)}
    </div>,
    document.body
  );
}
