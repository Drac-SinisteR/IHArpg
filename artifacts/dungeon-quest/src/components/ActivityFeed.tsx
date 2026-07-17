import { useRef, useEffect } from 'react';
import { useGame } from '@/game/useGame';
import type { CombatLogEntry } from '@/game/types';

const ACTIVITY_TYPES: CombatLogEntry['type'][] = ['enemy-death', 'level-up', 'zone', 'system', 'player-death'];

function entryIsActivity(entry: CombatLogEntry) {
  return ACTIVITY_TYPES.includes(entry.type);
}

const ICON_MAP: Record<CombatLogEntry['type'], string> = {
  'enemy-death':   '⚔',
  'level-up':      '⬆',
  'zone':          '🗺',
  'system':        '📜',
  'player-death':  '💀',
  'player-hit':    '⚔',
  'enemy-hit':     '🩸',
  'heal':          '💊',
  'dodge':         '💨',
};

const COLOR_MAP: Record<CombatLogEntry['type'], string> = {
  'enemy-death':   'text-emerald-300',
  'level-up':      'text-yellow-300 font-bold',
  'zone':          'text-cyan-300',
  'system':        'text-slate-300 italic',
  'player-death':  'text-red-300 font-bold',
  'player-hit':    'text-amber-300',
  'enemy-hit':     'text-red-300',
  'heal':          'text-emerald-200',
  'dodge':         'text-cyan-200',
};

export function ActivityFeed() {
  const { state } = useGame();
  const feedRef = useRef<HTMLDivElement>(null);

  const activities = state.combatLog.filter(entryIsActivity).slice(0, 12);

  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = 0;
  }, [activities.length]);

  return (
    <div className="flex flex-col h-full">
      <div
        className="px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] border-b flex items-center gap-1.5"
        style={{ borderColor: 'rgba(255,255,255,0.08)', color: '#94a3b8' }}
      >
        <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.8)] animate-pulse" />
        Activity Feed
      </div>
      <div
        ref={feedRef}
        className="flex-1 overflow-y-auto px-3 py-1 space-y-1"
        style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.1) transparent' }}
      >
        {activities.length === 0 ? (
          <div className="text-xs text-slate-600 italic py-2">No activity yet…</div>
        ) : (
          activities.map((entry, i) => (
            <div
              key={entry.id}
              className={`flex items-start gap-1.5 text-xs leading-relaxed ${COLOR_MAP[entry.type] ?? 'text-slate-300'}`}
              style={{ opacity: i === 0 ? 1 : i < 4 ? 0.9 : 0.7 }}
            >
              <span className="flex-shrink-0 mt-0.5">{ICON_MAP[entry.type]}</span>
              <span className="flex-1 min-w-0 break-words">{entry.text}</span>
            </div>
          ))
        )}
      </div>
    </div>
  );
}

export function RecentCombatLog() {
  const { state } = useGame();
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = 0;
  }, [state.combatLog.length]);

  const recent = state.combatLog.slice(0, 20);

  return (
    <div className="flex flex-col h-full">
      <div
        className="px-3 py-1.5 text-[10px] font-black uppercase tracking-[0.2em] border-b flex items-center gap-1.5"
        style={{ borderColor: 'rgba(255,255,255,0.08)', color: '#94a3b8' }}
      >
        <span className="text-red-400">⚔</span>
        Combat Log
      </div>
      <div
        ref={logRef}
        className="flex-1 overflow-y-auto px-3 py-1 space-y-0.5"
        style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.1) transparent' }}
      >
        {recent.map((entry, i) => {
          const color = COLOR_MAP[entry.type] ?? 'text-slate-300';
          return (
            <div
              key={entry.id}
              className={`text-xs leading-relaxed ${color}`}
              style={{ opacity: i === 0 ? 1 : i < 5 ? 0.9 : 0.75 }}
            >
              <span className="mr-1">{ICON_MAP[entry.type]}</span>
              {entry.text}
            </div>
          );
        })}
      </div>
    </div>
  );
}
