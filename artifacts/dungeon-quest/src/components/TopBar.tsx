import React, { useState, useEffect, useRef } from 'react';
import { useGame } from '@/game/useGame';
import { useGlobalBoost } from '@/hooks/useGlobalBoost';
import { getMeadowWindowInfo, getMeadowTestEventInfo } from '@/lib/meadowWindowUtils';
import { useOmegaBoost } from '@/hooks/useOmegaBoost';
import { ZONES } from '@/game/data';
import { CloudSaveStatus } from './CloudSaveStatus';
import { getEventCountdown } from '@/lib/eventUtils';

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
  amber:  { bg: 'rgba(140,90,0,0.14)',  border: 'rgba(251,191,36,0.52)', glow: '0 0 8px rgba(251,191,36,0.18)' },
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

/* Fixed-width timer span so the pill never resizes as the countdown changes */
function Timer({ text, color }: { text: string; color?: string }) {
  return (
    <span
      style={{
        fontSize: '11px',
        fontWeight: 600,
        color: color ?? '#9880b8',
        fontVariantNumeric: 'tabular-nums',
        display: 'inline-block',
        minWidth: '6ch',
        textAlign: 'right',
      }}
    >
      {text}
    </span>
  );
}

/* Predetermined inactive order (shown dim at the end) */
const INACTIVE_ORDER: Record<string, number> = {
  meadow: 0, critfit: 1, weekend: 2, boost: 3, omega: 4,
};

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

  void onOptions; void optionsOpen; void speedMultiplier; void onSpeedChange;
  const goEvent = onEventClick ?? (() => {});

  const mw        = getMeadowWindowInfo();
  const meadowTest = getMeadowTestEventInfo();
  const omega     = useOmegaBoost();
  const boost     = useGlobalBoost();
  const ev        = getEventCountdown();

  const TAG  = { fontSize: '11px', fontWeight: 900, letterSpacing: '0.09em', textTransform: 'uppercase' as const };
  const VAL  = { fontSize: '12px', fontWeight: 700 };

  /* ── Track activation order ─────────────────────────────────── */
  const activationOrder = useRef<Record<string, number>>({});

  const activeStates: Record<string, boolean> = {
    meadow:  mw.active,
    critfit: gatherEvent.active && gatherEvent.remainingMs > 0,
    weekend: ev.active,
    boost:   boost.active,
    omega:   omega.active,
  };

  // Record timestamps when events first go active; clear when they go inactive
  Object.entries(activeStates).forEach(([key, isActive]) => {
    if (isActive && activationOrder.current[key] == null) {
      activationOrder.current[key] = Date.now();
    } else if (!isActive && activationOrder.current[key] != null) {
      delete activationOrder.current[key];
    }
  });

  /* ── Build pill definitions ──────────────────────────────────── */
  type PillDef = { key: string; active: boolean; node: React.ReactNode };

  const pillDefs: PillDef[] = [
    {
      key: 'meadow',
      active: mw.active,
      node: mw.active ? (
        <button key="meadow" className="text-left" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }} onClick={() => goEvent('meadow')}>
          <Pill v="green">
            <span style={{ ...TAG, color: '#4ade80' }}>🌿 Meadow Event</span>
            <span style={{ ...VAL, color: '#86efac' }}>Open · Weakened Enemies</span>
            {mw.endsIn && <Timer text={mw.endsIn + ' left'} color="#4ade80" />}
          </Pill>
        </button>
      ) : (
        <button key="meadow" className="text-left" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }} onClick={() => goEvent('meadow')}>
          <Pill v="dim">
            <span style={{ fontSize: '11px', fontWeight: 600, color: '#2a6040' }}>🌿 Meadow Event</span>
            <span style={{ ...VAL, color: '#3a7050' }}>starts {mw.startsIn}</span>
          </Pill>
        </button>
      ),
    },
    {
      key: 'critfit',
      active: gatherEvent.active && gatherEvent.remainingMs > 0,
      node: gatherEvent.active && gatherEvent.remainingMs > 0 ? (
        <button key="critfit" className="text-left" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }} onClick={() => goEvent('critfit')}>
          <Pill v="purple">
            <span style={{ ...TAG, color: '#c4b5fd' }}>🏋️ Crit-Fit</span>
            <span style={{ ...VAL, color: '#fde047' }}>+50% Base Crit (Gathering)</span>
            <Timer text={fmtRemaining(gatherEvent.remainingMs) + ' left'} color="#a78bfa" />
          </Pill>
        </button>
      ) : (
        <button key="critfit" className="text-left" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }} onClick={() => goEvent('critfit')}>
          <Pill v="dim">
            <span style={{ fontSize: '11px', fontWeight: 600, color: '#5040a0' }}>🏋️ Crit-Fit</span>
            <span style={{ ...VAL, color: '#6050b0' }}>Thu 7pm – Fri 7pm ET</span>
          </Pill>
        </button>
      ),
    },
    {
      key: 'weekend',
      active: ev.active,
      node: ev.active ? (
        <button key="weekend" className="text-left" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }} onClick={() => goEvent('boost')}>
          <Pill v="amber">
            <span style={{ ...TAG, color: '#fbbf24' }}>🌙 Weekend Event</span>
            <span style={{ ...VAL, color: '#fde068' }}>+75% XP · ×2 Gold</span>
            <Timer text={ev.endsIn + ' left'} color="#fbbf24" />
          </Pill>
        </button>
      ) : (
        <button key="weekend" className="text-left" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }} onClick={() => goEvent('boost')}>
          <Pill v="dim">
            <span style={{ fontSize: '11px', fontWeight: 600, color: '#5a4010' }}>🌙 Weekend Event</span>
            <span style={{ ...VAL, color: '#6b5020' }}>Fri 5pm – Sun 11pm ET</span>
          </Pill>
        </button>
      ),
    },
    {
      key: 'boost',
      active: boost.active,
      node: boost.active ? (
        <button key="boost" className="text-left" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }} onClick={() => goEvent('boost')}>
          <Pill v="boost">
            <span style={{ ...TAG, color: '#c084fc' }}>⚡ Personal Boost</span>
            <span style={{ ...VAL, color: '#e9d5ff' }}>Speed ×6 Active</span>
            <Timer text={fmtRemaining(boost.remainingMs) + ' left'} color="#a855f7" />
          </Pill>
        </button>
      ) : null,
    },
    {
      key: 'omega',
      active: omega.active,
      node: omega.active ? (
        <button key="omega" className="text-left" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }} onClick={() => goEvent('omega')}>
          <Pill v="gold">
            <span style={{ ...TAG, color: '#fde047' }}>⚡ Omega ×10</span>
            <span style={{ ...VAL, color: '#fbbf24' }}>{omega.lastNode || 'Gathering'} · ×10 XP · All Players</span>
            <Timer text={fmtRemaining(omega.remainingMs)} color="#fde047" />
            {omega.stacks > 1 && (
              <span style={{ fontSize: '10px', fontWeight: 700, color: 'rgba(253,224,71,0.7)', letterSpacing: '0.06em' }}>×{omega.stacks} stacks</span>
            )}
          </Pill>
        </button>
      ) : (
        <button key="omega" className="text-left" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }} onClick={() => goEvent('omega')}>
          <Pill v="dim">
            <span style={{ fontSize: '11px', fontWeight: 600, color: '#5a4a10' }}>⚡ Omega ×10</span>
            <span style={{ ...VAL, color: '#6b5820' }}>Fires on omega gather</span>
          </Pill>
        </button>
      ),
    },
  ];

  /* ── Sort: active first (by activation time asc), inactive in fixed order ── */
  const sorted = [...pillDefs].sort((a, b) => {
    if (a.active && b.active) {
      return (activationOrder.current[a.key] ?? 0) - (activationOrder.current[b.key] ?? 0);
    }
    if (a.active) return -1;
    if (b.active) return 1;
    return (INACTIVE_ORDER[a.key] ?? 99) - (INACTIVE_ORDER[b.key] ?? 99);
  });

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

        {/* ── Desktop pills — sorted, stable layout ── */}
        <div
          className="hidden md:flex flex-wrap items-start content-start gap-[3px] min-w-0"
          style={{ flex: '1 1 0', minWidth: 0, alignContent: 'center' }}
        >
          {sorted.map(p => p.node)}
        </div>

        {/* ── Mobile dots ── */}
        <div className="flex md:hidden items-center gap-1.5 flex-wrap">
          <span title={mw.active ? 'Meadow Event open' : `Meadow starts ${mw.startsIn}`} style={{ width: 10, height: 10, borderRadius: '50%', background: mw.active ? '#4ade80' : '#0d2018', display: 'inline-block', boxShadow: mw.active ? '0 0 5px #4ade8088' : 'none' }} />
          {meadowTest.active && <span title="Crit Testing Event" style={{ width: 10, height: 10, borderRadius: '50%', background: '#a78bfa', display: 'inline-block', boxShadow: '0 0 5px #a78bfa88' }} />}
          {ev.active && <span title="Weekend Event active" style={{ width: 10, height: 10, borderRadius: '50%', background: '#fbbf24', display: 'inline-block', boxShadow: '0 0 5px #fbbf2488' }} />}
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
