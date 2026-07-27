import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { useGame } from '@/game/useGame';
import type { FloatingNumber } from '@/game/types';

function FloatingNumberItem({ num, onDone }: { num: FloatingNumber; onDone: (id: number) => void }) {
  useEffect(() => {
    const t = setTimeout(() => onDone(num.id), num.isCrit ? 1600 : 1200);
    return () => clearTimeout(t);
  }, [num.id, onDone]);

  // Map x (30-70%) to left/right side of viewport
  // isPlayer → left strip (5-25%), enemy → right strip (65-85%)
  const viewportX = num.isPlayer
    ? 5 + (num.x - 30) * 0.5    // 30→5%, 70→25%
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
            {num.value}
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
      -{num.value}
    </div>
  );
}

export function FloatingNumbers({ isPlayer }: { isPlayer: boolean }) {
  const { state, dispatch } = useGame();
  const nums = state.floatingNumbers.filter(n => n.isPlayer === isPlayer);

  if (nums.length === 0) return null;

  return createPortal(
    <div
      className="fixed inset-0 pointer-events-none overflow-visible"
      style={{ zIndex: 9999 }}
    >
      {nums.map(n => (
        <FloatingNumberItem
          key={n.id}
          num={n}
          onDone={(id) => dispatch({ type: 'DISMISS_FLOAT', payload: { id } })}
        />
      ))}
    </div>,
    document.body
  );
}
