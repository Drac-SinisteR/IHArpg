import { useEffect, useState } from 'react';
import { useGame } from '@/game/GameContext';
import { ZONES } from '@/game/data';

export function GameOver() {
  const { state, dispatch, handleRespawn } = useGame();
  const [countdown, setCountdown] = useState(20);

  useEffect(() => {
    if (countdown <= 0) { handleRespawn(); return; }
    const t = setTimeout(() => setCountdown(c => c - 1), 1000);
    return () => clearTimeout(t);
  }, [countdown]);
  const { player } = state;
  const zoneName = ZONES[state.zone.zoneId]?.name ?? 'Unknown';

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-background relative overflow-hidden">
      {/* Background glow */}
      <div
        className="absolute inset-0 opacity-20"
        style={{ background: 'radial-gradient(ellipse at center, rgba(220,38,38,0.4) 0%, transparent 70%)' }}
      />

      <div className="relative z-10 flex flex-col items-center gap-8 max-w-md text-center px-8">
        {/* Death icon */}
        <div className="text-8xl" style={{ animation: 'sprite-idle 2.5s ease-in-out infinite' }}>💀</div>

        <div className="flex flex-col gap-2">
          <h1 className="text-4xl font-bold text-red-400 tracking-wide">You Fell in Battle</h1>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Your legend echoes through the dungeon halls...
          </p>
        </div>

        {/* Stats summary */}
        <div className="w-full bg-card/80 border border-border rounded-xl p-6 backdrop-blur-sm">
          <div className="text-xs uppercase tracking-widest text-muted-foreground mb-4">Final Record</div>
          <div className="grid grid-cols-2 gap-4">
            <div className="flex flex-col items-center">
              <div className="text-2xl font-bold text-amber-400">{player.level}</div>
              <div className="text-xs text-muted-foreground">Level Reached</div>
            </div>
            <div className="flex flex-col items-center">
              <div className="text-2xl font-bold text-red-400">{player.totalKills}</div>
              <div className="text-xs text-muted-foreground">Enemies Slain</div>
            </div>
            <div className="flex flex-col items-center">
              <div className="text-2xl font-bold text-emerald-400">{player.gold}</div>
              <div className="text-xs text-muted-foreground">Gold Collected</div>
            </div>
            <div className="flex flex-col items-center">
              <div className="text-2xl font-bold text-violet-400">{zoneName}</div>
              <div className="text-xs text-muted-foreground">Last Zone</div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 w-full">
          {/* RESPAWN — keeps level, gear, gold */}
          <button
            onClick={handleRespawn}
            className="w-full py-3 px-6 rounded-xl font-bold text-sm uppercase tracking-widest
              bg-primary text-primary-foreground border border-primary/50
              hover:brightness-110 active:scale-95
              transition-all duration-150 shadow-lg shadow-primary/30"
          >
              ⚔ Rise Again
            <span className="ml-2 text-xs opacity-70 font-normal tabular-nums">({countdown}s)</span>
          </button>
          <p className="text-xs text-muted-foreground">
            You keep your level, gold, and gear — only HP is restored.
          </p>

          {/* Full restart */}
          <button
            onClick={() => dispatch({ type: 'RESTART' })}
            className="w-full py-2 px-6 rounded-xl font-bold text-xs uppercase tracking-widest
              bg-transparent text-muted-foreground border border-border
              hover:bg-muted/30 active:scale-95
              transition-all duration-150"
          >
            Start Fresh (Reset All)
          </button>
        </div>
      </div>
    </div>
  );
}
