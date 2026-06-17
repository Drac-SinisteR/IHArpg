import { useState, useCallback } from 'react';
import { GameProvider, useGame } from '@/game/GameContext';
import { GameHeader } from '@/components/GameHeader';
import { CombatZone } from '@/components/CombatZone';
import { BottomPanel } from '@/components/BottomPanel';
import { GameOver } from './GameOver';

function OptionsPanel({
  animationsEnabled, soundsEnabled,
  onToggleAnimations, onToggleSounds, onClose,
}: {
  animationsEnabled: boolean; soundsEnabled: boolean;
  onToggleAnimations: () => void; onToggleSounds: () => void; onClose: () => void;
}) {
  const { saveGame, resetGame } = useGame();
  const [confirmReset, setConfirmReset] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  function handleSave() {
    saveGame();
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1500);
  }

  function handleReset() {
    if (!confirmReset) { setConfirmReset(true); return; }
    setConfirmReset(false);
    onClose();
    resetGame();
  }

  return (
    <>
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="absolute top-14 right-3 z-50 w-60 bg-card border border-border rounded-xl shadow-2xl p-4 flex flex-col gap-3">
        <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground">⚙ Options</div>

        <div className="flex flex-col gap-2">
          <Toggle label="Animations" enabled={animationsEnabled} onToggle={onToggleAnimations} />
          <Toggle label="Sounds" enabled={soundsEnabled} onToggle={onToggleSounds} note="(coming soon)" />
        </div>

        <div className="border-t border-border pt-2 flex flex-col gap-2">
          <button
            onClick={handleSave}
            className="w-full py-1.5 rounded-lg text-xs font-semibold border border-emerald-700/50 bg-emerald-900/30 text-emerald-400 hover:bg-emerald-800/50 transition-colors"
          >
            {savedFlash ? '✓ Saved!' : '💾 Save Game'}
          </button>
          <button
            onClick={handleReset}
            onBlur={() => setConfirmReset(false)}
            className={`w-full py-1.5 rounded-lg text-xs font-semibold border transition-colors ${
              confirmReset
                ? 'border-red-500 bg-red-900/60 text-red-300 animate-pulse'
                : 'border-red-800/50 bg-red-900/20 text-red-500 hover:bg-red-900/40'
            }`}
          >
            {confirmReset ? '⚠ Confirm Reset?' : '🗑 Reset All'}
          </button>
        </div>
      </div>
    </>
  );
}

function Toggle({ label, enabled, onToggle, note }: { label: string; enabled: boolean; onToggle: () => void; note?: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-foreground">
        {label}
        {note && <span className="text-xs text-muted-foreground ml-1">{note}</span>}
      </span>
      <button
        onClick={onToggle}
        className={`w-10 h-5 rounded-full border transition-colors relative ${
          enabled ? 'bg-primary border-primary/70' : 'bg-slate-700 border-slate-600'
        }`}
      >
        <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${enabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
      </button>
    </div>
  );
}

function GameContent() {
  const { state } = useGame();
  const [autoAttack, setAutoAttack] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [animationsEnabled, setAnimationsEnabled] = useState(
    () => localStorage.getItem('dq-animations') !== 'false'
  );
  const [soundsEnabled, setSoundsEnabled] = useState(
    () => localStorage.getItem('dq-sounds') !== 'false'
  );

  const toggleAnimations = useCallback(() => {
    setAnimationsEnabled(v => { const next = !v; localStorage.setItem('dq-animations', String(next)); return next; });
  }, []);
  const toggleSounds = useCallback(() => {
    setSoundsEnabled(v => { const next = !v; localStorage.setItem('dq-sounds', String(next)); return next; });
  }, []);

  if (state.phase === 'player-dead') return <GameOver />;

  return (
    <div className={`flex flex-col min-h-screen md:h-screen md:overflow-hidden relative ${!animationsEnabled ? 'animations-off' : ''}`}>
      <GameHeader onOptions={() => setOptionsOpen(o => !o)} optionsOpen={optionsOpen} />

      {optionsOpen && (
        <OptionsPanel
          animationsEnabled={animationsEnabled}
          soundsEnabled={soundsEnabled}
          onToggleAnimations={toggleAnimations}
          onToggleSounds={toggleSounds}
          onClose={() => setOptionsOpen(false)}
        />
      )}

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
