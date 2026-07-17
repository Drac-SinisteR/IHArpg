import React, { useState, useEffect } from 'react';
import { useGame } from '@/game/useGame';
import { HpBar } from './HpBar';
import { getEventCountdown } from '@/lib/eventUtils';
import { fmtN } from '@/lib/utils';
import { useGlobalBoost } from '@/hooks/useGlobalBoost';

const SPEED_STEPS = [1, 2, 4, 6, 8, 10] as const;

function fmtRemaining(ms: number): string {
  const s = Math.ceil(ms / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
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
  const { active: boostActive, activatedBy: boostActivatedBy, remainingMs: boostRemainingMs, activate: activateBoost } = useGlobalBoost();
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick(n => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const ev = getEventCountdown();
  const isDev = ['testIHAsolo','1ManMonsteR','DracSinisteR','SilverDragoN'].includes(player.name) || player.name.toLowerCase() === 'tester';
  const isBoostDev = player.name === 'DracSinisteR' || player.name === 'SilverDragoN';
  const isSpeedDev = player.name === '1ManMonsteR' || player.name === 'SilverDragoN' || player.name === 'DracSinisteR';

  return (
    <div
      className="top-bar flex-shrink-0 flex items-center gap-3 px-4 py-2 border-b z-20"
      style={{
        background: 'linear-gradient(180deg, rgba(6,8,20,0.99) 0%, rgba(10,12,28,0.98) 100%)',
        borderColor: 'rgba(99,102,241,0.25)',
        boxShadow: '0 2px 16px rgba(0,0,0,0.6)',
      }}
    >
      {/* Branding */}
      <div className="flex items-center gap-2 flex-shrink-0">
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="IHAsolo" className="w-6 h-6" />
        <div className="flex flex-col leading-none">
          <span className="text-[13px] font-black tracking-widest uppercase" style={{ color: '#c9a227', textShadow: '0 0 10px rgba(201,162,39,0.6)' }}>
            IHAsolo
          </span>
          <span className="text-[9px] text-slate-500 uppercase tracking-wider">Browser MMO</span>
        </div>
      </div>

      <div className="h-6 w-px bg-white/10 flex-shrink-0" />

      {/* Gold + XP — compact */}
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] text-amber-600/70 font-black uppercase flex-shrink-0">💰</span>
          <span className="font-mono font-black text-amber-300 text-sm tabular-nums" style={{ textShadow: '0 0 8px rgba(251,191,36,0.6)' }}>
            {fmtN(player.gold)}
          </span>
        </div>
        <div className="flex items-center gap-1.5 flex-1 min-w-0 max-w-[200px]">
          <span className="text-[10px] text-indigo-400 font-black uppercase flex-shrink-0">✨</span>
          <div className="flex-1 min-w-0">
            <div className="flex justify-between text-[9px] mb-0.5">
              <span className="text-indigo-300">XP</span>
              <span className="text-slate-400 font-mono tabular-nums">{fmtN(player.xp)}/{fmtN(player.xpToNext)}</span>
            </div>
            <HpBar current={player.xp} max={player.xpToNext} color="xp" showText={false} size="sm" />
          </div>
        </div>
      </div>

      {/* Event / boost info */}
      {ev.active && (
        <div className="hidden md:flex items-center gap-1.5 px-2 py-1 rounded-lg border flex-shrink-0"
          style={{ background: 'rgba(120,50,0,0.3)', borderColor: 'rgba(251,191,36,0.4)', color: '#fde047', fontSize: '11px', fontWeight: 900 }}>
          ⚡ ×5 XP &amp; GOLD — {ev.endsIn}
        </div>
      )}
      {boostActive && (
        <div className="hidden md:flex items-center gap-1.5 px-2 py-1 rounded-lg border flex-shrink-0"
          style={{ background: 'rgba(88,28,135,0.3)', borderColor: 'rgba(167,139,250,0.5)', color: '#c4b5fd', fontSize: '11px', fontWeight: 900 }}>
          ⚡ ×6 BOOST — {fmtRemaining(boostRemainingMs)}
        </div>
      )}

      {/* Dev controls */}
      {isBoostDev && (
        <button
          onClick={() => activateBoost(player.name)}
          className="hidden md:block px-2 py-1 rounded text-[10px] font-black border flex-shrink-0"
          style={{
            background: boostActive ? 'rgba(88,28,135,0.45)' : 'rgba(109,40,217,0.3)',
            borderColor: 'rgba(192,132,252,0.6)',
            color: boostActive ? '#a78bfa' : '#e9d5ff',
          }}
        >
          {boostActive ? `⚡ ${fmtRemaining(boostRemainingMs)}` : '⚡ BOOST ×6'}
        </button>
      )}
      {isSpeedDev && (
        <div className="hidden md:flex items-center gap-0.5 flex-shrink-0">
          {SPEED_STEPS.map(s => {
            const active = speedMultiplier === s;
            return (
              <button key={s} onClick={() => onSpeedChange(s)}
                className="text-[10px] font-black px-1.5 py-0.5 rounded border transition-all"
                style={{
                  background: active ? 'rgba(234,179,8,0.3)' : 'rgba(20,20,40,0.5)',
                  borderColor: active ? 'rgba(234,179,8,0.8)' : 'rgba(100,100,140,0.4)',
                  color: active ? '#fde047' : '#6b7280',
                }}
              >
                {s === 1 ? '1×' : `×${s}`}
              </button>
            );
          })}
        </div>
      )}

      {/* Options */}
      <button
        onClick={onOptions}
        className="flex-shrink-0 w-8 h-8 flex items-center justify-center rounded-lg border transition-all"
        style={{
          background: optionsOpen ? 'rgba(99,102,241,0.2)' : 'rgba(15,20,40,0.5)',
          borderColor: optionsOpen ? 'rgba(129,140,248,0.6)' : 'rgba(71,85,105,0.4)',
          color: optionsOpen ? '#a5b4fc' : '#6b7280',
        }}
        title="Options"
      >
        ⚙
      </button>
    </div>
  );
});
