import React, { useState, useEffect } from 'react';
import { useGame } from '@/game/useGame';
import { useGlobalBoost } from '@/hooks/useGlobalBoost';
import { getEventCountdown } from '@/lib/eventUtils';
import { getMeadowWindowInfo, getMeadowTestEventInfo } from '@/lib/meadowWindowUtils';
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
      className="flex items-center gap-1.5 px-2.5 py-[3px] rounded border"
      style={{ background: s.bg, borderColor: s.border, boxShadow: s.glow }}
    >
      {children}
    </div>
  );
}

export const TopBar = React.memo(function TopBar({
  onOptions, optionsOpen, speedMultiplier, onSpeedChange,
  announcementsEnabled, shadowMode, onShadowToggle,
}: TopBarProps) {
  const { state, playerBoost } = useGame();
  const { player } = state;
  const { active: boostActive, remainingMs: boostRemainingMs } = useGlobalBoost();
  const zoneId = state.zone?.zoneId ?? 0;
  const zoneData = ZONES[zoneId];
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick(n => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  // suppress unused-variable warnings — props kept for parent compatibility
  void onOptions; void optionsOpen; void speedMultiplier; void onSpeedChange; void zoneData;

  const ev = getEventCountdown();
  const mw = getMeadowWindowInfo();
  const meadowTest = getMeadowTestEventInfo();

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

        {/* ── Desktop pills ── */}
        <div className="hidden md:flex flex-col justify-center gap-[5px]">

          {/* Testing Event */}
          {meadowTest.active && (
            <Pill v="purple">
              <span style={{ fontSize: '12px' }}>🧪</span>
              <span style={{ ...TAG, color: '#c4b5fd' }}>Meadow Testing</span>
              <span style={{ fontSize: '11px', fontWeight: 600, color: '#fde047' }}>· All Invited ·</span>
              <span style={{ ...TIME, color: '#a78bfa' }}>{meadowTest.endsIn} left</span>
            </Pill>
          )}

          {/* Weekend Event */}
          {announcementsEnabled && ev.active ? (
            <Pill v="event">
              <span style={{ ...TAG, color: '#ff6080' }}>🌙 Weekend Event</span>
              <span style={{ ...VAL, color: '#fbbf24' }}>×5 XP &amp; Gold</span>
              <span style={TIME}>ends {ev.endsIn}</span>
            </Pill>
          ) : announcementsEnabled ? (
            <Pill v="dim">
              <span style={{ fontSize: '11px', fontWeight: 600, color: '#7860a0' }}>🌙 Next event</span>
              <span style={{ ...VAL, color: '#9070b8' }}>{ev.startsIn}</span>
            </Pill>
          ) : null}

          {/* IHA Boost */}
          {announcementsEnabled && boostActive && (
            <Pill v="boost">
              <span style={{ ...TAG, color: '#c084fc' }}>⚡ IHA Boost</span>
              <span style={{ ...VAL, color: '#a78bfa' }}>×6 Speed</span>
              <span style={TIME}>{fmtRemaining(boostRemainingMs)}</span>
            </Pill>
          )}

          {/* Personal Boost */}
          {playerBoost?.active && (
            <Pill v="gold">
              <span style={{ ...TAG, color: '#fde047' }}>⭐ Personal</span>
              <span style={{ ...VAL, color: '#fbbf24' }}>
                {playerBoost.xpMultiplier > 1 && playerBoost.goldMultiplier > 1
                  ? `×${playerBoost.xpMultiplier} XP & ×${playerBoost.goldMultiplier} Gold`
                  : playerBoost.xpMultiplier > 1
                    ? `×${playerBoost.xpMultiplier} XP`
                    : `×${playerBoost.goldMultiplier} Gold`}
              </span>
              <span style={TIME}>{fmtRemaining(playerBoost.remainingMs)}</span>
            </Pill>
          )}

          {/* Meadow */}
          {announcementsEnabled && mw.active ? (
            <Pill v="green">
              <span style={{ ...TAG, color: '#4ade80' }}>🌿 {mw.windowLabel}</span>
              <span style={{ ...VAL, color: '#86efac' }}>Gather · No Combat</span>
              {mw.endsIn && <span style={TIME}>{mw.endsIn}</span>}
            </Pill>
          ) : announcementsEnabled ? (
            <Pill v="dim">
              <span style={{ fontSize: '11px', fontWeight: 600, color: '#2a6040' }}>🌿 Meadow in</span>
              <span style={{ ...VAL, color: '#3a7050' }}>{mw.startsIn}</span>
              <span style={{ fontSize: '11px', color: '#2a4030' }}>({mw.nextWindowLabel})</span>
            </Pill>
          ) : null}
        </div>

        {/* ── Mobile dots ── */}
        <div className="flex md:hidden items-center gap-1.5 flex-wrap">
          {meadowTest.active && <span title="Testing Event" style={{ width: 10, height: 10, borderRadius: '50%', background: '#a78bfa', display: 'inline-block', boxShadow: '0 0 5px #a78bfa88' }} />}
          {announcementsEnabled && <span title={ev.active ? 'Weekend Event active' : `Next event in ${ev.startsIn}`} style={{ width: 10, height: 10, borderRadius: '50%', background: ev.active ? '#ff6080' : '#2a1535', display: 'inline-block', boxShadow: ev.active ? '0 0 5px #ff608088' : 'none' }} />}
          {announcementsEnabled && boostActive && <span title="IHA Boost" style={{ width: 10, height: 10, borderRadius: '50%', background: '#c084fc', display: 'inline-block', boxShadow: '0 0 5px #c084fc88' }} />}
          {playerBoost?.active && <span title="Personal Boost" style={{ width: 10, height: 10, borderRadius: '50%', background: '#fde047', display: 'inline-block', boxShadow: '0 0 5px #fde04788' }} />}
          {announcementsEnabled && <span title={mw.active ? `${mw.windowLabel} open` : `Meadow in ${mw.startsIn}`} style={{ width: 10, height: 10, borderRadius: '50%', background: mw.active ? '#4ade80' : '#0d2018', display: 'inline-block', boxShadow: mw.active ? '0 0 5px #4ade8088' : 'none' }} />}
        </div>
      </div>

      {/* ── Right — shadow + BETA + save status ── */}
      <div className="topbar-right flex flex-col items-end justify-center gap-1.5 px-3 h-full">
        <div className="flex items-stretch gap-1.5">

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
        </div>
        <CloudSaveStatus />
      </div>
    </div>
  );
});
