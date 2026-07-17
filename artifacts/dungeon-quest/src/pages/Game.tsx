import { useState, useCallback, useRef, useEffect, useMemo } from 'react';
import { GameProvider } from '@/game/GameContext';
import { useStatsSync } from '@/hooks/useStatsSync';
import { useGame } from '@/game/useGame';
import { TopBar } from '@/components/TopBar';
import { Sidebar } from '@/components/Sidebar';
import { PlayerStatsPanel } from '@/components/PlayerStatsPanel';
import { CombatCenter } from '@/components/CombatCenter';
import { ActivityFeed, RecentCombatLog } from '@/components/ActivityFeed';
import { CombatZone } from '@/components/CombatZone';
import { MeadowZone } from '@/components/MeadowZone';
import { BottomPanel } from '@/components/BottomPanel';
import { ChatPanel } from '@/components/ChatPanel';
import { TABS, type Tab } from '@/game/tabs';
import { useGlobalBoost } from '@/hooks/useGlobalBoost';
import { GameOver } from './GameOver';
import { AnimatePresence, motion } from 'framer-motion';
import { useClerk } from '@clerk/react';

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

function ResetConfirmModal({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative z-10 w-full max-w-sm rounded-2xl border border-red-800/60 bg-[#0d1220] shadow-2xl p-6 flex flex-col gap-4"
        style={{ boxShadow: '0 0 60px rgba(220,38,38,0.15)' }}>
        <div className="flex items-center gap-3">
          <span className="text-3xl">⚠️</span>
          <div>
            <p className="text-white font-black text-base">Reset All Progress?</p>
            <p className="text-slate-400 text-xs mt-0.5">This cannot be undone.</p>
          </div>
        </div>
        <p className="text-slate-400 text-sm leading-relaxed">
          All kills, levels, gear, titles, souls, and zone progress will be permanently deleted. Your account will remain — only your save data is erased.
        </p>
        <div className="flex gap-3">
          <button onClick={onCancel}
            className="flex-1 py-2.5 rounded-xl text-sm font-semibold border border-slate-600/50 bg-slate-800/50 text-slate-300 hover:bg-slate-700/60 transition-colors">
            Cancel
          </button>
          <button onClick={onConfirm}
            className="flex-1 py-2.5 rounded-xl text-sm font-black border border-red-600/60 bg-red-900/40 text-red-300 hover:bg-red-800/60 transition-colors">
            🗑 Yes, Reset Everything
          </button>
        </div>
      </div>
    </div>
  );
}

function OptionsPanel({
  animationsEnabled, soundsEnabled,
  onToggleAnimations, onToggleSounds, onClose,
}: {
  animationsEnabled: boolean; soundsEnabled: boolean;
  onToggleAnimations: () => void; onToggleSounds: () => void; onClose: () => void;
}) {
  const { saveGame, resetGame, setHeroImage, heroImage } = useGame();
  const { signOut } = useClerk();
  const [showResetModal, setShowResetModal] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  function handleSave() {
    saveGame();
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1500);
  }

  function handleConfirmReset() {
    setShowResetModal(false);
    onClose();
    resetGame();
  }

  return (
    <>
      {showResetModal && (
        <ResetConfirmModal onConfirm={handleConfirmReset} onCancel={() => setShowResetModal(false)} />
      )}
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="absolute top-12 right-3 z-50 w-60 bg-card border border-border rounded-xl shadow-2xl p-4 flex flex-col gap-3">
        <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground">⚙ Options</div>
        <div className="flex flex-col gap-2">
          <Toggle label="Animations" enabled={animationsEnabled} onToggle={onToggleAnimations} />
          <Toggle label="Sounds" enabled={soundsEnabled} onToggle={onToggleSounds} note="(coming soon)" />
        </div>
        <div className="border-t border-border pt-2 flex flex-col gap-1.5">
          <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Hero Image</div>
          {heroImage && (
            <img src={heroImage} alt="Hero" className="w-full h-24 object-contain rounded-lg border border-border bg-black/20" />
          )}
          <label className="w-full py-1.5 rounded-lg text-xs font-semibold border border-slate-600/50 bg-slate-800/50 text-slate-300 hover:bg-slate-700/50 transition-colors cursor-pointer text-center block">
            {heroImage ? '🖼 Change Image' : '📷 Set Image'}
            <input type="file" accept="image/*" className="hidden"
              onChange={async e => { if (e.target.files?.[0]) setHeroImage(await resizeImage(e.target.files[0])); }} />
          </label>
          {heroImage && (
            <button onClick={() => setHeroImage(null)} className="w-full py-1 rounded text-xs text-red-400/60 hover:text-red-400 transition-colors">
              Remove Image
            </button>
          )}
        </div>
        <div className="border-t border-border pt-2 flex flex-col gap-2">
          <button onClick={handleSave}
            className="w-full py-1.5 rounded-lg text-xs font-semibold border border-emerald-700/50 bg-emerald-900/30 text-emerald-400 hover:bg-emerald-800/50 transition-colors">
            {savedFlash ? '✓ Saved!' : '💾 Save Game'}
          </button>
          <button onClick={() => setShowResetModal(true)}
            className="w-full py-1.5 rounded-lg text-xs font-semibold border border-red-800/50 bg-red-900/20 text-red-500 hover:bg-red-900/40 transition-colors">
            🗑 Reset All
          </button>
        </div>
        <div className="border-t border-border pt-2">
          <button
            onClick={() => signOut({ redirectUrl: `${import.meta.env.BASE_URL}` })}
            className="w-full py-1.5 rounded-lg text-xs font-semibold border border-slate-600/40 bg-slate-800/40 text-slate-400 hover:bg-slate-700/50 hover:text-slate-200 transition-colors">
            🚪 Log Out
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
      <button onClick={onToggle}
        className={`w-10 h-5 rounded-full border transition-colors relative ${enabled ? 'bg-primary border-primary/70' : 'bg-slate-700 border-slate-600'}`}>
        <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${enabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
      </button>
    </div>
  );
}

function UsernameModal() {
  const { state, renamePlayer } = useGame();
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  if (state.player.name !== 'Hero') return null;

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (trimmed.length < 2) { setError('Name must be at least 2 characters.'); return; }
    if (trimmed.length > 20) { setError('Name must be 20 characters or fewer.'); return; }
    renamePlayer(trimmed);
  }

  return (
    <motion.div className="fixed inset-0 z-[100] flex items-center justify-center"
      style={{ background: 'rgba(5,8,20,0.96)', backdropFilter: 'blur(8px)' }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <motion.div className="w-full max-w-sm mx-4 rounded-2xl border p-8 flex flex-col items-center gap-6"
        style={{ background: 'linear-gradient(160deg, #0d1528 0%, #111827 100%)', borderColor: 'rgba(201,162,39,0.4)', boxShadow: '0 0 60px rgba(201,162,39,0.15), 0 20px 60px rgba(0,0,0,0.8)' }}
        initial={{ scale: 0.9, y: 20, opacity: 0 }}
        animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ delay: 0.05, type: 'spring', stiffness: 260, damping: 22 }}>
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="IHAsolo" className="w-16 h-16" />
        <div className="text-center">
          <h2 className="text-2xl font-black mb-1" style={{ color: '#c9a227', fontFamily: 'Georgia, serif', textShadow: '0 0 20px rgba(201,162,39,0.5)' }}>
            Choose Your Name
          </h2>
          <p className="text-sm text-slate-400">This is how all other players will see you.<br />You can't change it later, so choose wisely.</p>
        </div>
        <form onSubmit={handleSubmit} className="w-full flex flex-col gap-3">
          <input ref={inputRef} value={input}
            onChange={e => { setInput(e.target.value); setError(''); }}
            maxLength={20} placeholder="Enter your hero name..."
            className="w-full px-4 py-3 rounded-xl text-white font-semibold text-center text-lg outline-none border transition-all"
            style={{ background: 'rgba(255,255,255,0.05)', borderColor: error ? 'rgba(239,68,68,0.6)' : 'rgba(201,162,39,0.4)', caretColor: '#c9a227' }}
            onFocus={e => (e.target.style.borderColor = '#c9a227')}
            onBlur={e => (e.target.style.borderColor = error ? 'rgba(239,68,68,0.6)' : 'rgba(201,162,39,0.4)')} />
          {error && <p className="text-xs text-red-400 text-center -mt-1">{error}</p>}
          <button type="submit" disabled={!input.trim()}
            className="w-full py-3 rounded-xl font-black text-base uppercase tracking-widest transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background: input.trim() ? 'linear-gradient(135deg, #c9a227 0%, #a07c1a 100%)' : 'rgba(201,162,39,0.2)',
              color: input.trim() ? '#0d1528' : '#c9a227',
              boxShadow: input.trim() ? '0 0 20px rgba(201,162,39,0.4)' : 'none',
            }}>
            Enter the Dungeon ⚔
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
}

