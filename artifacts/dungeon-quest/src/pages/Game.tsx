import { useState } from 'react';
import { GameProvider } from '@/game/GameContext';
import { GameHeader } from '@/components/GameHeader';
import { CombatZone } from '@/components/CombatZone';
import { BottomPanel } from '@/components/BottomPanel';
import { GameOver } from './GameOver';
import { useGame } from '@/game/GameContext';

function GameContent() {
  const { state } = useGame();
  const [autoAttack, setAutoAttack] = useState(false);

  if (state.phase === 'player-dead') {
    return <GameOver />;
  }

  return (
    <div className="flex flex-col h-screen overflow-hidden">
      <GameHeader />
      <CombatZone autoAttack={autoAttack} setAutoAttack={setAutoAttack} />
      <BottomPanel />
    </div>
  );
}

export function Game() {
  return (
    <GameProvider>
      <GameContent />
    </GameProvider>
  );
}
