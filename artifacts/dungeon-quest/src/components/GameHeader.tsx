import React, { useState, useRef, useEffect } from 'react';
import { ZONES, BEYOND_ARENA_ID, VOID_ZONE_ID } from '@/game/data';
import { HpBar } from './HpBar';
import { fmtN } from '@/lib/utils';
import { useGlobalStats } from '@/hooks/useGlobalStats';
import { getEventCountdown } from '@/lib/eventUtils';
import { TABS, type Tab } from '@/game/tabs';

function zoneLabel(zoneId: number): string {
  return ZONES[zoneId]?.name ?? `Zone ${zoneId + 1}`;
}

const fmtBig = (n: number): string => {
  if (n >= 1e15) return `${(n / 1e15).toFixed(1)}Q`;
  if (n >= 1e12) return `${(n / 1e12).toFixed(1)}T`;
  if (n >= 1e9)  return `${(n / 1e9).toFixed(1)}B`;
  if (n >= 1e6)  return `${(n / 1e6).toFixed(1)}M`;
  if (n >= 1e3)  return `${(n / 1e3).toFixed(1)}K`;
  return n.toLocaleString();
};

const fmtLvl = (n: number): string => {
  if (n >= 1e6) return `${(n / 1e6).toFixed(2)}M`;
  if (n >= 1e3) return `${(n / 1e3).toFixed(1)}K`;
  return String(n);
};

const fmt = fmtBig;

const SPEED_STEPS = [1, 2, 4, 6, 8, 10] as const;

function fmtRemaining(ms: number): string {
  const s = Math.ceil(ms / 1000);
  const m = Math.floor(s / 60);
  const r = s % 60;
  return m > 0 ? `${m}m ${r.toString().padStart(2, '0')}s` : `${s}s`;
}

interface GameHeaderProps {
  onOptions: () => void;
  optionsOpen: boolean;
  player: { name: string; level: number; xp: number; xpToNext: number; gold: number };
  zone: { zoneId: number; killsInZone: number };
  maxZoneReached: number;
  recordKillsInZone: number;
  pitMode: boolean;
  pitWave: number;
  speedMultiplier?: number;
  onSpeedChange?: (v: number) => void;
  boostActive: boolean;
  boostActivatedBy: string | null;
  boostRemainingMs: number;
  onBoostActivate: (username: string) => Promise<void>;
  activeTab: Tab | null;
  onTabChange: (t: Tab) => void;
  onClear: () => void;
  chatOpen: boolean;
  onChatToggle: () => void;
  skyFortressUnlocked: boolean;
}

