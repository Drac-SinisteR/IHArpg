import { useRef, useEffect, useState } from 'react';
import { useGame } from '@/game/useGame';
import type { CombatLogEntry } from '@/game/types';

const ACTIVITY_TYPES: CombatLogEntry['type'][] = ['enemy-death', 'level-up', 'zone', 'system', 'player-death'];

function entryIsActivity(entry: CombatLogEntry) {
  return ACTIVITY_TYPES.includes(entry.type);
}

const ICON_MAP: Record<CombatLogEntry['type'], string> = {
  'enemy-death':  '⚔',
  'level-up':     '⬆',
  'zone':         '🗺',
  'system':       '📋',
  'player-death': '💀',
  'player-hit':   '⚔',
  'enemy-hit':    '🩸',
  'heal':         '💊',
  'dodge':        '💨',
};

const COLOR_MAP: Record<CombatLogEntry['type'], string> = {
  'enemy-death':  '#94a3b8',
  'level-up':     '#facc15',
  'zone':         '#67e8f9',
  'system':       '#94a3b8',
  'player-death': '#f87171',
  'player-hit':   '#94a3b8',
  'enemy-hit':    '#f87171',
  'heal':         '#86efac',
  'dodge':        '#67e8f9',
};

function useRelativeTime() {
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick(t => t + 1), 30000);
    return () => clearInterval(id);
  }, []);
}

function timeAgo(ts: number): string {
  const diff = Math.floor((Date.now() - ts) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

function SectionHeader({ label }: { label: string }) {
  return (
    <div
      className="px-3 py-2 text-[10px] font-semibold uppercase tracking-widest border-b flex-shrink-0"
      style={{ color: '#475569', borderColor: 'rgba(255,255,255,0.06)' }}
    >
      {label}
    </div>
  );
}

export function ActivityFeed() {
  const { state } = useGame();
  const feedRef = useRef<HTMLDivElement>(null);
  useRelativeTime();

  const activities = state.combatLog.filter(entryIsActivity).slice(0, 12);

  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = 0;
  }, [activities.length]);

  return (
    <div className="flex flex-col h-full" style={{ background: '#0d1117' }}>
      <SectionHeader label="Activity Feed" />
      <div
        ref={feedRef}
        className="flex-1 overflow-y-auto"
        style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.06) transparent' }}
      >
        {activities.length === 0 ? (
          <div className="px-3 py-3 text-[11px]" style={{ color: '#334155' }}>No activity yet…</div>
        ) : (
          activities.map((entry, i) => (
            <div
              key={entry.id}
              className="flex items-start gap-2 px-3 py-1.5 border-b"
              style={{
                borderColor: 'rgba(255,255,255,0.04)',
                opacity: i === 0 ? 1 : i < 5 ? 0.85 : 0.65,
              }}
            >
              <span className="text-[11px] flex-shrink-0 mt-0.5" style={{ color: '#475569' }}>{ICON_MAP[entry.type]}</span>
              <span className="text-[11px] flex-1 min-w-0 break-words leading-snug" style={{ color: COLOR_MAP[entry.type] }}>
                {entry.text}
              </span>
              {entry.timestamp && (
                <span className="text-[10px] flex-shrink-0 mt-0.5 tabular-nums" style={{ color: '#334155' }}>
                  {timeAgo(entry.timestamp)}
                </span>
              )}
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
  useRelativeTime();

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = 0;
  }, [state.combatLog.length]);

  const recent = state.combatLog.slice(0, 25);

  return (
    <div className="flex flex-col h-full" style={{ background: '#0d1117' }}>
      <SectionHeader label="Combat Log" />
      <div
        ref={logRef}
        className="flex-1 overflow-y-auto"
        style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.06) transparent' }}
      >
        {recent.map((entry, i) => (
          <div
            key={entry.id}
            className="flex items-start gap-2 px-3 py-1 border-b"
            style={{
              borderColor: 'rgba(255,255,255,0.04)',
              opacity: i === 0 ? 1 : i < 6 ? 0.9 : 0.7,
            }}
          >
            <span className="text-[10px] flex-shrink-0 mt-0.5" style={{ color: '#334155' }}>{ICON_MAP[entry.type]}</span>
            <span className="text-[11px] flex-1 min-w-0 break-words leading-snug" style={{ color: COLOR_MAP[entry.type] }}>
              {entry.text}
            </span>
          </div>
        ))}
      </div>
      <div className="px-3 py-2 flex-shrink-0 border-t" style={{ borderColor: 'rgba(255,255,255,0.06)' }}>
        <button
          className="w-full py-1.5 text-[11px] font-medium rounded border transition-all"
          style={{ borderColor: 'rgba(255,255,255,0.08)', color: '#475569', background: 'transparent' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#94a3b8'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#475569'; }}
        >
          View Full Log
        </button>
      </div>
    </div>
  );
}
