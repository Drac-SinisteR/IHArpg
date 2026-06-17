import { useEffect } from 'react';
import { useGame } from '@/game/GameContext';
import type { FloatingNumber } from '@/game/types';

function FloatingNumberItem({ num, onDone }: { num: FloatingNumber; onDone: (id: number) => void }) {
  useEffect(() => {
    const t = setTimeout(() => onDone(num.id), 1200);
    return () => clearTimeout(t);
  }, [num.id, onDone]);

  const color = num.isPlayer
    ? num.isCrit ? 'text-red-300' : 'text-red-400'
    : num.isCrit ? 'text-yellow-200' : 'text-amber-400';

  const size = num.isCrit ? 'text-3xl' : 'text-xl';

  return (
    <div
      className={`float-number absolute ${color} ${size} drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]`}
      style={{ left: `${num.x}%`, bottom: '60%', zIndex: 50 }}
    >
      {num.isCrit ? `✦ ${num.value}!` : `-${num.value}`}
    </div>
  );
}

export function FloatingNumbers({ isPlayer }: { isPlayer: boolean }) {
  const { state, dispatch } = useGame();
  const nums = state.floatingNumbers.filter(n => n.isPlayer === isPlayer);

  return (
    <div className="absolute inset-0 overflow-visible pointer-events-none">
      {nums.map(n => (
        <FloatingNumberItem
          key={n.id}
          num={n}
          onDone={(id) => dispatch({ type: 'DISMISS_FLOAT', payload: { id } })}
        />
      ))}
    </div>
  );
}
