import React, { useState, useEffect } from 'react';
import { useGame } from '@/game/useGame';
import { HpBar } from './HpBar';
import { getEventCountdown } from '@/lib/eventUtils';
import { fmtN } from '@/lib/utils';
import { useGlobalBoost } from '@/hooks/useGlobalBoost';

const SPEED_STEPS = [1, 2, 4, 6, 8, 10] as const;

function fmtRemaining(ms: number): string {
  const s = Math.ceil(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}h ${m.toString().padStart(2, '0')}m`;
  return m > 0 ? `${m}m ${r.toString().padStart(2, '0')}s` : `${s}s`;
}

interface TopBarProps {
  onOptions: () => void;
  optionsOpen: boolean;
  speedMultiplier: number;
  onSpeedChange: (v: number) => void;
}

export const TopBar = React.memo(function TopBar({ onOptions, optionsOpen, speedMultiplier, onSpeedChange }: TopBarProps) {
  const { state } = useGame();
  const { player } = state;
  const { active: boostActive, remainingMs: boostRemainingMs, activate: activateBoost } = useGlobalBoost();
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick(n => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const ev = getEventCountdown();
  const isBoostDev = player.name === 'DracSinisteR' || player.name === 'SilverDragoN';
  const isSpeedDev = player.name === '1ManMonsteR' || player.name === 'SilverDragoN' || player.name === 'DracSinisteR';

  return (
    <div
      className="flex-shrink-0 flex items-center gap-0 border-b"
      style={{
        height: '48px',
        background: '#0d1117',
        borderColor: 'rgba(255,255,255,0.08)',
      }}
    >
      {/* Branding — matches sidebar width */}
      <div
        className="flex items-center gap-2.5 px-4 flex-shrink-0 h-full border-r"
        style={{ width: '160px', borderColor: 'rgba(255,255,255,0.08)' }}
      >
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="IHAsolo" className="w-7 h-7 opacity-90" />
        <div className="flex flex-col leading-none">
          <span
            className="font-bold text-[15px] tracking-tight"
            style={{ color: '#e2e8f0', fontFamily: 'Georgia, "Times New Roman", serif', fontStyle: 'italic' }}
          >
            IHAsolo
          </span>
          <span className="text-[9px] uppercase tracking-widest" style={{ color: '#475569' }}>Browser MMO</span>
        </div>
      </div>

      {/* Center — event / boost info */}
      <div className="flex-1 flex items-center gap-3 px-4 min-w-0">
        {ev.active && (
          <div
            className="flex items-center gap-2 px-3 py-1 rounded border text-xs font-bold"
            style={{ background: 'rgba(245,158,11,0.08)', borderColor: 'rgba(245,158,11,0.25)', color: '#f59e0b' }}
          >
            ⚡ EVENT — ×5 XP &amp; GOLD &nbsp;·&nbsp; {ev.endsIn}
          </div>
        )}
        {boostActive && (
          <div
            className="flex items-center gap-2 px-3 py-1 rounded border text-xs font-bold"
            style={{ background: 'rgba(99,102,241,0.08)', borderColor: 'rgba(99,102,241,0.3)', color: '#a5b4fc' }}
          >
            ⚡ BOOST ×6 &nbsp;·&nbsp; {fmtRemaining(boostRemainingMs)}
          </div>
        )}
      </div>

      {/* Right cluster — gold, level, speed, options */}
      <div className="flex items-center gap-1 px-3 h-full">
        {/* Dev boost */}
        {isBoostDev && (
          <button
            onClick={() => activateBoost(player.name)}
            className="px-2 py-1 rounded text-[10px] font-bold border transition-all mr-1"
            style={{
              background: 'rgba(99,102,241,0.1)',
              borderColor: 'rgba(99,102,241,0.3)',
              color: '#a5b4fc',
            }}
          >
            {boostActive ? `⚡ ${fmtRemaining(boostRemainingMs)}` : '⚡ BOOST'}
          </button>
        )}

        {/* Speed (dev only) */}
        {isSpeedDev && (
          <div className="flex items-center gap-0.5 mr-2">
            {SPEED_STEPS.map(s => {
              const active = speedMultiplier === s;
              return (
                <button key={s} onClick={() => onSpeedChange(s)}
                  className="text-[10px] font-bold px-1.5 py-0.5 rounded transition-all"
                  style={{
                    background: active ? 'rgba(245,158,11,0.2)' : 'transparent',
                    color: active ? '#f59e0b' : '#475569',
                    border: active ? '1px solid rgba(245,158,11,0.4)' : '1px solid transparent',
                  }}
                >
                  {s === 1 ? '1×' : `×${s}`}
                </button>
              );
            })}
          </div>
        )}

        {/* Gold */}
        <div
          className="flex items-center gap-1.5 px-3 py-1 rounded border"
          style={{ background: 'rgba(255,255,255,0.03)', borderColor: 'rgba(255,255,255,0.08)' }}
        >
          <span style={{ color: '#f59e0b', fontSize: '12px' }}>⚡</span>
          <span className="font-bold tabular-nums text-sm" style={{ color: '#f1f5f9' }}>
            {fmtN(player.gold)}
          </span>
        </div>

        {/* Level badge */}
        <div
          className="flex items-center gap-1.5 px-3 py-1 rounded border ml-1"
          style={{ background: 'rgba(16,185,129,0.1)', borderColor: 'rgba(16,185,129,0.25)', color: '#34d399' }}
        >
          <span className="text-xs font-bold">🛡</span>
          <span className="font-bold tabular-nums text-sm">{fmtN(player.level)}</span>
        </div>

        {/* Options */}
        <button
          onClick={onOptions}
          className="w-8 h-8 flex items-center justify-center rounded ml-1 transition-all"
          style={{
            background: optionsOpen ? 'rgba(255,255,255,0.08)' : 'transparent',
            color: optionsOpen ? '#e2e8f0' : '#475569',
            border: '1px solid transparent',
          }}
          title="Options"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
            <circle cx="12" cy="12" r="3"/>
            <path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>
          </svg>
        </button>
      </div>
    </div>
  );
});
