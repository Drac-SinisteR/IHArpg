import React, { useState, useEffect } from 'react';
import { useGame } from '@/game/useGame';
import { useGlobalBoost } from '@/hooks/useGlobalBoost';
import { getMeadowWindowInfo, getMeadowTestEventInfo } from '@/lib/meadowWindowUtils';
import { useOmegaBoost } from '@/hooks/useOmegaBoost';
import { ZONES } from '@/game/data';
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
  boost:  { bg: 'rgba(100,35,195,0.13)',border: 'rgba(147,51,234,0.58)', glow: '0 0 8px rgba(147,51,234,0.22)' },
  gold:   { bg: 'rgba(180,130,0,0.11)', border: 'rgba(234,179,8,0.52)',  glow: '0 0 8px rgba(234,179,8,0.18)' },
  green:  { bg: 'rgba(15,90,40,0.11)',  border: 'rgba(74,222,128,0.48)', glow: '0 0 8px rgba(74,222,128,0.18)' },
  purple: { bg: 'rgba(90,25,195,0.14)', border: 'rgba(167,139,250,0.55)',glow: '0 0 10px rgba(167,139,250,0.2)' },
  amber:  { bg: 'rgba(140,90,0,0.14)',  border: 'rgba(251,191,36,0.52)', glow: '0 0 8px rgba(251,191,36,0.18)' },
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

/* Fixed-width timer span — prevents pill from resizing as digits change */
function Timer({ text, color }: { text: string; color?: string }) {
  return (
    <span style={{
      fontSize: '11px', fontWeight: 600, color: color ?? '#9880b8',
      fontVariantNumeric: 'tabular-nums',
      display: 'inline-block', minWidth: '6ch', textAlign: 'right',
    }}>
      {text}
    </span>
  );
}

