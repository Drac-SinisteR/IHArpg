import React, { useState, useRef, useEffect } from 'react';
import { ZONES, BEYOND_ARENA_ID, VOID_ZONE_ID } from '@/game/data';
import { HpBar } from './HpBar';
import { fmtN } from '@/lib/utils';

interface OnlinePlayer {
  username: string;
  total_kills: number;
  furthest_zone_id: number;
}

interface GlobalStats {
  topPlayer: { username: string; total_kills: number; furthest_zone_id: number } | null;
  totalDeaths: number;
  onlinePlayers: OnlinePlayer[];
}

function zoneLabel(zoneId: number): string {
  return ZONES[zoneId]?.name ?? `Zone ${zoneId + 1}`;
}

const fmt = (n: number) =>
  n >= 1_000_000 ? `${(n / 1_000_000).toFixed(1)}M`
  : n >= 1_000   ? `${(n / 1_000).toFixed(1)}k`
  : String(n);

async function fetchGlobalStats(): Promise<GlobalStats> {
  const res = await fetch('/api/stats/global');
  if (!res.ok) throw new Error('stats fetch failed');
  return res.json();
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
}

export const GameHeader = React.memo(function GameHeader({ onOptions, optionsOpen, player, zone, maxZoneReached, recordKillsInZone, pitMode, pitWave }: GameHeaderProps) {
  const [showOnline, setShowOnline] = useState(false);
  const [globalStats, setGlobalStats] = useState<GlobalStats>({ topPlayer: null, totalDeaths: 0, onlinePlayers: [] });
  const popupRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      try {
        const data = await fetchGlobalStats();
        if (!cancelled) setGlobalStats(data);
      } catch { /* non-critical */ }
    }
    load();
    const interval = setInterval(load, 30_000);
    return () => { cancelled = true; clearInterval(interval); };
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
  const recordZone = ZONES[maxZoneReached] ?? ZONES[0];
  const { topPlayer, totalDeaths, onlinePlayers } = globalStats;

  return (
    <header
      className="w-full z-20 flex-shrink-0"
      style={{
        background: 'linear-gradient(180deg, rgba(10,12,28,0.98) 0%, rgba(15,17,38,0.97) 100%)',
        borderBottom: '1px solid rgba(99,102,241,0.35)',
        boxShadow: '0 2px 20px rgba(0,0,0,0.6), 0 1px 0 rgba(99,102,241,0.2)',
      }}
    >
      <div className="header-inner px-5 py-2.5 grid gap-4 items-center" style={{ gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr) minmax(0,1.8fr)' }}>

        {/* Left — logo + player */}
        <div className="flex flex-col gap-1.5">
          {/* Brand logos */}
          <div className="flex items-center gap-2 mb-0.5">
            <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="IHAsolo" className="w-6 h-6" />
            <span
              className="text-xs font-black tracking-widest uppercase"
              style={{ color: '#c9a227', textShadow: '0 0 10px rgba(201,162,39,0.7)' }}
            >
              IHAsolo
            </span>
          </div>
          <div className="flex items-center gap-2">
            <span
              className="text-base font-black text-white"
              style={{ textShadow: '0 0 12px rgba(255,255,255,0.3)' }}
            >
              {player.name}
            </span>
            <span
              className="text-xs font-black px-2 py-0.5 rounded-full border"
              style={{
                background: 'rgba(99,102,241,0.25)',
                borderColor: 'rgba(129,140,248,0.6)',
                color: '#a5b4fc',
                textShadow: '0 0 8px rgba(129,140,248,0.8)',
                boxShadow: '0 0 8px rgba(99,102,241,0.3)',
              }}
            >
              Lv.{player.level}
            </span>
            <span className="text-sm font-black text-amber-300" style={{ textShadow: '0 0 10px rgba(251,191,36,0.7)' }}>
              💰 {fmtN(player.gold)}
            </span>
          </div>
          <div className="header-xp-row">
            <div className="flex justify-between text-[11px] font-semibold mb-0.5">
              <span className="text-indigo-300">✨ XP</span>
              <span className="font-mono text-slate-200">{fmtN(player.xp)}<span className="text-slate-500">/</span>{fmtN(player.xpToNext)}</span>
            </div>
            <HpBar current={player.xp} max={player.xpToNext} color="xp" showText={false} size="sm" />
          </div>
        </div>

        {/* Center — zone / pit / beyond */}
        <div className="flex flex-col items-center gap-1 text-center">
          {pitMode ? (
            <>
              <div
                className="text-[10px] font-black uppercase tracking-widest"
                style={{ color: '#fb923c', textShadow: '0 0 10px rgba(251,146,60,0.8)' }}
              >
                ⚔ THE PIT
              </div>
              <div
                className="text-2xl font-black tracking-wide leading-tight"
                style={{ color: '#fbbf24', textShadow: '0 0 20px rgba(251,191,36,0.9), 0 0 40px rgba(251,191,36,0.4), 0 2px 4px rgba(0,0,0,0.9)' }}
              >
                Wave {pitWave}
              </div>
              <span
                className="text-xs font-bold px-2.5 py-0.5 rounded-full border"
                style={{ background: 'rgba(153,27,27,0.4)', borderColor: 'rgba(252,165,165,0.6)', color: '#fca5a5', textShadow: '0 0 8px rgba(252,165,165,0.6)' }}
              >
                Endless Combat
              </span>
            </>
          ) : zone.zoneId === BEYOND_ARENA_ID ? (
            <>
              <div
                className="text-[10px] font-black uppercase tracking-widest"
                style={{ color: '#fbbf24', textShadow: '0 0 10px rgba(251,191,36,0.8)' }}
              >
                🌟 THE BEYOND
              </div>
              <div
                className="text-2xl font-black tracking-wide leading-tight"
                style={{ color: '#fde68a', textShadow: '0 0 20px rgba(251,191,36,0.9), 0 0 40px rgba(251,191,36,0.4), 0 2px 4px rgba(0,0,0,0.9)' }}
              >
                Combat Arena
              </div>
              <span
                className="text-xs font-bold px-2.5 py-0.5 rounded-full border"
                style={{ background: 'rgba(120,53,15,0.4)', borderColor: 'rgba(251,191,36,0.6)', color: '#fbbf24', textShadow: '0 0 8px rgba(251,191,36,0.6)' }}
              >
                Extreme Difficulty
              </span>
            </>
          ) : zone.zoneId === VOID_ZONE_ID ? (
            <>
              <div
                className="text-[10px] font-black uppercase tracking-widest"
                style={{ color: '#c084fc', textShadow: '0 0 10px rgba(192,132,252,0.8)' }}
              >
                🌟 THE BEYOND
              </div>
              <div
                className="text-2xl font-black tracking-wide leading-tight"
                style={{ color: '#e9d5ff', textShadow: '0 0 20px rgba(192,132,252,0.9), 0 0 40px rgba(168,85,247,0.5), 0 2px 4px rgba(0,0,0,0.9)' }}
              >
                The Void
              </div>
              <span
                className="text-xs font-bold px-2.5 py-0.5 rounded-full border"
                style={{ background: 'rgba(59,7,100,0.5)', borderColor: 'rgba(192,132,252,0.6)', color: '#c084fc', textShadow: '0 0 8px rgba(192,132,252,0.6)' }}
              >
                ??? Difficulty
              </span>
            </>
          ) : (
            <>
              <div
                className="text-2xl font-black tracking-wide leading-tight"
                style={{ color: '#7dd3fc', textShadow: '0 0 20px rgba(56,189,248,0.8), 0 0 40px rgba(56,189,248,0.3), 0 2px 4px rgba(0,0,0,0.9)' }}
              >
                {zoneData.name}
              </div>
              <div className="flex items-center gap-2">
                <span
                  className="text-xs font-bold px-2.5 py-0.5 rounded-full border"
                  style={{
                    background: 'rgba(8,145,178,0.3)',
                    borderColor: 'rgba(34,211,238,0.5)',
                    color: '#67e8f9',
                    textShadow: '0 0 8px rgba(34,211,238,0.6)',
                    boxShadow: '0 0 8px rgba(8,145,178,0.3)',
                  }}
                >
                  {zoneData.difficulty}
                </span>
                {killsToAdvance < Infinity && (
                  <span className="text-sm font-black font-mono tabular-nums">
                    <span style={{ color: '#fbbf24', textShadow: '0 0 8px rgba(251,191,36,0.7)' }}>{fmtN(zone.killsInZone)}</span>
                    <span className="text-slate-300 mx-0.5">/</span>
                    <span className="text-white">{fmtN(killsToAdvance)}</span>
                  </span>
                )}
              </div>
              {killsToAdvance < Infinity && (
                <div
                  className="header-zone-bar w-40 h-2 rounded-full overflow-hidden"
                  style={{ background: 'rgba(8,12,30,0.9)', boxShadow: 'inset 0 1px 4px rgba(0,0,0,0.8), 0 0 0 1px rgba(34,211,238,0.15)' }}
                >
                  <div
                    className="h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${Math.min(100, (zone.killsInZone / killsToAdvance) * 100)}%`,
                      background: 'linear-gradient(90deg, #0e7490, #06b6d4, #7dd3fc)',
                      boxShadow: '0 0 10px rgba(6,182,212,0.8)',
                    }}
                  />
                </div>
              )}
            </>
          )}
        </div>

        {/* Right — my record + global best + lives lost + online + options */}
        <div className="flex items-center justify-end gap-2 min-w-0">

          {/* My record */}
          <div
            className="flex-shrink-0 flex flex-col items-center px-2.5 py-1.5 rounded-xl border cursor-default select-none"
            style={{
              background: 'linear-gradient(135deg, rgba(120,53,15,0.7) 0%, rgba(161,98,7,0.55) 100%)',
              borderColor: 'rgba(251,191,36,0.7)',
              boxShadow: '0 0 16px rgba(251,191,36,0.35), inset 0 1px 0 rgba(255,255,255,0.08)',
            }}
            title={`Your best zone: ${recordZone.name} · ☠ ${fmt(recordKillsInZone)} kills`}
          >
            <div className="flex items-center gap-0.5 mb-0.5">
              <span className="text-[11px] leading-none">🏆</span>
              <span className="text-[9px] uppercase tracking-widest font-black" style={{ color: '#fde68a', textShadow: '0 0 8px rgba(251,191,36,0.9)' }}>My Best</span>
            </div>
            <span className="text-[11px] font-black whitespace-nowrap max-w-[80px] truncate" style={{ color: '#fef3c7', textShadow: '0 0 12px rgba(251,191,36,0.7)' }}>
              {recordZone.name}
            </span>
            <span className="text-[9px] font-semibold tabular-nums font-mono" style={{ color: '#f59e0b' }}>☠ {fmt(recordKillsInZone)} kills</span>
          </div>

          {/* Global best record */}
          <div
            className="flex-shrink-0 flex flex-col items-center px-2.5 py-1.5 rounded-xl border cursor-default select-none"
            style={{
              background: 'linear-gradient(135deg, rgba(59,7,100,0.75) 0%, rgba(109,40,217,0.5) 100%)',
              borderColor: 'rgba(196,181,253,0.65)',
              boxShadow: '0 0 16px rgba(168,85,247,0.4), inset 0 1px 0 rgba(255,255,255,0.08)',
            }}
            title={topPlayer ? `Server #1 — ${topPlayer.username} · ${fmt(topPlayer.total_kills)} kills · ${zoneLabel(topPlayer.furthest_zone_id)}` : 'No champion yet (active last 24h)'}
          >
            <div className="flex items-center gap-0.5 mb-0.5">
              <span className="text-[11px] leading-none">👑</span>
              <span className="text-[9px] uppercase tracking-widest font-black" style={{ color: '#ddd6fe', textShadow: '0 0 8px rgba(196,181,253,0.9)' }}>#1 Player</span>
            </div>
            <span className="text-[11px] font-black whitespace-nowrap max-w-[80px] truncate" style={{ color: '#ede9fe', textShadow: '0 0 12px rgba(196,181,253,0.7)' }}>
              {topPlayer?.username ?? '—'}
            </span>
            <span className="text-[9px] font-semibold whitespace-nowrap max-w-[80px] truncate" style={{ color: '#a78bfa' }}>
              {topPlayer ? zoneLabel(topPlayer.furthest_zone_id) : 'No data yet'}
            </span>
          </div>

          {/* Deaths — real total from DB */}
          <div
            className="flex-shrink-0 flex flex-col items-center px-2.5 py-1.5 rounded-xl border cursor-default select-none"
            style={{
              background: 'linear-gradient(135deg, rgba(69,10,10,0.75) 0%, rgba(153,27,27,0.5) 100%)',
              borderColor: 'rgba(252,165,165,0.55)',
              boxShadow: '0 0 14px rgba(239,68,68,0.3), inset 0 1px 0 rgba(255,255,255,0.06)',
            }}
            title="Total deaths across all players since login system launched"
          >
            <div className="flex items-center gap-0.5 mb-0.5">
              <span className="text-[11px] leading-none">💀</span>
              <span className="text-[9px] uppercase tracking-widest font-black" style={{ color: '#fca5a5', textShadow: '0 0 8px rgba(252,165,165,0.9)' }}>Deaths</span>
            </div>
            <span className="text-[11px] font-black tabular-nums font-mono whitespace-nowrap" style={{ color: '#fee2e2', textShadow: '0 0 10px rgba(239,68,68,0.7)' }}>
              {totalDeaths.toLocaleString()}
            </span>
            <span className="text-[9px] font-semibold" style={{ color: '#f87171' }}>all players</span>
          </div>

          {/* Online players — real count, click for details */}
          <div className="relative flex-shrink-0">
            <button
              ref={btnRef}
              onClick={() => setShowOnline(v => !v)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-black transition-all ${
                showOnline
                  ? 'border-emerald-400/70 text-emerald-200'
                  : 'border-emerald-600/60 text-emerald-300 hover:border-emerald-400/70 hover:text-emerald-200'
              }`}
              style={{
                background: showOnline ? 'rgba(6,78,59,0.5)' : 'rgba(6,78,59,0.3)',
                boxShadow: showOnline ? '0 0 14px rgba(52,211,153,0.35)' : '0 0 8px rgba(52,211,153,0.15)',
                textShadow: '0 0 8px rgba(52,211,153,0.6)',
              }}
              title="Online players (active last 2 min)"
            >
              <span className="inline-block w-2 h-2 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,1)] animate-pulse" />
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

          {/* Discord */}
          <a
            href="https://discord.gg/AkPuXJRT8"
            target="_blank"
            rel="noopener noreferrer"
            className="p-1.5 rounded-xl border transition-all flex-shrink-0 flex items-center justify-center"
            style={{
              background: 'rgba(88,101,242,0.2)',
              borderColor: 'rgba(88,101,242,0.5)',
              boxShadow: '0 0 8px rgba(88,101,242,0.2)',
            }}
            title="Join our Discord"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" fill="#7289da"/>
            </svg>
          </a>

          <button
            onClick={onOptions}
            className={`p-1.5 rounded-xl border transition-all flex-shrink-0 text-base ${
              optionsOpen
                ? 'border-indigo-400/60 text-indigo-200'
                : 'border-slate-600/60 text-slate-300 hover:text-white hover:border-slate-400/60'
            }`}
            style={{
              background: optionsOpen ? 'rgba(99,102,241,0.2)' : 'rgba(30,30,50,0.4)',
              boxShadow: optionsOpen ? '0 0 10px rgba(99,102,241,0.3)' : 'none',
            }}
            title="Options"
          >
            ⚙️
          </button>
        </div>

      </div>
    </header>
  );
});
