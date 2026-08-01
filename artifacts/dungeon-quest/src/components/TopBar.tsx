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

/* ── EventCard — accent-stripe RPG status panel ─────────────── */
interface EventCardProps {
  icon: string;
  name: string;
  value: string;
  timer?: string;
  active: boolean;
  /** CSS color string for the accent stripe and text highlights */
  accent: string;
  /** rgba string for the active background tint */
  tint: string;
  onClick: () => void;
}

function EventCard({ icon, name, value, timer, active, accent, tint, onClick }: EventCardProps) {
  return (
    <button
      onClick={onClick}
      style={{ background: 'none', border: 'none', padding: 0, cursor: 'pointer', display: 'block' }}
    >
      <div
        style={{
          display: 'flex',
          alignItems: 'stretch',
          borderRadius: '3px',
          overflow: 'hidden',
          whiteSpace: 'nowrap',
          boxShadow: active
            ? `0 0 14px ${tint.replace('0.', '0.3').replace(', 0.', ', 0.3')}, inset 0 0 30px ${tint}`
            : 'none',
          border: `1px solid ${active ? accent.replace(')', ', 0.38)').replace('rgb', 'rgba') : 'rgba(255,255,255,0.06)'}`,
          background: active ? tint : 'rgba(8,5,16,0.72)',
          transition: 'box-shadow 0.4s, background 0.4s, border-color 0.4s',
        }}
      >
        {/* Left accent stripe */}
        <div style={{
          width: '3px',
          flexShrink: 0,
          background: active ? accent : 'rgba(255,255,255,0.08)',
          boxShadow: active ? `0 0 8px ${accent}` : 'none',
          transition: 'background 0.4s, box-shadow 0.4s',
        }} />

        {/* Icon */}
        <div style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          padding: '0 7px',
          fontSize: '15px', lineHeight: 1,
          opacity: active ? 1 : 0.28,
          transition: 'opacity 0.4s',
        }}>
          {icon}
        </div>

        {/* Vertical divider */}
        <div style={{
          width: '1px', alignSelf: 'stretch',
          background: active ? `${accent}44` : 'rgba(255,255,255,0.05)',
          flexShrink: 0,
        }} />

        {/* Text block */}
        <div style={{
          display: 'flex', flexDirection: 'column', justifyContent: 'center',
          gap: '1px', padding: '5px 10px 5px 8px', minWidth: 0,
        }}>
          {/* Name row */}
          <span style={{
            fontSize: '9px', fontWeight: 900, letterSpacing: '0.15em',
            textTransform: 'uppercase',
            color: active ? accent : 'rgba(255,255,255,0.22)',
            transition: 'color 0.4s',
          }}>
            {name}
          </span>
          {/* Hairline separator */}
          <div style={{
            height: '1px', margin: '1px 0',
            background: active ? `${accent}30` : 'rgba(255,255,255,0.05)',
          }} />
          {/* Value + timer row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{
              fontSize: '11px', fontWeight: 600,
              color: active ? '#dde6f0' : 'rgba(255,255,255,0.22)',
              transition: 'color 0.4s',
            }}>
              {value}
            </span>
            {timer && (
              <span style={{
                fontSize: '11px', fontWeight: 800,
                color: active ? accent : 'rgba(255,255,255,0.18)',
                fontVariantNumeric: 'tabular-nums',
                display: 'inline-block', minWidth: '6ch', textAlign: 'right',
                transition: 'color 0.4s',
              }}>
                {timer}
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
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

  // suppress unused-variable warnings
  void onOptions; void optionsOpen; void speedMultiplier; void onSpeedChange;
  void announcementsEnabled; void shadowMode; void onShadowToggle;
  const goEvent = onEventClick ?? (() => {});

  const mw         = getMeadowWindowInfo();
  const meadowTest = getMeadowTestEventInfo();
  const omega      = useOmegaBoost();
  const boost      = useGlobalBoost();
  const ev         = getEventCountdown();

  /* ── Left petal cards: Meadow + Crit-Fit ─── */
  const meadowCard = (
    <EventCard
      icon="🌿" name="Meadow Event"
      active={mw.active}
      value={mw.active ? 'Open · Weakened Enemies' : `starts ${mw.startsIn}`}
      timer={mw.active && mw.endsIn ? mw.endsIn : undefined}
      accent="#4ade80" tint="rgba(20,90,40,0.18)"
      onClick={() => goEvent('meadow')}
    />
  );

  const critfitActive = gatherEvent.active && gatherEvent.remainingMs > 0;
  const critfitCard = (
    <EventCard
      icon="🏋️" name="Thu Night Crit-Fit"
      active={critfitActive}
      value={critfitActive ? '+50% Base Crit · Gathering' : 'Thu 7pm – Fri 7pm ET'}
      timer={critfitActive ? fmtRemaining(gatherEvent.remainingMs) : undefined}
      accent="#a78bfa" tint="rgba(100,40,200,0.16)"
      onClick={() => goEvent('critfit')}
    />
  );

  /* ── Right petal cards: Weekend + Boost (if active) + Omega ─── */
  const weekendCard = (
    <EventCard
      icon="🌙" name="Weekend Event"
      active={ev.active}
      value={ev.active ? '+75% XP · ×2 Gold' : 'Fri 5pm – Sun 11pm ET'}
      timer={ev.active ? ev.endsIn : undefined}
      accent="#fbbf24" tint="rgba(140,90,0,0.18)"
      onClick={() => goEvent('boost')}
    />
  );

  const boostCard = boost.active ? (
    <EventCard
      icon="⚡" name="Personal Boost"
      active={true}
      value="Speed ×6 Active"
      timer={fmtRemaining(boost.remainingMs)}
      accent="#c084fc" tint="rgba(110,40,210,0.18)"
      onClick={() => goEvent('boost')}
    />
  ) : null;

  const omegaLabel = omega.active
    ? `${omega.lastNode || 'Gathering'} · ×10 XP${omega.stacks > 1 ? ` ×${omega.stacks}` : ''}`
    : 'Fires on omega gather';
  const omegaCard = (
    <EventCard
      icon="⚡" name="Omega ×10"
      active={omega.active}
      value={omegaLabel}
      timer={omega.active ? fmtRemaining(omega.remainingMs) : undefined}
      accent="#fde047" tint="rgba(160,120,0,0.16)"
      onClick={() => goEvent('omega')}
    />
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
        <div style={{ transform: 'translateY(-5px) rotate(-1.5deg)', transformOrigin: 'right center' }}>
          {meadowCard}
        </div>
        <div style={{ transform: 'translateY(5px) rotate(1.5deg)', transformOrigin: 'right center' }}>
          {critfitCard}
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
        <div style={{ transform: 'translateY(-5px) rotate(1.5deg)', transformOrigin: 'left center' }}>
          {weekendCard}
        </div>
        {boostCard && (
          <div style={{ transform: 'translateY(0)', transformOrigin: 'left center' }}>
            {boostCard}
          </div>
        )}
        <div style={{ transform: `translateY(${boostCard ? 5 : 0}px) rotate(-1.5deg)`, transformOrigin: 'left center' }}>
          {omegaCard}
        </div>
      </div>

      {/* ── Mobile: scrolling card row ── */}
      <div
        className="topbar-center flex md:hidden items-center gap-1.5 px-3 min-w-0 flex-1 overflow-x-auto"
        style={{ scrollbarWidth: 'none' }}
      >
        {meadowCard}
        {critfitCard}
        {weekendCard}
        {boostCard}
        {omegaCard}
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
