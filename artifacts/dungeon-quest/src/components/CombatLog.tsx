import { useEffect, useRef } from 'react';
import { useGame } from '@/game/GameContext';
import type { CombatLogEntry } from '@/game/types';

const TYPE_COLORS: Record<CombatLogEntry['type'], string> = {
  'player-hit': 'text-amber-300',
  'enemy-hit': 'text-red-300',
  'player-death': 'text-red-200 font-bold',
  'enemy-death': 'text-emerald-300 font-bold',
  'level-up': 'text-yellow-200 font-bold',
  'zone': 'text-cyan-300 font-bold',
  'system': 'text-slate-300 italic',
  'heal': 'text-emerald-200',
  'dodge': 'text-cyan-200 italic',
};

const TYPE_ICONS: Record<CombatLogEntry['type'], string> = {
  'player-hit': '⚔️',
  'enemy-hit': '🩸',
  'player-death': '💀',
  'enemy-death': '✨',
  'level-up': '⬆️',
  'zone': '🗺️',
  'system': '📜',
  'heal': '💊',
  'dodge': '💨',
};

export function CombatLog() {
  const { state } = useGame();
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logRef.current) {
      logRef.current.scrollTop = 0;
    }
  }, [state.combatLog.length]);

  return (
    <div className="flex flex-col h-full">
      <div className="text-xs font-bold text-slate-200 uppercase tracking-widest mb-2 px-2 border-b border-border pb-1">
        Combat Log
      </div>
      <div
        ref={logRef}
        className="combat-log flex-1 overflow-y-auto space-y-1 pr-1"
        style={{ maxHeight: '220px' }}
      >
        {state.combatLog.map((entry, i) => (
          <div
            key={entry.id}
            className={`text-xs leading-relaxed px-2 py-0.5 rounded transition-opacity ${TYPE_COLORS[entry.type] ?? 'text-slate-200'} ${i === 0 ? 'opacity-100' : i < 5 ? 'opacity-90' : 'opacity-70'}`}
          >
            <span className="mr-1.5">{TYPE_ICONS[entry.type]}</span>
            {entry.text}
          </div>
        ))}
      </div>
    </div>
  );
}