const TAG  = { fontSize: '11px', fontWeight: 900, letterSpacing: '0.09em', textTransform: 'uppercase' as const };
const VAL  = { fontSize: '12px', fontWeight: 700 };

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

  // suppress unused-variable warnings
  void onOptions; void optionsOpen; void speedMultiplier; void onSpeedChange;
  void announcementsEnabled; void shadowMode; void onShadowToggle;
  const goEvent = onEventClick ?? (() => {});

  const mw         = getMeadowWindowInfo();
  const meadowTest = getMeadowTestEventInfo();
  const omega      = useOmegaBoost();
  const boost      = useGlobalBoost();
  const ev         = getEventCountdown();

  /* ── Left petal pills: Meadow + Crit-Fit ─── */
  const meadowPill = (
    <button className="text-left" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }} onClick={() => goEvent('meadow')}>
      {mw.active ? (
        <Pill v="green">
          <span style={{ ...TAG, color: '#4ade80' }}>🌿 Meadow Event</span>
          <span style={{ ...VAL, color: '#86efac' }}>Open · Weakened</span>
          {mw.endsIn && <Timer text={mw.endsIn + ' left'} color="#4ade80" />}
        </Pill>
      ) : (
        <Pill v="dim">
          <span style={{ fontSize: '11px', fontWeight: 600, color: '#2a6040' }}>🌿 Meadow Event</span>
          <span style={{ ...VAL, color: '#3a7050' }}>starts {mw.startsIn}</span>
        </Pill>
      )}
    </button>
  );

  const critfitPill = (
    <button className="text-left" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }} onClick={() => goEvent('critfit')}>
      {gatherEvent.active && gatherEvent.remainingMs > 0 ? (
        <Pill v="purple">
          <span style={{ ...TAG, color: '#c4b5fd' }}>🏋️ Crit-Fit</span>
          <span style={{ ...VAL, color: '#fde047' }}>+50% Base Crit (Gathering)</span>
          <Timer text={fmtRemaining(gatherEvent.remainingMs) + ' left'} color="#a78bfa" />
        </Pill>
      ) : (
        <Pill v="dim">
          <span style={{ fontSize: '11px', fontWeight: 600, color: '#5040a0' }}>🏋️ Crit-Fit</span>
          <span style={{ ...VAL, color: '#6050b0' }}>Thu 7pm – Fri 7pm ET</span>
        </Pill>
      )}
    </button>
  );

  /* ── Right petal pills: Weekend + Boost (if active) + Omega ─── */
  const weekendPill = (
    <button className="text-left" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }} onClick={() => goEvent('boost')}>
      {ev.active ? (
        <Pill v="amber">
          <span style={{ ...TAG, color: '#fbbf24' }}>🌙 Weekend Event</span>
          <span style={{ ...VAL, color: '#fde068' }}>+75% XP · ×2 Gold</span>
          <Timer text={ev.endsIn + ' left'} color="#fbbf24" />
        </Pill>
      ) : (
        <Pill v="dim">
          <span style={{ fontSize: '11px', fontWeight: 600, color: '#5a4010' }}>🌙 Weekend Event</span>
          <span style={{ ...VAL, color: '#6b5020' }}>Fri 5pm – Sun 11pm ET</span>
        </Pill>
      )}
    </button>
  );

  const boostPill = boost.active ? (
    <button className="text-left" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }} onClick={() => goEvent('boost')}>
      <Pill v="boost">
        <span style={{ ...TAG, color: '#c084fc' }}>⚡ Personal Boost</span>
        <span style={{ ...VAL, color: '#e9d5ff' }}>Speed ×6 Active</span>
        <Timer text={fmtRemaining(boost.remainingMs) + ' left'} color="#a855f7" />
      </Pill>
    </button>
  ) : null;

  const omegaPill = (
    <button className="text-left" style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer' }} onClick={() => goEvent('omega')}>
      {omega.active ? (
        <Pill v="gold">
          <span style={{ ...TAG, color: '#fde047' }}>⚡ Omega ×10</span>
          <span style={{ ...VAL, color: '#fbbf24' }}>{omega.lastNode || 'Gathering'} · ×10 XP</span>
          <Timer text={fmtRemaining(omega.remainingMs)} color="#fde047" />
          {omega.stacks > 1 && (
            <span style={{ fontSize: '10px', fontWeight: 700, color: 'rgba(253,224,71,0.7)' }}>×{omega.stacks}</span>
          )}
        </Pill>
      ) : (
        <Pill v="dim">
          <span style={{ fontSize: '11px', fontWeight: 600, color: '#5a4a10' }}>⚡ Omega ×10</span>
          <span style={{ ...VAL, color: '#6b5820' }}>Fires on omega gather</span>
        </Pill>
      )}
    </button>
  );

  return (
    <div
      className="topbar-shell flex-shrink-0 flex items-center justify-center border-b"
      style={{
        background: 'linear-gradient(180deg, #0a0612 0%, #07040e 100%)',
        borderColor: 'rgba(120,35,185,0.48)',
        boxShadow: '0 1px 0 rgba(180,20,80,0.18)',
        overflow: 'visible',
        position: 'relative',
      }}
    >

      {/* ── Left petals: Meadow + Crit-Fit ── */}
      <div
        className="hidden md:flex flex-col justify-center items-end gap-[4px]"
        style={{ marginRight: '20px', zIndex: 1 }}
      >
        {/* Meadow — fans slightly upward */}
        <div style={{ transform: 'translateY(-5px) rotate(-1.5deg)', transformOrigin: 'right center' }}>
          {meadowPill}
        </div>
        {/* Crit-Fit — fans slightly downward */}
        <div style={{ transform: 'translateY(5px) rotate(1.5deg)', transformOrigin: 'right center' }}>
          {critfitPill}
        </div>
      </div>

      {/* ── Center: IHA logo — overflows header by ~15px top and bottom ── */}
      <div
        className="topbar-logo hidden md:block relative flex-shrink-0"
        style={{ width: '258px', height: '142px', overflow: 'visible', zIndex: 2 }}
      >
        <img
          src={`${import.meta.env.BASE_URL}game-logo.webp`}
          alt="Incremental Hero Adventure"
          className="select-none pointer-events-none"
          style={{
            position: 'absolute',
            top: '50%',
            left: '50%',
            transform: 'translate(-50%, -50%)',
            height: '172px',
            width: 'auto',
            filter: 'drop-shadow(0 0 24px rgba(201,162,39,0.40)) drop-shadow(0 6px 20px rgba(0,0,0,0.85))',
          }}
        />
      </div>

      {/* ── Right petals: Weekend + Boost (if active) + Omega ── */}
      <div
        className="hidden md:flex flex-col justify-center items-start gap-[4px]"
        style={{ marginLeft: '20px', zIndex: 1 }}
      >
        {/* Weekend — fans slightly upward */}
        <div style={{ transform: 'translateY(-5px) rotate(1.5deg)', transformOrigin: 'left center' }}>
          {weekendPill}
        </div>
        {/* Personal Boost — center, only when active */}
        {boostPill && (
          <div style={{ transform: 'translateY(0)', transformOrigin: 'left center' }}>
            {boostPill}
          </div>
        )}
        {/* Omega — fans slightly downward */}
        <div style={{ transform: `translateY(${boostPill ? 5 : 0}px) rotate(-1.5deg)`, transformOrigin: 'left center' }}>
          {omegaPill}
        </div>
      </div>

      {/* ── Mobile: scrolling pill row ── */}
      <div
        className="topbar-center flex md:hidden items-center gap-1.5 px-3 min-w-0 flex-1 overflow-x-auto"
        style={{ scrollbarWidth: 'none' }}
      >
        {meadowPill}
        {critfitPill}
        {weekendPill}
        {boostPill}
        {omegaPill}
      </div>

      {/* ── Mobile activity dots ── */}
      <div className="flex md:hidden items-center gap-1.5 px-3 flex-shrink-0">
        <span title={mw.active ? 'Meadow Event open' : `Meadow starts ${mw.startsIn}`}
          style={{ width: 10, height: 10, borderRadius: '50%', background: mw.active ? '#4ade80' : '#0d2018', display: 'inline-block', boxShadow: mw.active ? '0 0 5px #4ade8088' : 'none' }} />
        {meadowTest.active && <span title="Crit Testing Event"
          style={{ width: 10, height: 10, borderRadius: '50%', background: '#a78bfa', display: 'inline-block', boxShadow: '0 0 5px #a78bfa88' }} />}
        {ev.active && <span title="Weekend Event active"
          style={{ width: 10, height: 10, borderRadius: '50%', background: '#fbbf24', display: 'inline-block', boxShadow: '0 0 5px #fbbf2488' }} />}
        {omega.active && <span title="Omega ×10 active"
          style={{ width: 10, height: 10, borderRadius: '50%', background: '#fde047', display: 'inline-block', boxShadow: '0 0 5px #fde04788' }} />}
      </div>

    </div>
  );
});