function GameContent() {
  useStatsSync();
  const { state, heroImage } = useGame();
  const [autoAttack, setAutoAttack] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [activeTab, setActiveTab] = useState<Tab | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const { active: boostActive } = useGlobalBoost();

  const effectiveSpeed = speedMultiplier * (boostActive ? 6 : 1);
  const { setGameSpeed } = useGame();
  useEffect(() => { setGameSpeed(effectiveSpeed); }, [effectiveSpeed, setGameSpeed]);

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

  const skyFortressUnlocked =
    state.player.name === 'testIHAsolo' ||
    state.player.name === '1ManMonsteR' ||
    state.player.name === 'DracSinisteR' ||
    state.player.name === 'SilverDragoN' ||
    state.player.name.toLowerCase() === 'tester' ||
    (state.zoneBossKilled?.[11] === true);

  const isMeadowZone = state.zone.zoneId === 12 &&
    (['testIHAsolo','1ManMonsteR','DracSinisteR','SilverDragoN'].includes(state.player.name) ||
    state.player.name.toLowerCase() === 'tester');

  return (
    <div className={`game-shell flex flex-col ${!animationsEnabled ? 'animations-off' : ''}`}
      style={{ height: '100dvh', overflow: 'hidden' }}>
      <UsernameModal />

      {/* Top bar */}
      <TopBar
        onOptions={() => setOptionsOpen(o => !o)}
        optionsOpen={optionsOpen}
        speedMultiplier={speedMultiplier}
        onSpeedChange={setSpeedMultiplier}
      />

      {/* Options dropdown */}
      {optionsOpen && (
        <div className="relative z-50">
          <OptionsPanel
            animationsEnabled={animationsEnabled}
            soundsEnabled={soundsEnabled}
            onToggleAnimations={toggleAnimations}
            onToggleSounds={toggleSounds}
            onClose={() => setOptionsOpen(false)}
          />
        </div>
      )}

      {/* Body: sidebar + main */}
      <div className="game-body flex flex-1 min-h-0">

        {/* Sidebar */}
        <Sidebar
          activeTab={activeTab}
          onTabChange={(t) => setActiveTab(prev => prev === t ? null : t)}
          onClear={() => setActiveTab(null)}
          chatOpen={chatOpen}
          onChatToggle={() => setChatOpen(o => !o)}
          skyFortressUnlocked={skyFortressUnlocked}
          maxZoneReached={state.maxZoneReached}
          heroImage={heroImage}
        />

        {/* Main area */}
        <div className="flex flex-col flex-1 min-w-0 min-h-0">

          {/* Tab panel overlay (when a tab is open, covers the 3-col area) */}
          {activeTab !== null ? (
            <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
              <BottomPanel activeTab={activeTab} onTabChange={setActiveTab} />
            </div>
          ) : (
            /* ── 3-column game area ── */
            <div className="game-main-grid flex-1 min-h-0 flex overflow-hidden">

              {/* LEFT COL — player stats */}
              <div
                className="game-col-left flex flex-col border-r overflow-hidden"
                style={{ width: '200px', minWidth: '200px', borderColor: 'rgba(255,255,255,0.07)', background: 'rgba(4,6,16,0.85)' }}
              >
                <PlayerStatsPanel />
              </div>

              {/* CENTER COL — combat */}
              <div className="game-col-center flex flex-col flex-1 min-w-0 overflow-hidden">
                {isMeadowZone ? (
                  <MeadowZone />
                ) : (
                  <CombatCenter
                    autoAttack={autoAttack}
                    setAutoAttack={setAutoAttack}
                    speedMultiplier={effectiveSpeed}
                  />
                )}
              </div>

              {/* RIGHT COL — activity feed + combat log */}
              <div
                className="game-col-right flex flex-col border-l overflow-hidden"
                style={{ width: '220px', minWidth: '220px', borderColor: 'rgba(255,255,255,0.07)', background: 'rgba(4,6,16,0.85)' }}
              >
                {/* Activity feed — top half */}
                <div className="flex-1 min-h-0 overflow-hidden border-b flex flex-col"
                  style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
                  <ActivityFeed />
                </div>
                {/* Combat log — bottom half */}
                <div className="flex-1 min-h-0 overflow-hidden flex flex-col">
                  <RecentCombatLog />
                </div>
              </div>

            </div>
          )}

          {/* World Chat — always visible below */}
          {chatOpen && (
            <div className="flex-shrink-0 border-t" style={{ borderColor: 'rgba(99,102,241,0.2)', maxHeight: '220px' }}>
              <ChatPanel username={state.player.name} />
            </div>
          )}

        </div>
      </div>

      {state.phase === 'player-dead' && <GameOver />}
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
