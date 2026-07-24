import { useRef, useEffect, useState } from 'react';
import { useGame } from '@/game/useGame';
import type { CombatLogEntry } from '@/game/types';

const G = {
  sectionBg:  'rgba(4,5,8,0.98)',
  sectionBdr: '1px solid rgba(55,70,90,0.65)',
  rowBg:      'rgba(9,11,16,0.97)',
  rowBdr:     '1px solid rgba(50,65,85,0.45)',
  accent:     '#4a6278',
  bone:       '#b8c8d8',
  boneDim:    '#5a7080',
  bright:     '#8aaac8',
};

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

// Semantic event colors — kept intentional
const COLOR_MAP: Record<CombatLogEntry['type'], string> = {
  'enemy-death':  G.bone,
  'level-up':     '#fde047',
  'zone':         G.bright,
  'system':       G.boneDim,
  'player-death': '#f87171',
  'player-hit':   G.boneDim,
  'enemy-hit':    '#f87171',
  'heal':         '#86efac',
  'dodge':        G.bright,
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

function SectionHeader({ label, live }: { label: string; live?: boolean }) {
  return (
    <div
      className="px-2 py-1 flex-shrink-0 flex items-center gap-1.5 border-b"
      style={{ color: G.accent, background: G.sectionBg, borderColor: 'rgba(55,70,90,0.5)' }}
    >
      {live && <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse inline-block flex-shrink-0" />}
      <span className="text-sm font-black uppercase tracking-wider">{label}</span>
    </div>
  );
}

export function ActivityFeed() {
  const { state } = useGame();
  const feedRef = useRef<HTMLDivElement>(null);
  useRelativeTime();

  const activities = state.combatLog.filter(entryIsActivity).slice(0, 8);

  useEffect(() => {
    if (feedRef.current) feedRef.current.scrollTop = 0;
  }, [activities.length]);

  return (
    <div className="flex flex-col" style={{ background: G.sectionBg }}>
      <SectionHeader label="Activity Feed" live />
      <div ref={feedRef} className="overflow-y-auto"
        style={{ maxHeight: '160px', scrollbarWidth: 'thin', scrollbarColor: `rgba(42,58,74,0.8) transparent` }}>
        {activities.length === 0 ? (
          <div className="px-2 py-2 text-xs" style={{ color: G.boneDim }}>No activity yet…</div>
        ) : (
          activities.map((entry, i) => (
            <div key={entry.id} className="flex items-start gap-1.5 px-2 py-1 border-b"
              style={{ borderColor: 'rgba(30,42,60,0.5)', opacity: i === 0 ? 1 : i < 4 ? 0.88 : 0.7 }}>
              <span className="text-[11px] flex-shrink-0 mt-0.5" style={{ color: G.boneDim }}>{ICON_MAP[entry.type]}</span>
              <span className="text-xs flex-1 min-w-0 break-words leading-snug" style={{ color: COLOR_MAP[entry.type] }}>
                {entry.text}
              </span>
              {entry.timestamp && (
                <span className="text-[11px] flex-shrink-0 mt-0.5 tabular-nums whitespace-nowrap" style={{ color: G.boneDim }}>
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

export function RecentLoot() {
  const { state } = useGame();
  useRelativeTime();

  const lootEntries = state.combatLog
    .filter(e => e.type === 'enemy-death')
    .slice(0, 12);

  const LOOT_ICONS = ['🗡', '🪙', '📦', '💎', '🔮', '🪬', '⚗', '📜'];

  return (
    <div className="flex flex-col h-full border-t" style={{ background: G.sectionBg, borderColor: 'rgba(55,70,90,0.5)' }}>
      <SectionHeader label="Recent Loot" />
      <div className="flex-1 min-h-0 overflow-y-auto" style={{ scrollbarWidth: 'thin', scrollbarColor: `rgba(42,58,74,0.8) transparent` }}>
        {lootEntries.length === 0 ? (
          <div className="px-2 py-2 text-xs" style={{ color: G.boneDim }}>No loot yet…</div>
        ) : (
          lootEntries.map((entry, i) => {
            const icon = LOOT_ICONS[i % LOOT_ICONS.length];
            const short = entry.text.replace(/^You defeated /, '').split(',')[0];
            const rarity = i === 0 ? 'Common' : 'Currency';
            return (
              <div key={entry.id} className="flex items-start gap-1.5 px-2 py-1 border-b"
                style={{ borderColor: 'rgba(30,42,60,0.5)' }}>
                <span className="text-base flex-shrink-0 mt-0.5">{icon}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-xs break-words font-semibold leading-snug" style={{ color: G.bone }}>{short}</div>
                  <div className="text-[11px] flex items-center gap-2 mt-0.5" style={{ color: G.boneDim }}>
                    <span>{rarity}</span>
                    {entry.timestamp && (
                      <span className="tabular-nums">{timeAgo(entry.timestamp)}</span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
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
    <div className="flex flex-col flex-1 min-h-0 border-t" style={{ background: G.sectionBg, borderColor: 'rgba(55,70,90,0.5)' }}>
      <SectionHeader label="Combat Log" />
      <div ref={logRef} className="flex-1 overflow-y-auto"
        style={{ scrollbarWidth: 'thin', scrollbarColor: `rgba(42,58,74,0.8) transparent` }}>
        {recent.map((entry, i) => (
          <div key={entry.id} className="flex items-start gap-1.5 px-2 py-1 border-b"
            style={{ borderColor: 'rgba(30,42,60,0.5)', opacity: i === 0 ? 1 : i < 6 ? 0.9 : 0.72 }}>
            <span className="text-[11px] flex-shrink-0 mt-0.5" style={{ color: G.boneDim }}>{ICON_MAP[entry.type]}</span>
            <span className="text-xs flex-1 min-w-0 break-words leading-snug" style={{ color: COLOR_MAP[entry.type] }}>
              {entry.text}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
