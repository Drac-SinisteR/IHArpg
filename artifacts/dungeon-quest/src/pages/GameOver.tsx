import { useGame } from '@/game/GameContext';

export function GameOver() {
  const { state, dispatch } = useGame();
  const { player } = state;

  return (
    <div className="flex flex-col items-center justify-center h-screen bg-background relative overflow-hidden">
      {/* Background glow */}
      <div
        className="absolute inset-0 opacity-20"
        style={{ background: 'radial-gradient(ellipse at center, rgba(220,38,38,0.4) 0%, transparent 70%)' }}
      />

      <div className="relative z-10 flex flex-col items-center gap-8 max-w-md text-center px-8">
        {/* Death icon */}
        <div className="text-8xl animate-bounce" style={{ animationDuration: '2s' }}>💀</div>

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
              <div className="text-2xl font-bold text-violet-400">
                {['Forest', 'Cave', 'Castle', 'Demon Realm'][state.zone.zoneId] ?? 'Unknown'}
              </div>
              <div className="text-xs text-muted-foreground">Last Zone</div>
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-3 w-full">
          <button
            onClick={() => dispatch({ type: 'RESTART' })}
            className="w-full py-3 px-6 rounded-xl font-bold text-sm uppercase tracking-widest
              bg-primary text-primary-foreground border border-primary/50
              hover:brightness-110 active:scale-95
              transition-all duration-150 shadow-lg shadow-primary/30"
          >
            ⚔ Rise Again
          </button>
          <p className="text-xs text-muted-foreground">
            Your progress resets, but your spirit is unbroken.
          </p>
        </div>
      </div>
    </div>
  );
}
