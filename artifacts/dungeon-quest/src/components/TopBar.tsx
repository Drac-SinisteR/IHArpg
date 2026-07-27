import React, { useState, useEffect } from 'react';
import { useGame } from '@/game/useGame';
import { fmtN } from '@/lib/utils';
import { useGlobalBoost } from '@/hooks/useGlobalBoost';
import { getEventCountdown } from '@/lib/eventUtils';
import { getMeadowWindowInfo, getMeadowTestEventInfo } from '@/lib/meadowWindowUtils';
import { ZONES } from '@/game/data';
import { CloudSaveStatus } from './CloudSaveStatus';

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
  announcementsEnabled: boolean;
  shadowMode: boolean;
  onShadowToggle: () => void;
}

export const TopBar = React.memo(function TopBar({ onOptions, optionsOpen, speedMultiplier, onSpeedChange, announcementsEnabled, shadowMode, onShadowToggle }: TopBarProps) {
  const { state, playerBoost } = useGame();
  const { player } = state;
  const { active: boostActive, remainingMs: boostRemainingMs, activate: activateBoost } = useGlobalBoost();
  const zoneId = state.zone?.zoneId ?? 0;
  const zoneData = ZONES[zoneId];
  const [, setTick] = useState(0);

  useEffect(() => {
    const id = setInterval(() => setTick(n => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  const isBoostDev = player.name === 'DracSinisteR' || player.name === 'SilverDragoN';
  const isSpeedDev = player.name === '1ManMonsteR' || player.name === 'SilverDragoN' || player.name === 'DracSinisteR';

  const ev = getEventCountdown();
  const mw = getMeadowWindowInfo();
  const meadowTest = getMeadowTestEventInfo();

  return (
    <div
      className="topbar-shell flex-shrink-0 flex items-center gap-0 border-b"
      style={{
        background: '#0d1117',
        borderColor: 'rgba(50,65,85,0.5)',
      }}
    >
      {/* Center — logo + events + boosts */}
      <div className="topbar-center flex-1 flex items-center gap-3 px-4 min-w-0 overflow-hidden">

        {/* Game logo — moved from left column into center header */}
        <img
          src={`${import.meta.env.BASE_URL}game-logo.webp`}
          alt="Incremental Hero Adventure"
          style={{ height: '124px', width: 'auto', objectFit: 'contain', flexShrink: 0 }}
          className="select-none hidden md:block"
        />

        {/* ── Desktop: full event pills ── */}
        <div className="hidden md:flex flex-col justify-center gap-1">

          {/* Meadow Testing Event */}
          {meadowTest.active && (
            <div
              className="flex items-center gap-1.5 px-2.5 py-0.5 rounded border"
              style={{
                background: 'rgba(109,40,217,0.12)',
                borderColor: 'rgba(167,139,250,0.45)',
                boxShadow: '0 0 10px rgba(167,139,250,0.12)',
              }}
            >
              <span className="text-[12px]">🧪</span>
              <span className="text-[12px] font-black uppercase tracking-wider" style={{ color: '#c4b5fd' }}>Meadow Testing Event</span>
              <span className="text-[11px] font-semibold" style={{ color: '#fde047' }}>· All Players Invited ·</span>
              <span className="text-[12px] tabular-nums font-bold" style={{ color: '#a78bfa' }}>{meadowTest.endsIn} left</span>
            </div>
          )}

          {announcementsEnabled && ev.active ? (
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded border"
              style={{ background: 'rgba(245,158,11,0.07)', borderColor: 'rgba(245,158,11,0.25)' }}>
              <span className="text-[12px] font-bold uppercase tracking-wider" style={{ color: '#fbbf24' }}>🌙 Weekend Event</span>
              <span className="text-[12px] font-semibold" style={{ color: '#f59e0b' }}>×5 XP &amp; Gold</span>
              <span className="text-[12px] tabular-nums" style={{ color: '#b8c8d8' }}>ends {ev.endsIn}</span>
            </div>
          ) : announcementsEnabled ? (
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded border"
              style={{ background: 'rgba(22,30,40,0.6)', borderColor: 'rgba(50,65,85,0.45)' }}>
              <span className="text-[12px] font-semibold" style={{ color: '#5a7080' }}>🌙 Next event in</span>
              <span className="text-[12px] tabular-nums font-bold" style={{ color: '#8aaac8' }}>{ev.startsIn}</span>
            </div>
          ) : null}

          {announcementsEnabled && boostActive && (
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded border"
              style={{ background: 'rgba(99,102,241,0.1)', borderColor: 'rgba(99,102,241,0.3)' }}>
              <span className="text-[12px] font-bold uppercase tracking-wider" style={{ color: '#a5b4fc' }}>⚡ IHA Boost</span>
              <span className="text-[12px] font-semibold" style={{ color: '#818cf8' }}>×6 Game Speed</span>
              <span className="text-[12px] tabular-nums" style={{ color: '#5a7080' }}>{fmtRemaining(boostRemainingMs)}</span>
            </div>
          )}

          {playerBoost?.active && (
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded border"
              style={{ background: 'rgba(234,179,8,0.10)', borderColor: 'rgba(234,179,8,0.35)' }}>
              <span className="text-[12px] font-bold uppercase tracking-wider" style={{ color: '#fde047' }}>⭐ Personal Boost</span>
              <span className="text-[12px] font-semibold" style={{ color: '#fbbf24' }}>
                {playerBoost.xpMultiplier > 1 && playerBoost.goldMultiplier > 1
                  ? `×${playerBoost.xpMultiplier} XP & ×${playerBoost.goldMultiplier} Gold`
                  : playerBoost.xpMultiplier > 1
                    ? `×${playerBoost.xpMultiplier} XP`
                    : `×${playerBoost.goldMultiplier} Gold`}
              </span>
              <span className="text-[12px] tabular-nums" style={{ color: '#5a7080' }}>{fmtRemaining(playerBoost.remainingMs)}</span>
            </div>
          )}

          {announcementsEnabled && mw.active ? (
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded border"
              style={{ background: 'rgba(74,222,128,0.07)', borderColor: 'rgba(74,222,128,0.30)' }}>
              <span className="text-[12px] font-bold uppercase tracking-wider" style={{ color: '#4ade80' }}>🌿 {mw.windowLabel}</span>
              <span className="text-[12px] font-semibold" style={{ color: '#86efac' }}>Gather · No Combat</span>
              {mw.endsIn && <span className="text-[12px] tabular-nums" style={{ color: '#b8c8d8' }}>ends in {mw.endsIn}</span>}
            </div>
          ) : announcementsEnabled ? (
            <div className="flex items-center gap-1.5 px-2.5 py-0.5 rounded border"
              style={{ background: 'rgba(22,30,40,0.6)', borderColor: 'rgba(50,65,85,0.45)' }}>
              <span className="text-[12px] font-semibold" style={{ color: '#5a7080' }}>🌿 Meadow opens in</span>
              <span className="text-[12px] tabular-nums font-bold" style={{ color: '#8aaac8' }}>{mw.startsIn}</span>
              <span className="text-[12px] font-medium" style={{ color: '#5a7080' }}>({mw.nextWindowLabel})</span>
            </div>
          ) : null}
        </div>

        {/* ── Mobile / tight: colored status dots ── */}
        <div className="flex md:hidden items-center gap-1.5 flex-wrap">
          {meadowTest.active && (
            <span title="Meadow Testing Event" style={{ width: 10, height: 10, borderRadius: '50%', background: '#a78bfa', display: 'inline-block', boxShadow: '0 0 5px #a78bfa88' }} />
          )}
          {announcementsEnabled && (
            <span
              title={ev.active ? 'Weekend Event active' : `Next event in ${ev.startsIn}`}
              style={{ width: 10, height: 10, borderRadius: '50%', background: ev.active ? '#fbbf24' : '#334155', display: 'inline-block', boxShadow: ev.active ? '0 0 5px #fbbf2488' : 'none' }}
            />
          )}
          {announcementsEnabled && boostActive && (
            <span title="IHA Boost active" style={{ width: 10, height: 10, borderRadius: '50%', background: '#818cf8', display: 'inline-block', boxShadow: '0 0 5px #818cf888' }} />
          )}
          {playerBoost?.active && (
            <span title="Personal Boost active" style={{ width: 10, height: 10, borderRadius: '50%', background: '#fde047', display: 'inline-block', boxShadow: '0 0 5px #fde04788' }} />
          )}
          {announcementsEnabled && (
            <span
              title={mw.active ? `${mw.windowLabel} open` : `Meadow opens in ${mw.startsIn}`}
              style={{ width: 10, height: 10, borderRadius: '50%', background: mw.active ? '#4ade80' : '#1e3a2a', display: 'inline-block', boxShadow: mw.active ? '0 0 5px #4ade8088' : 'none' }}
            />
          )}
        </div>

      </div>

      {/* Right — shadow + BETA notice + dev controls */}
      <div className="topbar-right flex flex-col items-end justify-center gap-1.5 px-3 h-full">
        {/* Shadow + BETA — side by side, same size */}
        <div className="flex items-stretch gap-1.5">
          <button
            onClick={onShadowToggle}
            title={shadowMode ? 'Lift the Shadow' : 'Cast Shadow'}
            className="relative flex items-center gap-1.5 px-2.5 py-1 rounded border transition-all active:scale-95"
            style={{
              background: shadowMode
                ? 'radial-gradient(circle at 40% 35%, #2a0000 0%, #060000 100%)'
                : 'rgba(30,0,0,0.55)',
              borderColor: shadowMode ? 'rgba(255,30,30,0.75)' : 'rgba(150,20,20,0.5)',
              boxShadow: shadowMode
                ? '0 0 10px 3px rgba(220,0,0,0.45), inset 0 0 8px rgba(255,40,40,0.12)'
                : '0 0 6px 1px rgba(160,0,0,0.25)',
              animation: shadowMode ? 'shadowPulse 1.6s ease-in-out infinite' : 'shadowIdlePulse 3s ease-in-out infinite',
              transition: 'box-shadow 0.4s ease, background 0.4s ease, border-color 0.4s ease',
            }}
          >
            {shadowMode && (
              <span style={{
                position: 'absolute',
                top: -4,
                right: -4,
                width: 8,
                height: 8,
                borderRadius: '50%',
                background: '#ff3333',
                boxShadow: '0 0 6px 2px rgba(255,50,50,0.8)',
                animation: 'shadowDotPulse 1.2s ease-in-out infinite',
                border: '1px solid rgba(255,100,100,0.6)',
              }} />
            )}
            <span style={{
              fontSize: '13px',
              lineHeight: 1,
              filter: shadowMode
                ? 'drop-shadow(0 0 4px rgba(255,60,60,0.9))'
                : 'drop-shadow(0 0 3px rgba(200,20,20,0.6))',
            }}>🌑</span>
            <span style={{
              fontSize: '11px',
              fontWeight: 900,
              letterSpacing: '0.08em',
              textTransform: 'uppercase',
              color: shadowMode ? '#ff5555' : '#cc2222',
              textShadow: shadowMode ? '0 0 6px rgba(255,60,60,0.8)' : '0 0 4px rgba(180,20,20,0.5)',
            }}>{shadowMode ? 'Resume' : 'Shadow'}</span>
          </button>

          {/* BETA refresh reminder */}
          <div className="flex items-center gap-1.5 px-2.5 py-1 rounded border"
            style={{ background: 'rgba(239,68,68,0.10)', borderColor: 'rgba(239,68,68,0.40)' }}>
            <span style={{ fontSize: '13px', lineHeight: 1 }}>🔄</span>
            <span style={{ fontSize: '11px', fontWeight: 900, letterSpacing: '0.08em', textTransform: 'uppercase', color: '#fca5a5' }}>BETA</span>
            <span style={{ fontSize: '11px', fontWeight: 600, color: '#f87171' }}>Refresh often!</span>
          </div>
        </div>
        <CloudSaveStatus />
        <div className="flex items-center gap-1">
          {isBoostDev && (
            <button
              onClick={() => activateBoost(player.name)}
              className="px-2 py-1 rounded text-[12px] font-bold border transition-all"
              style={{
                background: 'rgba(99,102,241,0.1)',
                borderColor: 'rgba(99,102,241,0.3)',
                color: '#a5b4fc',
              }}
            >
              {boostActive ? `⚡ ${fmtRemaining(boostRemainingMs)}` : '⚡ BOOST'}
            </button>
          )}
          {isSpeedDev && (
            <div className="flex items-center gap-0.5">
              {SPEED_STEPS.map(s => {
                const active = speedMultiplier === s;
                return (
                  <button key={s} onClick={() => onSpeedChange(s)}
                    className="text-[12px] font-bold px-1.5 py-0.5 rounded transition-all"
                    style={{
                      background: active ? 'rgba(245,158,11,0.2)' : 'transparent',
                      color: active ? '#f59e0b' : '#5a7080',
                      border: active ? '1px solid rgba(245,158,11,0.4)' : '1px solid transparent',
                    }}
                  >
                    {s === 1 ? '1×' : `×${s}`}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
});
