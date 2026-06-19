import { useState, useRef } from 'react';
import { useGame } from '@/game/useGame';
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

  const { player, enemy, zone, maxZoneReached } = state;
  const zoneData = ZONES[zone.zoneId] ?? ZONES[0];
  const killsToAdvance = zoneData.killsToAdvance;
  const recordZone = ZONES[maxZoneReached] ?? ZONES[0];
  const fmt = (n: number) => n >= 1_000_000 ? `${(n/1_000_000).toFixed(1)}M` : n >= 1_000 ? `${(n/1_000).toFixed(1)}k` : String(n);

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
          <div
            className="text-xl font-extrabold text-cyan-300 tracking-wide leading-tight"
            style={{ textShadow: '0 0 12px rgba(34,211,238,0.5), 0 1px 3px rgba(0,0,0,0.8)' }}
          >
            {zoneData.name}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-sm px-2 py-0.5 bg-cyan-900/40 text-cyan-200 rounded-full border border-cyan-600/50 font-semibold">
              {zoneData.difficulty}
            </span>
            {killsToAdvance < Infinity && (
              <span className="text-sm font-bold text-slate-100 font-mono tabular-nums">
                <span className="text-amber-400">{zone.killsInZone}</span>
                <span className="text-slate-400 mx-0.5">/</span>
                <span className="text-slate-300">{killsToAdvance}</span>
              </span>
            )}
          </div>
          {killsToAdvance < Infinity && (
            <div className="header-zone-bar w-36 h-2 rounded-full overflow-hidden" style={{ background: 'rgba(15,23,42,0.85)', boxShadow: 'inset 0 1px 3px rgba(0,0,0,0.6), inset 0 0 0 1px rgba(255,255,255,0.15)' }}>
              <div
                className="h-full rounded-full transition-all duration-500"
                style={{
                  width: `${Math.min(100, (zone.killsInZone / killsToAdvance) * 100)}%`,
                  background: 'linear-gradient(90deg, #0e7490, #06b6d4, #67e8f9)',
                  boxShadow: '0 0 6px rgba(6,182,212,0.6)',
                }}
              />
            </div>
          )}
        </div>

        {/* Right — record + enemy + options */}
        <div className="flex items-center justify-end gap-3">

          {/* Record block */}
          <div
            className="flex-shrink-0 flex flex-col items-center px-2.5 py-1.5 rounded-xl border cursor-default select-none"
            style={{
              background: 'linear-gradient(135deg, rgba(120,53,15,0.55) 0%, rgba(161,98,7,0.45) 100%)',
              borderColor: 'rgba(251,191,36,0.55)',
              boxShadow: '0 0 14px rgba(251,191,36,0.25), inset 0 1px 0 rgba(255,255,255,0.06)',
            }}
            title={`Best zone reached: ${recordZone.name} · ${fmt(player.totalKills)} total kills`}
          >
            <div className="flex items-center gap-1 mb-0.5">
              <span className="text-amber-400 text-[11px] leading-none">🏆</span>
              <span
                className="text-[9px] uppercase tracking-widest font-extrabold text-amber-400"
                style={{ textShadow: '0 0 8px rgba(251,191,36,0.7)' }}
              >
                Record
              </span>
            </div>
            <span
              className="text-[11px] font-extrabold text-amber-200 leading-tight whitespace-nowrap"
              style={{ textShadow: '0 0 10px rgba(251,191,36,0.6)' }}
            >
              {recordZone.name}
            </span>
            <div className="flex items-center gap-1.5 mt-0.5">
              <span className="text-[9px] text-amber-500 tabular-nums font-mono">
                {recordZone.killsToAdvance === Infinity ? '∞ kills' : `${fmt(recordZone.killsToAdvance)} to clear`}
              </span>
            </div>
            <div
              className="text-[9px] text-amber-400/80 tabular-nums font-mono mt-0.5"
              style={{ textShadow: '0 0 6px rgba(251,191,36,0.4)' }}
            >
              ☠ {fmt(player.totalKills)} kills
            </div>
          </div>

          {/* Enemy info */}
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
