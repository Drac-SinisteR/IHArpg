import React, { useState, useEffect } from 'react';
import { useGame } from '@/game/useGame';
import { useGlobalBoost } from '@/hooks/useGlobalBoost';
import { getMeadowWindowInfo, getMeadowTestEventInfo } from '@/lib/meadowWindowUtils';
import { useOmegaBoost } from '@/hooks/useOmegaBoost';
import { ZONES } from '@/game/data';
import { CloudSaveStatus } from './CloudSaveStatus';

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
  announcementsEnabled: boolean;
  shadowMode: boolean;
  onShadowToggle: () => void;
  onEventClick?: (section: string) => void;
}

/* ── pill variants ───────────────────────────────────────────── */
const PILL = {
  dim:    { bg: 'rgba(10,6,22,0.75)',   border: 'rgba(55,35,90,0.45)',   glow: 'none' },
  event:  { bg: 'rgba(160,15,45,0.13)', border: 'rgba(220,38,80,0.58)',  glow: '0 0 8px rgba(220,38,80,0.18)' },
  boost:  { bg: 'rgba(100,35,195,0.13)',border: 'rgba(147,51,234,0.58)', glow: '0 0 8px rgba(147,51,234,0.22)' },
  gold:   { bg: 'rgba(180,130,0,0.11)', border: 'rgba(234,179,8,0.52)',  glow: '0 0 8px rgba(234,179,8,0.18)' },
  green:  { bg: 'rgba(15,90,40,0.11)',  border: 'rgba(74,222,128,0.48)', glow: '0 0 8px rgba(74,222,128,0.18)' },
  purple: { bg: 'rgba(90,25,195,0.14)', border: 'rgba(167,139,250,0.55)',glow: '0 0 10px rgba(167,139,250,0.2)' },
  beta:   { bg: 'rgba(180,0,40,0.13)',  border: 'rgba(239,68,68,0.58)',  glow: '0 0 8px rgba(239,68,68,0.2)' },
};

function Pill({ v, children }: { v: keyof typeof PILL; children: React.ReactNode }) {
  const s = PILL[v];
  return (
    <div
      className="flex items-center gap-1.5 px-2.5 py-[2px] rounded border whitespace-nowrap overflow-hidden"
      style={{ background: s.bg, borderColor: s.border, boxShadow: s.glow, minWidth: 0 }}
    >
      {children}
    </div>
  );
}

