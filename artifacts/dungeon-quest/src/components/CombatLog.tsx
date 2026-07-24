import { useEffect, useRef } from 'react';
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
};

// Semantic combat colors — kept intentional per game design
const TYPE_COLORS: Record<CombatLogEntry['type'], string> = {
  'player-hit':   '#fbbf24',   // amber — your attack
  'enemy-hit':    '#f87171',   // red   — taking damage
  'player-death': '#fca5a5',   // light red, bold
  'enemy-death':  '#6ee7b7',   // green — kill
  'level-up':     '#fde047',   // gold  — level up
  'zone':         G.bone,      // neutral — zone change
  'system':       G.boneDim,   // dim — system message
  'heal':         '#86efac',   // green — healing
  'dodge':        G.bone,      // neutral — dodge
};

const TYPE_BOLD: Partial<Record<CombatLogEntry['type'], boolean>> = {
  'player-death': true,
  'enemy-death': true,
  'level-up': true,
};

const TYPE_ICONS: Record<CombatLogEntry['type'], string> = {
  'player-hit':   '⚔️',
  'enemy-hit':    '🩸',
  'player-death': '💀',
  'enemy-death':  '✨',
  'level-up':     '⬆️',
  'zone':         '🗺️',
  'system':       '📜',
  'heal':         '💊',
  'dodge':        '💨',
};

export function CombatLog() {
  const { state } = useGame();
  const logRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (logRef.current) logRef.current.scrollTop = 0;
  }, [state.combatLog.length]);

  return (
    <div className="flex flex-col h-full" style={{ background: G.sectionBg }}>
      <div
        className="flex-shrink-0 px-2 py-1 border-b flex items-center gap-1.5"
        style={{ borderColor: 'rgba(55,70,90,0.5)', background: 'rgba(4,5,8,0.99)' }}
      >
        <span className="text-sm leading-none">⚔</span>
        <span className="text-sm font-black uppercase tracking-wider" style={{ color: G.accent }}>Combat Log</span>
      </div>
      <div
        ref={logRef}
        className="flex-1 overflow-y-auto"
        style={{ maxHeight: '220px', scrollbarWidth: 'thin', scrollbarColor: `rgba(42,58,74,0.8) transparent` }}
      >
        {state.combatLog.map((entry, i) => (
          <div
            key={entry.id}
            className="flex items-start gap-1.5 px-2 py-0.5 border-b"
            style={{
              borderColor: 'rgba(30,42,60,0.5)',
              opacity: i === 0 ? 1 : i < 5 ? 0.92 : 0.78,
            }}
          >
            <span className="text-[11px] flex-shrink-0 mt-0.5" style={{ color: G.boneDim }}>
              {TYPE_ICONS[entry.type]}
            </span>
            <span
              className="text-xs leading-relaxed break-words"
              style={{
                color: TYPE_COLORS[entry.type] ?? G.bone,
                fontWeight: TYPE_BOLD[entry.type] ? 700 : 400,
              }}
            >
              {entry.text}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}
