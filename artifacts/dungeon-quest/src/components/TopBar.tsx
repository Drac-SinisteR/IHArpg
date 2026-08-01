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

/* ── Flat corner card ────────────────────────────────────────── */
type Corner = 'tl' | 'bl' | 'tr' | 'br';

interface CornerCardProps {
  icon: string;
  name: string;
  value: string;
  timer?: string;
  active: boolean;
  accent: string;        // hex color
  accentAlpha: string;   // rgba bg tint e.g. "rgba(20,90,40,0.14)"
  corner: Corner;
  onClick: () => void;
}

/* Each card is half the header height (71px = 142 / 2), pushed to its corner */
const CARD_H = 71;

function CornerCard({ icon, name, value, timer, active, accent, accentAlpha, corner, onClick }: CornerCardProps) {
  const isTop   = corner === 'tl' || corner === 'tr';
  const isLeft  = corner === 'tl' || corner === 'bl';

  /* Inner-edge separator — thin line on the edge facing the center */
  const innerV: React.CSSProperties = isLeft
    ? { borderRight: `1px solid ${active ? accent + '55' : 'rgba(255,255,255,0.07)'}` }
    : { borderLeft:  `1px solid ${active ? accent + '55' : 'rgba(255,255,255,0.07)'}` };
  const innerH: React.CSSProperties = isTop
    ? { borderBottom: `1px solid ${active ? accent + '55' : 'rgba(255,255,255,0.07)'}` }
    : { borderTop:    `1px solid ${active ? accent + '55' : 'rgba(255,255,255,0.07)'}` };

  return (
    <button
      onClick={onClick}
      className="hidden md:flex flex-col justify-center"
      style={{
        position: 'absolute',
        ...(isTop  ? { top:    0 } : { bottom: 0 }),
        ...(isLeft ? { left:   0 } : { right:  0 }),
        width: '190px',
        height: `${CARD_H}px`,
        padding: '0 14px',
        background: active ? accentAlpha : 'rgba(8,5,16,0.55)',
        ...innerV,
        ...innerH,
        borderRadius: 0,
        gap: '3px',
        cursor: 'pointer',
        transition: 'background 0.35s',
        /* suppress button defaults */
        outline: 'none',
        border: 'none',
        /* re-apply inner borders (button border reset clobbers them) */
        ...innerV,
        ...innerH,
      }}
    >
      {/* Icon + name row */}
      <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
        <span style={{ fontSize: '13px', lineHeight: 1, opacity: active ? 1 : 0.3 }}>{icon}</span>
        <span style={{
          fontSize: '9px', fontWeight: 900, letterSpacing: '0.16em',
          textTransform: 'uppercase',
          color: active ? accent : 'rgba(255,255,255,0.25)',
          transition: 'color 0.35s',
        }}>
          {name}
        </span>
      </div>

      {/* Flat divider */}
      <div style={{
        height: '1px',
        background: active ? accent + '35' : 'rgba(255,255,255,0.05)',
        transition: 'background 0.35s',
      }} />

      {/* Value + timer row */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '6px' }}>
        <span style={{
          fontSize: '11px', fontWeight: 600,
          color: active ? '#dde6f0' : 'rgba(255,255,255,0.22)',
          transition: 'color 0.35s',
          overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1,
        }}>
          {value}
        </span>
        {timer && (
          <span style={{
            fontSize: '11px', fontWeight: 800,
            color: active ? accent : 'rgba(255,255,255,0.15)',
            fontVariantNumeric: 'tabular-nums',
            flexShrink: 0, minWidth: '5.5ch', textAlign: 'right',
            transition: 'color 0.35s',
          }}>
            {timer}
          </span>
        )}
      </div>
    </button>
  );
}

