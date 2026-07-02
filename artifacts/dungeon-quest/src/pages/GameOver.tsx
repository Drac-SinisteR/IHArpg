import { useEffect, useState } from 'react';
import { useGame } from '@/game/useGame';
import { ZONES } from '@/game/data';
import { fmtN } from '@/lib/utils';

export function GameOver() {
  const { state, handleRespawn } = useGame();
  const [countdown, setCountdown] = useState(20);

  useEffect(() => {
    setCountdown(20);
  }, []);

  useEffect(() => {
    if (countdown <= 0) { handleRespawn(); return; }
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);

  const { player } = state;
  const zoneName = ZONES[state.zone.zoneId]?.name ?? 'Unknown';

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: 'rgba(0,0,0,0.82)', backdropFilter: 'blur(6px)' }}
    >
      {/* Red radial glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{ background: 'radial-gradient(ellipse at center, rgba(220,38,38,0.18) 0%, transparent 65%)' }}
      />

      <div
        className="relative z-10 flex flex-col items-center gap-5 max-w-sm w-full mx-4 text-center rounded-2xl px-8 py-8"
        style={{
          background: 'linear-gradient(180deg, rgba(20,5,5,0.97) 0%, rgba(10,5,5,0.97) 100%)',
          border: '1px solid rgba(239,68,68,0.4)',
          boxShadow: '0 0 60px rgba(220,38,38,0.25), 0 24px 64px rgba(0,0,0,0.8), inset 0 1px 0 rgba(255,100,100,0.1)',
        }}
      >
        <div className="text-7xl" style={{ filter: 'drop-shadow(0 0 20px rgba(220,38,38,0.8))' }}>💀</div>

        <div className="flex flex-col gap-1">
          <h1
            className="text-3xl font-black tracking-wide"
            style={{ color: '#fca5a5', textShadow: '0 0 20px rgba(239,68,68,0.9), 0 0 40px rgba(239,68,68,0.4)' }}
          >
            You Fell in Battle
          </h1>
          <p className="text-sm text-slate-400 leading-relaxed">
            Your legend echoes through the dungeon halls…
          </p>
        </div>

        <div
          className="w-full rounded-xl p-4"
          style={{ background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(239,68,68,0.2)' }}
        >
          <div className="text-[10px] uppercase tracking-widest text-slate-500 mb-3">Final Record</div>
          <div className="grid grid-cols-2 gap-3">
            <div className="flex flex-col items-center gap-0.5">
              <div className="text-2xl font-black text-amber-400" style={{ textShadow: '0 0 12px rgba(251,191,36,0.6)' }}>{player.level}</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wide">Level</div>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <div className="text-2xl font-black text-red-400" style={{ textShadow: '0 0 12px rgba(239,68,68,0.6)' }}>{fmtN(player.totalKills)}</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wide">Kills</div>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <div className="text-2xl font-black text-emerald-400" style={{ textShadow: '0 0 12px rgba(52,211,153,0.6)' }}>{fmtN(player.gold)}</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wide">Gold</div>
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <div className="text-lg font-black text-violet-300 leading-tight" style={{ textShadow: '0 0 12px rgba(167,139,250,0.6)' }}>{zoneName}</div>
              <div className="text-[10px] text-slate-400 uppercase tracking-wide">Last Zone</div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2 w-full">
          <button
            onClick={handleRespawn}
            className="w-full py-3 px-6 rounded-xl font-black text-sm uppercase tracking-widest
              hover:brightness-110 active:scale-95 transition-all duration-150"
            style={{
              background: 'linear-gradient(135deg, rgba(153,27,27,0.8), rgba(239,68,68,0.6))',
              border: '1px solid rgba(252,165,165,0.5)',
              color: '#fee2e2',
              boxShadow: '0 0 20px rgba(239,68,68,0.3), 0 4px 12px rgba(0,0,0,0.5)',
              textShadow: '0 0 10px rgba(252,165,165,0.6)',
            }}
          >
            ⚔ Rise Again
            <span className="ml-2 text-xs opacity-70 font-normal tabular-nums">({countdown}s)</span>
          </button>
          <p className="text-[11px] text-slate-500">
            You keep your level, gold &amp; gear — only HP is restored.
          </p>
        </div>
      </div>
    </div>
  );
}