export const TopBar = React.memo(function TopBar({
  onOptions, optionsOpen, speedMultiplier, onSpeedChange,
  announcementsEnabled, shadowMode, onShadowToggle, onEventClick,
}: TopBarProps) {
  const { state, gatherEvent } = useGame();
  const { player } = state;
  const zoneId = state.zone?.zoneId ?? 0;
  void ZONES[zoneId];
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick(n => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // suppress unused-variable warnings — props kept for parent compatibility
  void onOptions; void optionsOpen; void speedMultiplier; void onSpeedChange;
  const goEvent = onEventClick ?? (() => {});

  const mw = getMeadowWindowInfo();
  const meadowTest = getMeadowTestEventInfo();
  const omega = useOmegaBoost();
  const boost = useGlobalBoost();

  const TAG  = { fontSize: '11px', fontWeight: 900, letterSpacing: '0.09em', textTransform: 'uppercase' as const };
  const VAL  = { fontSize: '12px', fontWeight: 700 };
  const TIME = { fontSize: '11px', fontWeight: 600, color: '#9880b8' as string };

  return (
    <div
      className="topbar-shell flex-shrink-0 flex items-center gap-0 border-b"
      style={{
        background: 'linear-gradient(180deg, #0a0612 0%, #07040e 100%)',
        borderColor: 'rgba(120,35,185,0.48)',
        boxShadow: '0 1px 0 rgba(180,20,80,0.18)',
      }}
    >
      {/* ── Center — logo + event pills ── */}
      <div className="topbar-center flex-1 flex items-center gap-3 px-4 min-w-0 overflow-hidden">

        {/* Logo */}
        <img
          src={`${import.meta.env.BASE_URL}game-logo.webp`}
          alt="Incremental Hero Adventure"
          style={{ height: '108px', width: 'auto', objectFit: 'contain', flexShrink: 0 }}
          className="select-none hidden md:block"
        />

        {/* ── Desktop pills — wrapping grid, up to 9 event cards ── */}
        <div
          className="hidden md:flex flex-wrap items-start content-start gap-[3px] min-w-0"
          style={{ flex: '1 1 0', minWidth: 0, alignContent: 'center' }}
        >

          {/* Meadow Event — always shown (dim when closed) */}
          <button className="text-left" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }} onClick={() => goEvent('meadow')}>
            {mw.active ? (
              <Pill v="green">
                <span style={{ ...TAG, color: '#4ade80' }}>🌿 Meadow Event</span>
                <span style={{ ...VAL, color: '#86efac' }}>Open Access · Weakened Enemies</span>
                {mw.endsIn && <span style={TIME}>{mw.endsIn} left</span>}
              </Pill>
            ) : (
              <Pill v="dim">
                <span style={{ fontSize: '11px', fontWeight: 600, color: '#2a6040' }}>🌿 Meadow Event</span>
                <span style={{ ...VAL, color: '#3a7050' }}>starts {mw.startsIn}</span>
              </Pill>
            )}
          </button>

          {/* Thursday Night Crit-Fit — always shown (dim when inactive) */}
          <button className="text-left" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }} onClick={() => goEvent('critfit')}>
            {gatherEvent.active && gatherEvent.remainingMs > 0 ? (
              <Pill v="purple">
                <span style={{ ...TAG, color: '#c4b5fd' }}>🏋️ Thu Night Crit-Fit</span>
                <span style={{ ...VAL, color: '#fde047' }}>+50% Crit · +25% Ω  (Gathering)</span>
                <span style={{ ...TIME, color: '#a78bfa' }}>{fmtRemaining(gatherEvent.remainingMs)} left</span>
              </Pill>
            ) : (
              <Pill v="dim">
                <span style={{ fontSize: '11px', fontWeight: 600, color: '#5040a0' }}>🏋️ Crit-Fit</span>
                <span style={{ ...VAL, color: '#6050b0' }}>Thu 7pm – Fri 4pm ET</span>
              </Pill>
            )}
          </button>

          {/* Personal Boost — only shown when active */}
          {boost.active && (
            <button className="text-left" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }} onClick={() => goEvent('boost')}>
              <Pill v="boost">
                <span style={{ ...TAG, color: '#c084fc' }}>⚡ Personal Boost</span>
                <span style={{ ...VAL, color: '#e9d5ff' }}>Speed ×6 Active</span>
                <span style={{ ...TIME, color: '#a855f7' }}>{fmtRemaining(boost.remainingMs)} left</span>
              </Pill>
            </button>
          )}

          {/* Omega ×10 — always shown (dim when idle) */}
          <button className="text-left" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }} onClick={() => goEvent('omega')}>
            {omega.active ? (
              <Pill v="gold">
                <span style={{ ...TAG, color: '#fde047' }}>⚡ Omega ×10 Active</span>
                <span style={{ ...VAL, color: '#fbbf24' }}>{omega.lastNode || 'Gathering'} · ×10 XP · All Players</span>
                <span style={{ ...TIME, color: '#fde047', fontWeight: 800 }}>{fmtRemaining(omega.remainingMs)}</span>
                {omega.stacks > 1 && (
                  <span style={{ fontSize: '10px', fontWeight: 700, color: 'rgba(253,224,71,0.7)', letterSpacing: '0.06em' }}>×{omega.stacks} stacks</span>
                )}
              </Pill>
            ) : (
              <Pill v="dim">
                <span style={{ fontSize: '11px', fontWeight: 600, color: '#5a4a10' }}>⚡ Omega ×10</span>
                <span style={{ ...VAL, color: '#6b5820' }}>Fires on omega gather</span>
              </Pill>
            )}
          </button>

        </div>

        {/* ── Mobile dots ── */}
        <div className="flex md:hidden items-center gap-1.5 flex-wrap">
          <span title={mw.active ? 'Meadow Event open' : `Meadow starts ${mw.startsIn}`} style={{ width: 10, height: 10, borderRadius: '50%', background: mw.active ? '#4ade80' : '#0d2018', display: 'inline-block', boxShadow: mw.active ? '0 0 5px #4ade8088' : 'none' }} />
          {meadowTest.active && <span title="Crit Testing Event" style={{ width: 10, height: 10, borderRadius: '50%', background: '#a78bfa', display: 'inline-block', boxShadow: '0 0 5px #a78bfa88' }} />}
          {omega.active && <span title="Omega ×10 active" style={{ width: 10, height: 10, borderRadius: '50%', background: '#fde047', display: 'inline-block', boxShadow: '0 0 5px #fde04788' }} />}
        </div>
      </div>

      {/* ── Right — shadow + BETA + save status ── */}
      <div className="topbar-right flex-shrink-0 flex flex-col items-end justify-center gap-1.5 px-3 h-full">

          {/* Shadow toggle */}
          <button
            onClick={onShadowToggle}
            title={shadowMode ? 'Lift the Shadow' : 'Cast Shadow'}
            className="relative flex items-center gap-1.5 px-2.5 py-1 rounded border transition-all active:scale-95"
            style={{
              background: shadowMode ? 'radial-gradient(circle at 40% 35%, #2a0000 0%, #060000 100%)' : 'rgba(28,4,8,0.70)',
              borderColor: shadowMode ? 'rgba(255,30,30,0.78)' : 'rgba(160,20,40,0.55)',
              boxShadow: shadowMode
                ? '0 0 10px 3px rgba(220,0,0,0.45), inset 0 0 8px rgba(255,40,40,0.12)'
                : '0 0 6px 1px rgba(180,10,40,0.28)',
              animation: shadowMode ? 'shadowPulse 1.6s ease-in-out infinite' : 'shadowIdlePulse 3s ease-in-out infinite',
              transition: 'box-shadow 0.4s ease, background 0.4s ease, border-color 0.4s ease',
            }}
          >
            {shadowMode && (
              <span style={{
                position: 'absolute', top: -4, right: -4,
                width: 8, height: 8, borderRadius: '50%',
                background: '#ff3333', boxShadow: '0 0 6px 2px rgba(255,50,50,0.8)',
                animation: 'shadowDotPulse 1.2s ease-in-out infinite',
                border: '1px solid rgba(255,100,100,0.6)',
              }} />
            )}
            <span style={{
              fontSize: '13px', lineHeight: 1,
              filter: shadowMode ? 'drop-shadow(0 0 4px rgba(255,60,60,0.9))' : 'drop-shadow(0 0 3px rgba(220,20,50,0.7))',
            }}>🌑</span>
            <span style={{
              fontSize: '12px', fontWeight: 900, letterSpacing: '0.08em', textTransform: 'uppercase',
              color: shadowMode ? '#ff5555' : '#cc2233',
              textShadow: shadowMode ? '0 0 6px rgba(255,60,60,0.8)' : '0 0 5px rgba(200,20,50,0.6)',
            }}>{shadowMode ? 'Resume' : 'Shadow'}</span>
          </button>

          {/* BETA pill */}
          <Pill v="beta">
            <span style={{ fontSize: '13px', lineHeight: 1 }}>🔄</span>
            <span style={{ fontSize: '12px', fontWeight: 900, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#ff6080', textShadow: '0 0 6px rgba(255,60,80,0.5)' }}>BETA</span>
            <span style={{ fontSize: '11px', fontWeight: 600, color: '#f87171' }}>Refresh!</span>
          </Pill>
        <CloudSaveStatus />
      </div>
    </div>
  );
});
