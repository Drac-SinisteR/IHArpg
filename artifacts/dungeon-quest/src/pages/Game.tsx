import { useState, useCallback } from 'react';
import { GameProvider } from '@/game/GameContext';
import { useStatsSync } from '@/hooks/useStatsSync';
import { useGame } from '@/game/useGame';
import { GameHeader } from '@/components/GameHeader';
import { CombatZone } from '@/components/CombatZone';
import { BottomPanel } from '@/components/BottomPanel';
import { GameOver } from './GameOver';

async function resizeImage(file: File, maxPx = 400): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(maxPx / img.width, maxPx / img.height, 1);
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      canvas.getContext('2d')!.drawImage(img, 0, 0, canvas.width, canvas.height);
      URL.revokeObjectURL(img.src);
      resolve(canvas.toDataURL('image/jpeg', 0.9));
    };
    img.src = URL.createObjectURL(file);
  });
}

function OptionsPanel({
  animationsEnabled, soundsEnabled,
  onToggleAnimations, onToggleSounds, onClose,
}: {
  animationsEnabled: boolean; soundsEnabled: boolean;
  onToggleAnimations: () => void; onToggleSounds: () => void; onClose: () => void;
}) {
  const { saveGame, resetGame, setHeroImage, state } = useGame();
  const [confirmReset, setConfirmReset] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const heroImage = state.player.heroImage ?? null;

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

        {/* Hero Image */}
        <div className="border-t border-border pt-2 flex flex-col gap-1.5">
          <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Hero Image</div>
          {heroImage && (
            <img src={heroImage} alt="Hero" className="w-full h-24 object-contain rounded-lg border border-border bg-black/20" />
          )}
          <label className="w-full py-1.5 rounded-lg text-xs font-semibold border border-slate-600/50 bg-slate-800/50 text-slate-300 hover:bg-slate-700/50 transition-colors cursor-pointer text-center block">
            {heroImage ? '🖼 Change Image' : '📷 Set Image'}
            <input
              type="file"
              accept="image/*"
              className="hidden"
              onChange={async e => { if (e.target.files?.[0]) setHeroImage(await resizeImage(e.target.files[0])); }}
            />
          </label>
          {heroImage && (
            <button
              onClick={() => setHeroImage(null)}
              className="w-full py-1 rounded text-xs text-red-400/60 hover:text-red-400 transition-colors"
            >
              Remove Image
            </button>
          )}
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
  useStatsSync();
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
    <div className={`flex flex-col min-h-screen relative ${!animationsEnabled ? 'animations-off' : ''}`}>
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
