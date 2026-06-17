import { useState, useRef } from 'react';
import { useGame } from '@/game/GameContext';
import { ZONES } from '@/game/data';
import { HpBar } from './HpBar';

export function GameHeader() {
  const { state, saveGame, resetGame, renamePlayer } = useGame();
  const [savedFlash, setSavedFlash] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const nameInputRef = useRef<HTMLInputElement>(null);

  function handleSave() {
    saveGame();
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1500);
  }

  function handleReset() {
    if (!confirmReset) { setConfirmReset(true); return; }
    setConfirmReset(false);
    resetGame();
  }

  function startEditName() {
    setNameInput(state.player.name);
    setEditingName(true);
    setTimeout(() => nameInputRef.current?.select(), 10);
  }

  function commitName() {
    renamePlayer(nameInput);
    setEditingName(false);
  }

  const { player, enemy, zone } = state;
  const zoneData = ZONES[zone.zoneId] ?? ZONES[0];
  const killsToAdvance = zoneData.killsToAdvance;

  return (
    <header className="w-full border-b border-border bg-card/95 backdrop-blur-sm z-20">
      <div className="max-w-6xl mx-auto px-4 py-2">
        {/* Title + Save/Reset */}
        <div className="flex items-center justify-center gap-3 mb-1.5">
          <span className="text-xs uppercase tracking-widest text-muted-foreground">⚔ Dungeon Quest ⚔</span>
          <button
            onClick={handleSave}
            className="text-xs px-2 py-0.5 rounded border border-emerald-700/50 bg-emerald-900/30 text-emerald-400 hover:bg-emerald-800/50 transition-colors"
          >
            {savedFlash ? '✓ Saved!' : '💾 Save'}
          </button>
          <button
            onClick={handleReset}
            onBlur={() => setConfirmReset(false)}
            className={`text-xs px-2 py-0.5 rounded border transition-colors ${
              confirmReset
                ? 'border-red-500 bg-red-900/60 text-red-300 animate-pulse'
                : 'border-red-800/50 bg-red-900/20 text-red-500 hover:bg-red-900/40'
            }`}
          >
            {confirmReset ? '⚠ Confirm Reset?' : '🗑 Reset'}
          </button>
        </div>

        <div className="grid grid-cols-3 gap-4 items-start">
          {/* Player — name (editable), level, gold + XP bar */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              {editingName ? (
                <input
                  ref={nameInputRef}
                  value={nameInput}
                  onChange={e => setNameInput(e.target.value)}
                  onKeyDown={e => { if (e.key === 'Enter' || e.key === 'Escape') commitName(); }}
                  onBlur={commitName}
                  maxLength={20}
                  className="text-sm font-bold bg-transparent border-b border-primary text-foreground outline-none w-24"
                />
              ) : (
                <button
                  onClick={startEditName}
                  className="text-sm font-bold text-foreground hover:text-primary transition-colors flex items-center gap-1 group"
                  title="Click to rename"
                >
                  {player.name}
                  <span className="text-[10px] text-muted-foreground/40 group-hover:text-muted-foreground transition-colors">✏️</span>
                </button>
              )}
              <span className="text-xs px-2 py-0.5 bg-primary/20 text-primary rounded-full border border-primary/30">
                Lv. {player.level}
              </span>
              <span className="text-xs text-amber-400 font-bold">💰 {player.gold}</span>
            </div>
            <div>
              <div className="flex justify-between text-xs text-muted-foreground mb-0.5">
                <span>✨ XP</span>
                <span className="font-mono">{player.xp}/{player.xpToNext}</span>
              </div>
              <HpBar current={player.xp} max={player.xpToNext} color="xp" showText={false} size="sm" />
            </div>
          </div>

          {/* Zone — name, difficulty, progress */}
          <div className="flex flex-col items-center gap-1 text-center">
            <div className="text-sm font-bold text-cyan-400">{zoneData.name}</div>
            <div className="flex items-center gap-1.5">
              <span className="text-xs px-2 py-0.5 bg-cyan-900/30 text-cyan-300 rounded-full border border-cyan-700/40">
                {zoneData.difficulty}
              </span>
              {killsToAdvance < Infinity && (
                <span className="text-xs text-muted-foreground">
                  Zone: {zone.killsInZone}/{killsToAdvance}
                </span>
              )}
            </div>
            {killsToAdvance < Infinity && (
              <div className="w-24 h-1.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
                <div
                  className="h-full hp-bar-fill bg-cyan-500 rounded-full"
                  style={{ width: `${Math.min(100, (zone.killsInZone / killsToAdvance) * 100)}%` }}
                />
              </div>
            )}
          </div>

          {/* Enemy — level, name, ATK, DEF */}
          <div className="flex flex-col gap-1 items-end">
            <div className="flex items-center gap-2">
              <span className="text-xs px-2 py-0.5 bg-red-900/30 text-red-300 rounded-full border border-red-700/40">
                Lv. {enemy.level}
              </span>
              <span className="text-sm font-bold text-foreground">{enemy.emoji} {enemy.name}</span>
            </div>
            <div className="flex gap-3 text-xs text-muted-foreground">
              <span>⚔ {enemy.attack}</span>
              <span>🛡 {enemy.defense}</span>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