export const GameHeader = React.memo(function GameHeader({ onOptions, optionsOpen, player, zone, maxZoneReached, recordKillsInZone, pitMode, pitWave, speedMultiplier = 1, onSpeedChange, boostActive, boostActivatedBy, boostRemainingMs, onBoostActivate, activeTab, onTabChange, onClear, chatOpen, onChatToggle, skyFortressUnlocked }: GameHeaderProps) {
  const [showOnline, setShowOnline] = useState(false);
  const [, setTick] = useState(0);
  const globalStats = useGlobalStats();
  const popupRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  // Tick every second so the event countdown stays live
  useEffect(() => {
    const id = setInterval(() => setTick(n => n + 1), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    if (!showOnline) return;
    function handleClick(e: MouseEvent) {
      if (
        popupRef.current && !popupRef.current.contains(e.target as Node) &&
        btnRef.current && !btnRef.current.contains(e.target as Node)
      ) {
        setShowOnline(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [showOnline]);

  const zoneData = ZONES[zone.zoneId] ?? ZONES[0];
  const killsToAdvance = zoneData.killsToAdvance;
  const { onlinePlayers } = globalStats;

  return (
    <header
      className="w-full z-20 flex-shrink-0"
      style={{
        background: 'linear-gradient(180deg, rgba(10,12,28,0.98) 0%, rgba(15,17,38,0.97) 100%)',
        borderBottom: '1px solid rgba(99,102,241,0.35)',
        boxShadow: '0 2px 20px rgba(0,0,0,0.6), 0 1px 0 rgba(99,102,241,0.2)',
      }}
    >
      {(() => {
        const ev = getEventCountdown();
        return ev.active ? (
          <div
            className="w-full text-center py-0.5 text-[10px] font-black uppercase tracking-[0.2em] event-text-shimmer"
            style={{ background: 'linear-gradient(90deg, transparent, rgba(251,191,36,0.12), transparent)', color: '#fde047', borderBottom: '1px solid rgba(251,191,36,0.2)' }}
          >
            ⚡ BONUS WEEKEND EVENT ACTIVE — ×5 XP &amp; ×5 GOLD ⚡
          </div>
        ) : null;
      })()}

      {boostActive && (
        <div
          className="w-full text-center py-0.5 text-[10px] font-black uppercase tracking-[0.18em]"
          style={{
            background: 'linear-gradient(90deg, transparent, rgba(139,92,246,0.18), transparent)',
            color: '#c4b5fd',
            borderBottom: '1px solid rgba(139,92,246,0.3)',
            textShadow: '0 0 10px rgba(192,132,252,0.7)',
          }}
        >
          ⚡ {boostActivatedBy} ACTIVATED ×6 SPEED BOOST FOR ALL — {fmtRemaining(boostRemainingMs)} REMAINING ⚡
        </div>
      )}
      <div className="header-inner px-4 py-2 grid gap-3 items-center" style={{ gridTemplateColumns: 'minmax(190px,1.1fr) minmax(0,1.4fr) auto minmax(0,2.2fr)' }}>

        {/* ── Left — brand + player stats ── */}
        <div className="flex flex-col gap-1 min-w-0">

          {/* Brand row */}
          <div className="flex items-center gap-1.5">
            <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="IHAsolo" className="w-5 h-5 flex-shrink-0" />
            <span className="text-[11px] font-black tracking-widest uppercase" style={{ color: '#c9a227', textShadow: '0 0 10px rgba(201,162,39,0.7)' }}>
              IHAsolo
            </span>
          </div>

          {/* Name + level pill */}
          <div className="flex items-center gap-1.5 min-w-0">
            <span
              className="text-sm font-black text-white leading-none truncate"
              style={{ textShadow: '0 0 12px rgba(255,255,255,0.3)' }}
            >
              {player.name}
            </span>
            <span
              className="text-[11px] font-black px-2 py-0.5 rounded-full border flex-shrink-0 leading-none"
              style={{
                background: 'rgba(99,102,241,0.25)',
                borderColor: 'rgba(129,140,248,0.6)',
                color: '#a5b4fc',
                textShadow: '0 0 8px rgba(129,140,248,0.8)',
                boxShadow: '0 0 8px rgba(99,102,241,0.3)',
              }}
            >
              Lv {fmtLvl(player.level)}
            </span>
          </div>

          {/* Gold — own row so large numbers never clip */}
          <div className="flex items-center gap-1.5">
            <span className="text-[9px] font-black uppercase tracking-widest text-amber-600/80 flex-shrink-0">💰 Gold</span>
            <span
              className="font-mono font-black text-amber-300 text-sm tabular-nums leading-none truncate"
              style={{ textShadow: '0 0 10px rgba(251,191,36,0.7)' }}
            >
              {fmtBig(player.gold)}
            </span>
          </div>

          {/* XP bar */}
          <div className="header-xp-row mt-0.5">
            <div className="flex justify-between text-[10px] font-semibold mb-0.5">
              <span className="text-indigo-300 font-black">✨ XP</span>
              <span className="font-mono text-slate-300 tabular-nums">{fmtBig(player.xp)}<span className="text-slate-600 mx-0.5">/</span>{fmtBig(player.xpToNext)}</span>
            </div>
            <HpBar current={player.xp} max={player.xpToNext} color="xp" showText={false} size="sm" />
          </div>
        </div>

        {/* Center — zone / pit / beyond */}
        <div
          className="flex flex-col items-center gap-1.5 text-center px-4 py-2 rounded-2xl relative"
          style={{
            background: pitMode
              ? 'linear-gradient(180deg, rgba(120,10,10,0.45) 0%, rgba(60,5,5,0.3) 100%)'
              : zone.zoneId === BEYOND_ARENA_ID
              ? 'linear-gradient(180deg, rgba(120,70,0,0.45) 0%, rgba(60,30,0,0.3) 100%)'
              : zone.zoneId === VOID_ZONE_ID
              ? 'linear-gradient(180deg, rgba(60,5,120,0.5) 0%, rgba(30,0,60,0.3) 100%)'
              : 'linear-gradient(180deg, rgba(8,60,100,0.45) 0%, rgba(4,20,50,0.3) 100%)',
            border: pitMode
              ? '1px solid rgba(239,68,68,0.45)'
              : zone.zoneId === BEYOND_ARENA_ID
              ? '1px solid rgba(251,191,36,0.45)'
              : zone.zoneId === VOID_ZONE_ID
              ? '1px solid rgba(192,132,252,0.45)'
              : '1px solid rgba(34,211,238,0.3)',
            boxShadow: pitMode
              ? '0 0 30px rgba(239,68,68,0.2), inset 0 1px 0 rgba(255,100,100,0.15)'
              : zone.zoneId === BEYOND_ARENA_ID
              ? '0 0 30px rgba(251,191,36,0.2), inset 0 1px 0 rgba(255,220,100,0.15)'
              : zone.zoneId === VOID_ZONE_ID
              ? '0 0 30px rgba(192,132,252,0.25), inset 0 1px 0 rgba(220,180,255,0.15)'
              : '0 0 24px rgba(34,211,238,0.15), inset 0 1px 0 rgba(125,211,252,0.1)',
          }}
        >
          {pitMode ? (
            <>
              <div className="flex items-center gap-2">
                <div className="h-px w-8 opacity-60" style={{ background: 'linear-gradient(90deg, transparent, #ef4444)' }} />
                <span className="text-[10px] font-black uppercase tracking-[0.25em]" style={{ color: '#f87171', textShadow: '0 0 12px rgba(239,68,68,1)' }}>
                  ⚔ THE PIT
                </span>
                <div className="h-px w-8 opacity-60" style={{ background: 'linear-gradient(90deg, #ef4444, transparent)' }} />
              </div>
              <div
                className="text-4xl font-black tracking-wider leading-none"
                style={{ color: '#fbbf24', textShadow: '0 0 20px rgba(251,191,36,1), 0 0 50px rgba(251,191,36,0.6), 0 0 80px rgba(251,191,36,0.3), 0 3px 6px rgba(0,0,0,1)' }}
              >
                WAVE {pitWave}
              </div>
              <span
                className="text-[11px] font-black px-3 py-1 rounded-full border uppercase tracking-widest"
                style={{ background: 'rgba(153,27,27,0.5)', borderColor: 'rgba(252,165,165,0.7)', color: '#fca5a5', textShadow: '0 0 10px rgba(252,165,165,0.8)', boxShadow: '0 0 12px rgba(239,68,68,0.3)' }}
              >
                Endless Combat
              </span>
            </>
          ) : zone.zoneId === BEYOND_ARENA_ID ? (
            <>
              <div className="flex items-center gap-2">
                <div className="h-px w-8 opacity-60" style={{ background: 'linear-gradient(90deg, transparent, #fbbf24)' }} />
                <span className="text-[10px] font-black uppercase tracking-[0.25em]" style={{ color: '#fde68a', textShadow: '0 0 12px rgba(251,191,36,1)' }}>
                  🌟 THE BEYOND
                </span>
                <div className="h-px w-8 opacity-60" style={{ background: 'linear-gradient(90deg, #fbbf24, transparent)' }} />
              </div>
              <div
                className="text-4xl font-black tracking-wider leading-none"
                style={{ color: '#fde68a', textShadow: '0 0 20px rgba(251,191,36,1), 0 0 50px rgba(251,191,36,0.6), 0 0 80px rgba(251,191,36,0.3), 0 3px 6px rgba(0,0,0,1)' }}
              >
                Combat Arena
              </div>
              <span
                className="text-[11px] font-black px-3 py-1 rounded-full border uppercase tracking-widest"
                style={{ background: 'rgba(120,53,15,0.5)', borderColor: 'rgba(251,191,36,0.8)', color: '#fbbf24', textShadow: '0 0 10px rgba(251,191,36,0.9)', boxShadow: '0 0 14px rgba(251,191,36,0.35)' }}
              >
                Extreme Difficulty
              </span>
            </>
          ) : zone.zoneId === VOID_ZONE_ID ? (
            <>
              <div className="flex items-center gap-2">
                <div className="h-px w-8 opacity-60" style={{ background: 'linear-gradient(90deg, transparent, #c084fc)' }} />
                <span className="text-[10px] font-black uppercase tracking-[0.25em]" style={{ color: '#e9d5ff', textShadow: '0 0 12px rgba(192,132,252,1)' }}>
                  🌟 THE BEYOND
                </span>
                <div className="h-px w-8 opacity-60" style={{ background: 'linear-gradient(90deg, #c084fc, transparent)' }} />
              </div>
              <div
                className="text-4xl font-black tracking-wider leading-none"
                style={{ color: '#e9d5ff', textShadow: '0 0 20px rgba(192,132,252,1), 0 0 50px rgba(168,85,247,0.7), 0 0 80px rgba(126,34,206,0.4), 0 3px 6px rgba(0,0,0,1)' }}
              >
                The Void
              </div>
              <span
                className="text-[11px] font-black px-3 py-1 rounded-full border uppercase tracking-widest"
                style={{ background: 'rgba(59,7,100,0.6)', borderColor: 'rgba(192,132,252,0.8)', color: '#c084fc', textShadow: '0 0 10px rgba(192,132,252,0.9)', boxShadow: '0 0 14px rgba(168,85,247,0.4)' }}
              >
                ??? Difficulty
              </span>
            </>
          ) : (
            <>
              <div className="flex items-center gap-2">
                <div className="h-px w-6 opacity-50" style={{ background: 'linear-gradient(90deg, transparent, #38bdf8)' }} />
                <span className="text-[10px] font-black uppercase tracking-[0.22em]" style={{ color: '#7dd3fc', textShadow: '0 0 10px rgba(56,189,248,0.9)' }}>
                  Zone {zone.zoneId + 1}
                </span>
                <div className="h-px w-6 opacity-50" style={{ background: 'linear-gradient(90deg, #38bdf8, transparent)' }} />
              </div>
              <div
                className="text-3xl font-black tracking-wide leading-none"
                style={{ color: '#e0f7ff', textShadow: '0 0 16px rgba(56,189,248,1), 0 0 40px rgba(56,189,248,0.6), 0 0 70px rgba(56,189,248,0.25), 0 3px 6px rgba(0,0,0,1)' }}
              >
                {zoneData.name}
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="text-[11px] font-black px-2.5 py-0.5 rounded-full border uppercase tracking-wide"
                  style={{
                    background: 'rgba(8,100,145,0.4)',
                    borderColor: 'rgba(34,211,238,0.7)',
                    color: '#67e8f9',
                    textShadow: '0 0 8px rgba(34,211,238,0.8)',
                    boxShadow: '0 0 10px rgba(8,145,178,0.35)',
                  }}
                >
                  {zoneData.difficulty}
                </span>
                {killsToAdvance < Infinity && (
                  <span className="text-base font-black font-mono tabular-nums">
                    <span style={{ color: '#fbbf24', textShadow: '0 0 10px rgba(251,191,36,0.9)' }}>{fmtN(zone.killsInZone)}</span>
                    <span className="text-slate-400 mx-0.5">/</span>
                    <span style={{ color: '#e2e8f0' }}>{fmtN(killsToAdvance)}</span>
                  </span>
                )}
              </div>
              {killsToAdvance < Infinity && (
                <div
                  className="header-zone-bar w-44 h-2.5 rounded-full overflow-hidden"
                  style={{ background: 'rgba(4,8,20,0.95)', boxShadow: 'inset 0 1px 4px rgba(0,0,0,0.9), 0 0 0 1px rgba(34,211,238,0.25)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, (zone.killsInZone / killsToAdvance) * 100)}%`,
                      background: 'linear-gradient(90deg, #0e7490, #06b6d4, #38bdf8, #7dd3fc)',
                      boxShadow: '0 0 14px rgba(6,182,212,0.9)',
                    }}
                  />
                </div>
              )}
            </>
          )}
        </div>

        {/* Event box — 3rd column, same card language as zone box */}
        {(() => {
          const ev = getEventCountdown();
          if (ev.active) {
            return (
              <div
                className="event-aura flex flex-col items-center gap-1.5 text-center px-4 py-2 rounded-2xl flex-shrink-0"
                style={{
                  background: 'linear-gradient(180deg, rgba(120,50,0,0.55) 0%, rgba(60,20,0,0.4) 100%)',
                  border: '1px solid rgba(251,191,36,0.55)',
                  boxShadow: '0 0 30px rgba(251,191,36,0.25), inset 0 1px 0 rgba(255,220,100,0.15)',
                  minWidth: '200px',
                }}
              >
                {/* Label row — mirrors zone's divider line pattern */}
                <div className="flex items-center gap-2">
                  <div className="h-px w-8 opacity-60" style={{ background: 'linear-gradient(90deg, transparent, #fbbf24)' }} />
                  <span className="text-[10px] font-black uppercase tracking-[0.25em] event-title" style={{ color: '#fde68a' }}>
                    ⚡ BONUS WEEKEND
                  </span>
                  <div className="h-px w-8 opacity-60" style={{ background: 'linear-gradient(90deg, #fbbf24, transparent)' }} />
                </div>

                {/* Big bonus text — same weight as zone name */}
                <div
                  className="text-3xl font-black tracking-wide leading-none"
                  style={{ color: '#fde047', textShadow: '0 0 20px rgba(253,224,71,1), 0 0 50px rgba(253,224,71,0.6), 0 0 80px rgba(253,224,71,0.3), 0 3px 6px rgba(0,0,0,1)' }}
                >
                  ×5 XP &amp; GOLD
                </div>

                {/* Pill badge — same style as zone difficulty badge */}
                <span
                  className="event-badge text-[11px] font-black px-3 py-1 rounded-full border uppercase tracking-widest"
                  style={{ background: 'rgba(120,53,15,0.5)', borderColor: 'rgba(251,191,36,0.8)', color: '#fbbf24', textShadow: '0 0 10px rgba(251,191,36,0.9)', boxShadow: '0 0 14px rgba(251,191,36,0.35)' }}
                >
                  ⚡ Live Now
                </span>

                {/* Countdown */}
                <span className="text-[12px] font-bold tabular-nums font-mono" style={{ color: '#fca5a5' }}>
                  Ends in {ev.endsIn}
                </span>
              </div>
            );
          }

          // Absolute event number anchored to Event #1 = Fri Jul 11 2026
          // Use getUTCDay on a pre-shifted (UTC-4) timestamp — avoids browser tz bugs
          const WEEK_MS   = 7 * 24 * 3600 * 1000;
          const nowET_ms  = Date.now() - 4 * 3600 * 1000; // shift clock to ET
          const etDateH   = new Date(nowET_ms);
          const etDowH    = etDateH.getUTCDay();            // ET day-of-week, always correct
          const dToFri    = (5 - etDowH + 7) % 7;          // 0 if today is Friday ET
          const nextFriET = nowET_ms + dToFri * 86400 * 1000;
          // Epoch = midnight Jul 11 2026 ET = 04:00 UTC (EDT = UTC-4)
          const EPOCH_MS  = Date.UTC(2026, 6, 11, 4, 0, 0);
          const evNum     = Math.max(1, Math.round((nextFriET - EPOCH_MS) / WEEK_MS) + 1);
          const isFirstEver = evNum === 1;

          return (
            <div
              className="flex flex-col items-center gap-1.5 text-center px-4 py-2 rounded-2xl flex-shrink-0"
              style={{
                background: 'linear-gradient(180deg, rgba(20,15,70,0.45) 0%, rgba(10,8,40,0.3) 100%)',
                border: `1px solid ${isFirstEver ? 'rgba(253,224,71,0.5)' : 'rgba(99,102,241,0.4)'}`,
                boxShadow: isFirstEver
                  ? '0 0 22px rgba(253,224,71,0.2), inset 0 1px 0 rgba(253,224,71,0.1)'
                  : '0 0 20px rgba(99,102,241,0.15), inset 0 1px 0 rgba(167,139,250,0.1)',
                minWidth: '190px',
              }}
            >
              {/* Label row */}
              <div className="flex items-center gap-2">
                <div className="h-px w-6 opacity-50" style={{ background: `linear-gradient(90deg, transparent, ${isFirstEver ? '#fbbf24' : '#818cf8'})` }} />
                <span
                  className="text-[10px] font-black uppercase tracking-[0.22em]"
                  style={{ color: isFirstEver ? '#fde68a' : '#a5b4fc', textShadow: isFirstEver ? '0 0 10px rgba(251,191,36,0.9)' : '0 0 10px rgba(99,102,241,0.9)' }}
                >
                  🌙 Event #{evNum}
                </span>
                <div className="h-px w-6 opacity-50" style={{ background: `linear-gradient(90deg, ${isFirstEver ? '#fbbf24' : '#818cf8'}, transparent)` }} />
              </div>

              {/* First-ever badge */}
              {isFirstEver && (
                <span
                  className="text-[9px] font-black uppercase tracking-[0.2em] px-2 py-0.5 rounded-full"
                  style={{ background: 'rgba(251,191,36,0.15)', border: '1px solid rgba(251,191,36,0.5)', color: '#fde047', textShadow: '0 0 8px rgba(251,191,36,0.8)' }}
                >
                  🎉 First Ever!
                </span>
              )}

              {/* Big countdown — same weight as zone name */}
              <div
                className="text-3xl font-black tracking-wide leading-none tabular-nums font-mono"
                style={{ color: isFirstEver ? '#fde047' : '#c4b5fd', textShadow: isFirstEver ? '0 0 16px rgba(253,224,71,0.9), 0 0 40px rgba(253,224,71,0.5), 0 3px 6px rgba(0,0,0,1)' : '0 0 16px rgba(167,139,250,0.8), 0 0 40px rgba(167,139,250,0.4), 0 3px 6px rgba(0,0,0,1)' }}
              >
                {ev.startsIn}
              </div>

              {/* Pill badge */}
              <span
                className="text-[11px] font-black px-2.5 py-0.5 rounded-full border uppercase tracking-wide"
                style={{ background: 'rgba(30,27,75,0.5)', borderColor: 'rgba(129,140,248,0.6)', color: '#a5b4fc', textShadow: '0 0 8px rgba(129,140,248,0.7)', boxShadow: '0 0 10px rgba(99,102,241,0.25)' }}
              >
                ×5 XP &amp; ×5 Gold
              </span>

              <span className="text-[11px] font-bold" style={{ color: '#39ff14', textShadow: '0 0 8px rgba(57,255,20,0.85), 0 0 18px rgba(57,255,20,0.45)' }}>
                Fri 5pm → Sun 11pm ET
              </span>
            </div>
          );
        })()}

        {/* Right — tab buttons + utility row */}
        <div className="flex flex-col gap-1 min-w-0 justify-center">

          {/* ── Tab buttons (flex-wrap) + red ✕ clear ── */}
          <div className="flex flex-wrap gap-1 items-center">
            {/* Sky Fortress — locked/shadowed until unlocked */}
            {(() => {
              const isSkyActive = activeTab === '🏰 Sky Fortress';
              if (skyFortressUnlocked) {
                return (
                  <button
                    onClick={() => onTabChange('🏰 Sky Fortress')}
                    className="px-2.5 py-1 rounded-md text-xs font-semibold border transition-all duration-100 active:scale-95 whitespace-nowrap flex-shrink-0"
                    style={{
                      background: isSkyActive ? 'rgba(2,78,80,0.6)' : 'rgba(2,40,50,0.6)',
                      borderColor: isSkyActive ? 'rgba(56,189,248,0.8)' : 'rgba(56,189,248,0.5)',
                      color: isSkyActive ? '#bae6fd' : '#7dd3fc',
                      boxShadow: isSkyActive ? '0 0 10px rgba(56,189,248,0.35)' : '0 0 6px rgba(56,189,248,0.15)',
                      textShadow: isSkyActive ? '0 0 8px rgba(56,189,248,0.7)' : 'none',
                    }}
                  >
                    🏰 Sky Fortress
                  </button>
                );
              }
              return (
                <button
                  disabled
                  title="Complete Sky Fortress to unlock"
                  className="px-2.5 py-1 rounded-md text-xs font-semibold border whitespace-nowrap flex-shrink-0 cursor-not-allowed select-none"
                  style={{
                    background: 'rgba(10,12,20,0.4)',
                    borderColor: 'rgba(71,85,105,0.3)',
                    color: 'rgba(100,116,139,0.5)',
                    filter: 'grayscale(1)',
                    opacity: 0.45,
                  }}
                >
                  🔒 Sky Fortress
                </button>
              );
            })()}
            {TABS.filter(t => t !== '🏰 Sky Fortress').map(tab => {
              if (tab === '💀 Souls' && maxZoneReached < 2) return null;
              const isActive = activeTab === tab;
              return (
                <button
                  key={tab}
                  onClick={() => onTabChange(tab)}
                  className="px-2.5 py-1 rounded-md text-xs font-semibold border transition-all duration-100 active:scale-95 whitespace-nowrap flex-shrink-0"
                  style={{
                    background: isActive ? 'rgba(14,116,144,0.55)' : 'rgba(15,23,42,0.6)',
                    borderColor: isActive ? 'rgba(34,211,238,0.65)' : 'rgba(71,85,105,0.5)',
                    color: isActive ? '#cffafe' : '#94a3b8',
                    boxShadow: isActive ? '0 0 8px rgba(34,211,238,0.25)' : 'none',
                    textShadow: isActive ? '0 0 8px rgba(34,211,238,0.5)' : 'none',
                  }}
                >
                  {tab}
                </button>
              );
            })}
            {/* Red ✕ close button — always visible */}
            <button
              onClick={onClear}
              className="px-2.5 py-1 rounded-md text-xs font-bold border transition-all duration-100 active:scale-95 flex-shrink-0"
              style={{
                background: activeTab !== null ? 'rgba(153,27,27,0.6)' : 'rgba(30,10,10,0.5)',
                borderColor: activeTab !== null ? 'rgba(239,68,68,0.75)' : 'rgba(100,40,40,0.5)',
                color: activeTab !== null ? '#fca5a5' : '#7f4040',
                boxShadow: activeTab !== null ? '0 0 8px rgba(239,68,68,0.3)' : 'none',
              }}
              title="Close panel"
            >
              ✕
            </button>
          </div>

          {/* ── Utility row: speed + online + discord + options ── */}
          <div className="flex items-center gap-1.5 flex-wrap">

            {/* Boost button — DracSinisteR and SilverDragoN only */}
            {(player.name === 'DracSinisteR' || player.name === 'SilverDragoN') && (
              <button
                onClick={() => onBoostActivate(player.name)}
                className="px-2.5 py-1 rounded-md text-xs font-black border transition-all active:scale-95 flex-shrink-0"
                style={{
                  background: boostActive ? 'rgba(88,28,135,0.45)' : 'rgba(109,40,217,0.3)',
                  borderColor: boostActive ? 'rgba(167,139,250,0.5)' : 'rgba(192,132,252,0.75)',
                  color: boostActive ? '#a78bfa' : '#e9d5ff',
                  boxShadow: boostActive ? '0 0 12px rgba(139,92,246,0.25)' : '0 0 10px rgba(192,132,252,0.35)',
                  textShadow: boostActive ? '0 0 8px rgba(167,139,250,0.6)' : '0 0 8px rgba(216,180,254,0.6)',
                }}
                title={boostActive ? `Boost active — ${fmtRemaining(boostRemainingMs)} left` : 'Activate ×6 speed boost for ALL players (30 min)'}
              >
                {boostActive ? `⚡ LIVE ${fmtRemaining(boostRemainingMs)}` : '⚡ BOOST ALL ×6'}
              </button>
            )}

            {/* Speed buttons — only for select players */}
            {(player.name === '1ManMonsteR' || player.name === 'SilverDragoN' || player.name === 'DracSinisteR') && onSpeedChange && (
              <div className="flex items-center gap-0.5">
                {SPEED_STEPS.map(s => {
                  const active = speedMultiplier === s;
                  return (
                    <button
                      key={s}
                      onClick={() => onSpeedChange(s)}
                      className="text-[10px] font-black px-1.5 py-0.5 rounded-lg border transition-all"
                      style={{
                        background: active ? 'rgba(234,179,8,0.3)' : 'rgba(20,20,40,0.5)',
                        borderColor: active ? 'rgba(234,179,8,0.8)' : 'rgba(100,100,140,0.4)',
                        color: active ? '#fde047' : '#6b7280',
                        boxShadow: active ? '0 0 8px rgba(234,179,8,0.5)' : 'none',
                        textShadow: active ? '0 0 6px rgba(234,179,8,0.8)' : 'none',
                      }}
                    >
                      {s === 1 ? '1×' : `×${s}`}
                    </button>
                  );
                })}
              </div>
            )}

            {/* Online players */}
            <div className="relative">
              <button
                ref={btnRef}
                onClick={() => setShowOnline(v => !v)}
                className={`flex items-center gap-1 px-2.5 py-1 rounded-md border text-xs font-black transition-all ${
                  showOnline
                    ? 'border-emerald-400/70 text-emerald-200'
                    : 'border-emerald-700/50 text-emerald-400 hover:border-emerald-500/60 hover:text-emerald-300'
                }`}
                style={{
                  background: showOnline ? 'rgba(6,78,59,0.5)' : 'rgba(6,78,59,0.2)',
                  boxShadow: showOnline ? '0 0 10px rgba(52,211,153,0.3)' : 'none',
                  textShadow: '0 0 6px rgba(52,211,153,0.5)',
                }}
                title="Online players (active last 2 min)"
              >
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,1)] animate-pulse" />
                {onlinePlayers.length} online
              </button>

              {showOnline && (
                <div
                  ref={popupRef}
                  className="absolute right-0 top-full mt-2 w-72 rounded-xl border shadow-2xl z-50 overflow-hidden"
                  style={{
                    background: 'rgba(5,15,10,0.98)',
                    borderColor: 'rgba(52,211,153,0.3)',
                    backdropFilter: 'blur(16px)',
                    boxShadow: '0 8px 32px rgba(0,0,0,0.8), 0 0 0 1px rgba(52,211,153,0.15)',
                  }}
                >
                  <div className="px-3 py-2 border-b flex items-center gap-2" style={{ borderColor: 'rgba(52,211,153,0.2)' }}>
                    <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,1)]" />
                    <span className="text-xs font-black text-emerald-300 uppercase tracking-widest" style={{ textShadow: '0 0 8px rgba(52,211,153,0.6)' }}>
                      {onlinePlayers.length} Online Now
                    </span>
                  </div>
                  {onlinePlayers.length === 0 ? (
                    <div className="px-3 py-4 text-center text-xs text-slate-600">No one online right now</div>
                  ) : (
                    <>
                      <div className="px-3 pt-1.5 pb-0.5 grid grid-cols-3 text-[9px] uppercase tracking-widest font-bold text-slate-600 border-b" style={{ borderColor: 'rgba(52,211,153,0.08)' }}>
                        <span>Player</span>
                        <span className="text-center">Kills</span>
                        <span className="text-right">Furthest Zone</span>
                      </div>
                      <ul className="max-h-64 overflow-y-auto py-1">
                        {onlinePlayers.map((p, i) => (
                          <li key={i} className="grid grid-cols-3 items-center px-3 py-1.5 hover:bg-emerald-950/40 transition-colors gap-1">
                            <span className="text-xs font-bold text-slate-100 truncate">{p.username}</span>
                            <span className="text-[10px] font-mono font-semibold text-amber-400 text-center">{fmt(p.total_kills)}</span>
                            <span className="text-[10px] font-semibold text-emerald-500 text-right truncate">{zoneLabel(p.furthest_zone_id)}</span>
                          </li>
                        ))}
                      </ul>
                    </>
                  )}
                </div>
              )}
            </div>

            {/* Chat */}
            <button
              onClick={onChatToggle}
              className="px-2.5 py-1 rounded-md border text-xs font-black transition-all active:scale-95 flex-shrink-0"
              style={{
                background: chatOpen ? 'rgba(99,102,241,0.35)' : 'rgba(15,20,50,0.5)',
                borderColor: chatOpen ? 'rgba(129,140,248,0.7)' : 'rgba(60,70,120,0.5)',
                color: chatOpen ? '#c7d2fe' : '#6b7280',
                boxShadow: chatOpen ? '0 0 10px rgba(99,102,241,0.3)' : 'none',
                textShadow: chatOpen ? '0 0 8px rgba(165,180,252,0.6)' : 'none',
              }}
              title="World Chat"
            >
              💬 Chat
            </button>

            {/* Discord */}
            <a
              href="https://discord.gg/AkPuXJRT8"
              target="_blank"
              rel="noopener noreferrer"
              className="px-2.5 py-1 rounded-md border transition-all flex items-center gap-1 text-xs font-semibold"
              style={{
                background: 'rgba(88,101,242,0.15)',
                borderColor: 'rgba(88,101,242,0.45)',
                color: '#a5b4fc',
                boxShadow: '0 0 6px rgba(88,101,242,0.15)',
              }}
              title="Join our Discord"
            >
              <svg width="11" height="11" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" fill="#7289da"/>
              </svg>
              Discord
            </a>

            {/* Options */}
            <button
              onClick={onOptions}
              className={`px-2.5 py-1 rounded-md border transition-all text-xs font-semibold ${
                optionsOpen
                  ? 'border-indigo-400/60 text-indigo-200'
                  : 'border-slate-600/50 text-slate-400 hover:text-slate-200 hover:border-slate-500/60'
              }`}
              style={{
                background: optionsOpen ? 'rgba(99,102,241,0.2)' : 'rgba(15,20,40,0.5)',
                boxShadow: optionsOpen ? '0 0 8px rgba(99,102,241,0.3)' : 'none',
              }}
              title="Options"
            >
              ⚙ Options
            </button>
          </div>
        </div>

      </div>
    </header>
  );
});
