import { useState, useRef } from 'react';
import { useGame } from '@/game/GameContext';
import { ZONES } from '@/game/data';
import { HpBar } from './HpBar';

interface GameHeaderProps {
  onOptions: () => void;
  optionsOpen: boolean;
}

export function GameHeader({ onOptions, optionsOpen }: GameHeaderProps) {
  const { state, renamePlayer } = useGame();
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const nameInputRef = useRef<HTMLInputElement>(null);

  function startEdit() {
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
    <header className="w-full border-b border-border bg-card/95 backdrop-blur-sm z-20 flex-shrink-0">
      <div className="header-inner px-4 py-2 grid grid-cols-3 gap-4 items-center">

        {/* Left — player */}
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
                onClick={startEdit}
                title="Click to rename"
                className="text-sm font-bold text-foreground hover:text-primary transition-colors flex items-center gap-1 group"
              >
                {player.name}
                <span className="text-[10px] text-slate-400 group-hover:text-slate-200 transition-colors">✏️</span>
              </button>
            )}
            <span className="text-xs px-2 py-0.5 bg-primary/20 text-primary rounded-full border border-primary/30">
              Lv.{player.level}
            </span>
            <span className="text-xs text-amber-400 font-bold">💰 {player.gold}</span>
          </div>
          <div className="header-xp-row">
            <div className="flex justify-between text-[10px] text-slate-300 mb-0.5">
              <span>✨ XP</span>
              <span className="font-mono">{player.xp}/{player.xpToNext}</span>
            </div>
            <HpBar current={player.xp} max={player.xpToNext} color="xp" showText={false} size="sm" />
          </div>
        </div>

        {/* Center — zone */}
        <div className="flex flex-col items-center gap-1 text-center">
          <div className="text-sm font-bold text-cyan-400">{zoneData.name}</div>
          <div className="flex items-center gap-1.5">
            <span className="text-xs px-2 py-0.5 bg-cyan-900/30 text-cyan-300 rounded-full border border-cyan-700/40">
              {zoneData.difficulty}
            </span>
            {killsToAdvance < Infinity && (
              <span className="text-xs text-slate-200 font-mono">
                {zone.killsInZone}/{killsToAdvance}
              </span>
            )}
          </div>
          {killsToAdvance < Infinity && (
            <div className="header-zone-bar w-24 h-1.5 bg-slate-800 rounded-full overflow-hidden border border-slate-700">
              <div
                className="h-full hp-bar-fill bg-cyan-500 rounded-full"
                style={{ width: `${Math.min(100, (zone.killsInZone / killsToAdvance) * 100)}%` }}
              />
            </div>
          )}
        </div>

        {/* Right — enemy + options */}
        <div className="flex items-start justify-end gap-3">
          <div className="flex flex-col gap-1 items-end">
            <div className="flex items-center gap-2">
              <span className="text-xs px-2 py-0.5 bg-red-900/30 text-red-300 rounded-full border border-red-700/40">
                Lv.{enemy.level}
              </span>
              <span className="text-sm font-bold text-foreground">{enemy.emoji} {enemy.name}</span>
            </div>
            <div className="flex gap-3 text-xs text-slate-200">
              <span>⚔ <span className="text-red-400 font-bold">{enemy.attack}</span></span>
              <span>🛡 <span className="text-slate-300 font-bold">{enemy.defense}</span></span>
            </div>
          </div>

          <button
            onClick={onOptions}
            className={`p-1.5 rounded-lg border transition-colors flex-shrink-0 ${
              optionsOpen
                ? 'bg-primary/20 border-primary/50 text-primary'
                : 'border-slate-600 text-slate-200 hover:text-white hover:border-slate-400'
            }`}
            title="Options"
          >
            ⚙️
          </button>
        </div>

      </div>
    </header>
  );
}