export const TopBar = React.memo(function TopBar({
  onOptions, optionsOpen, speedMultiplier, onSpeedChange,
  announcementsEnabled, shadowMode, onShadowToggle, onEventClick,
}: TopBarProps) {
  const { state, gatherEvent } = useGame();
  const zoneId = state.zone?.zoneId ?? 0;
  void ZONES[zoneId];
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick(n => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  void onOptions; void optionsOpen; void speedMultiplier; void onSpeedChange;
  void announcementsEnabled; void shadowMode; void onShadowToggle;
  const goEvent = onEventClick ?? (() => {});

  const mw         = getMeadowWindowInfo();
  const meadowTest = getMeadowTestEventInfo();
  const omega      = useOmegaBoost();
  const boost      = useGlobalBoost();
  const ev         = getEventCountdown();

  const critfitActive = gatherEvent.active && gatherEvent.remainingMs > 0;

  return (
    <div
      className="topbar-shell flex-shrink-0 border-b"
      style={{
        position: 'relative',
        background: 'linear-gradient(180deg, #0a0612 0%, #07040e 100%)',
        borderColor: 'rgba(120,35,185,0.48)',
        boxShadow: '0 1px 0 rgba(180,20,80,0.18)',
        overflow: 'visible',
      }}
    >

      {/* ── Top-left: Meadow Event ── */}
      <CornerCard
        icon="🌿" name="Meadow Event" corner="tl"
        active={mw.active}
        value={mw.active ? 'Open · Weakened Enemies' : `starts ${mw.startsIn}`}
        timer={mw.active && mw.endsIn ? mw.endsIn : undefined}
        accent="#4ade80" accentAlpha="rgba(20,90,40,0.18)"
        onClick={() => goEvent('meadow')}
      />

      {/* ── Bottom-left: Thu Night Crit-Fit ── */}
      <CornerCard
        icon="🏋️" name="Thu Crit-Fit" corner="bl"
        active={critfitActive}
        value={critfitActive ? '+50% Base Crit · Gathering' : 'Thu 7pm – Fri 7pm ET'}
        timer={critfitActive ? fmtRemaining(gatherEvent.remainingMs) : undefined}
        accent="#a78bfa" accentAlpha="rgba(100,40,200,0.16)"
        onClick={() => goEvent('critfit')}
      />

      {/* ── Top-right: Weekend Event ── */}
      <CornerCard
        icon="🌙" name="Weekend Event" corner="tr"
        active={ev.active}
        value={ev.active ? '+75% XP · ×2 Gold' : 'Fri 5pm – Sun 11pm ET'}
        timer={ev.active ? ev.endsIn : undefined}
        accent="#fbbf24" accentAlpha="rgba(140,90,0,0.18)"
        onClick={() => goEvent('boost')}
      />

      {/* ── Bottom-right: Omega ×10 ── */}
      <CornerCard
        icon="⚡" name="Omega ×10" corner="br"
        active={omega.active}
        value={omega.active
          ? `${omega.lastNode || 'Gathering'} · ×10 XP${omega.stacks > 1 ? ` ×${omega.stacks}` : ''}`
          : 'Fires on omega gather'}
        timer={omega.active ? fmtRemaining(omega.remainingMs) : undefined}
        accent="#fde047" accentAlpha="rgba(160,120,0,0.16)"
        onClick={() => goEvent('omega')}
      />

      {/* ── Center: IHA logo — overflows header by ~15px each side ── */}
      <div
        className="topbar-logo hidden md:flex items-center justify-center"
        style={{
          position: 'absolute',
          top: 0, left: 0, right: 0, bottom: 0,
          pointerEvents: 'none',
          overflow: 'visible',
          zIndex: 2,
        }}
      >
        <img
          src={`${import.meta.env.BASE_URL}game-logo.webp`}
          alt="Incremental Hero Adventure"
          className="select-none"
          style={{
            height: '172px',
            width: 'auto',
            filter: 'drop-shadow(0 0 24px rgba(201,162,39,0.40)) drop-shadow(0 6px 20px rgba(0,0,0,0.85))',
            position: 'relative',
          }}
        />
      </div>

      {/* ── Personal Boost banner — centered, only when active ── */}
      {boost.active && (
        <button
          onClick={() => goEvent('boost')}
          className="hidden md:flex items-center justify-center gap-2"
          style={{
            position: 'absolute',
            bottom: 0,
            left: '50%',
            transform: 'translateX(-50%)',
            background: 'rgba(110,40,210,0.22)',
            borderTop: '1px solid rgba(192,132,252,0.45)',
            borderLeft: '1px solid rgba(192,132,252,0.25)',
            borderRight: '1px solid rgba(192,132,252,0.25)',
            borderBottom: 'none',
            borderRadius: '4px 4px 0 0',
            padding: '3px 14px',
            cursor: 'pointer',
            outline: 'none',
            zIndex: 3,
          }}
        >
          <span style={{ fontSize: '11px' }}>⚡</span>
          <span style={{ fontSize: '10px', fontWeight: 900, letterSpacing: '0.14em', textTransform: 'uppercase', color: '#c084fc' }}>Personal Boost</span>
          <span style={{ fontSize: '11px', fontWeight: 700, color: '#e9d5ff' }}>Speed ×6</span>
          <span style={{ fontSize: '11px', fontWeight: 800, color: '#c084fc', fontVariantNumeric: 'tabular-nums', minWidth: '5.5ch', textAlign: 'right' }}>
            {fmtRemaining(boost.remainingMs)}
          </span>
        </button>
      )}

      {/* ── Mobile: scrolling row ── */}
      <div
        className="topbar-center flex md:hidden items-center gap-1.5 px-3 h-full overflow-x-auto"
        style={{ scrollbarWidth: 'none' }}
      >
        <span style={{ fontSize: '11px', fontWeight: 600, color: mw.active ? '#4ade80' : '#2a5040' }}>🌿 {mw.active ? mw.endsIn : mw.startsIn}</span>
        <span style={{ color: 'rgba(255,255,255,0.12)' }}>·</span>
        <span style={{ fontSize: '11px', fontWeight: 600, color: critfitActive ? '#a78bfa' : '#302060' }}>🏋️ {critfitActive ? fmtRemaining(gatherEvent.remainingMs) : 'Thu'}</span>
        <span style={{ color: 'rgba(255,255,255,0.12)' }}>·</span>
        <span style={{ fontSize: '11px', fontWeight: 600, color: ev.active ? '#fbbf24' : '#403010' }}>🌙 {ev.active ? ev.endsIn : 'Fri'}</span>
        {boost.active && <><span style={{ color: 'rgba(255,255,255,0.12)' }}>·</span><span style={{ fontSize: '11px', fontWeight: 600, color: '#c084fc' }}>⚡ {fmtRemaining(boost.remainingMs)}</span></>}
        <span style={{ color: 'rgba(255,255,255,0.12)' }}>·</span>
        <span style={{ fontSize: '11px', fontWeight: 600, color: omega.active ? '#fde047' : '#403810' }}>⚡ {omega.active ? fmtRemaining(omega.remainingMs) : 'Ω idle'}</span>
      </div>

      {/* ── Mobile activity dots ── */}
      <div className="flex md:hidden items-center gap-1.5 px-3 flex-shrink-0">
        <span style={{ width: 8, height: 8, borderRadius: '50%', background: mw.active ? '#4ade80' : '#0d2018', display: 'inline-block', boxShadow: mw.active ? '0 0 5px #4ade8088' : 'none' }} />
        {meadowTest.active && <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#a78bfa', display: 'inline-block' }} />}
        {ev.active && <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#fbbf24', display: 'inline-block', boxShadow: '0 0 5px #fbbf2488' }} />}
        {omega.active && <span style={{ width: 8, height: 8, borderRadius: '50%', background: '#fde047', display: 'inline-block', boxShadow: '0 0 5px #fde04788' }} />}
      </div>

    </div>
  );
});
