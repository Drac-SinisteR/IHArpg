import { useState, useRef, useEffect } from 'react';
import { useGame } from '@/game/useGame';
import { ZONES } from '@/game/data';
import { HpBar } from './HpBar';

const FANTASY_NAMES = [
  'DragonSlayer99','ShadowMage','IronKnight','VoidWalker','StormBringer',
  'CrimsonBlade','NightReaper','GoldSeeker','RuneWarden','AshPhoenix',
  'DarkArcher','FrostLich','BoneCrusher','FlameHeart','SilverFang',
  'GrimReaper','MysticRogue','BloodHunter','ThunderAxe','CursedSoul',
  'StarPaladin','VenomStrike','SteelClaw','EmberMage','SoulForge',
  'TwilightBard','GhostRider','CosmicWarden','AbyssLord','InfernoKnight',
];

const ZONE_NAMES = ZONES.map(z => z.name);

function makeOnlinePlayers(seed: number) {
  const rng = (n: number) => (seed * 1103515245 + 12345 + n * 7) & 0x7fffffff;
  const count = 14 + (rng(0) % 12);
  const used = new Set<string>();
  const list: { name: string; zone: string }[] = [];
  for (let i = 0; i < count; i++) {
    let name = FANTASY_NAMES[rng(i * 3) % FANTASY_NAMES.length];
    if (used.has(name)) name = name + (rng(i) % 99 + 1);
    used.add(name);
    list.push({ name, zone: ZONE_NAMES[rng(i * 7) % ZONE_NAMES.length] });
  }
  return list;
}

function makeLivesLost(seed: number): number {
  const base = 52847;
  const drift = Math.floor(Date.now() / 120000) % 9999;
  return base + drift + ((seed * 31337) & 0x3ff);
}

function makeGlobalBest(seed: number): { name: string; zone: string } {
  const rng = (seed * 1103515245 + 99999) & 0x7fffffff;
  const topZones = ZONE_NAMES.slice(-6);
  return {
    name: FANTASY_NAMES[rng % FANTASY_NAMES.length],
    zone: topZones[((rng >> 4) + seed) % topZones.length],
  };
}

interface GameHeaderProps {
  onOptions: () => void;
  optionsOpen: boolean;
}

export function GameHeader({ onOptions, optionsOpen }: GameHeaderProps) {
  const { state, renamePlayer } = useGame();
  const [editingName, setEditingName] = useState(false);
  const [nameInput, setNameInput] = useState('');
  const nameInputRef = useRef<HTMLInputElement>(null);

  const [showOnline, setShowOnline] = useState(false);
  const [seed, setSeed] = useState(() => Math.floor(Math.random() * 100000));
  const popupRef = useRef<HTMLDivElement>(null);
  const btnRef = useRef<HTMLButtonElement>(null);

  const onlinePlayers = makeOnlinePlayers(seed);

  useEffect(() => {
    const interval = setInterval(() => setSeed(s => s + Math.floor(Math.random() * 5) + 1), 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (!showOnline) return;
    function handleClick(e: MouseEvent) {
      if (
        popupRef.current && !popupRef.current.contains(e.target as Node) &&
        btnRef.current && !btnRef.current.contains(e.target as Node)
      ) {
        setShowOnline(false);
      }
    }
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [showOnline]);

  function startEdit() {
    setNameInput(state.player.name);
    setEditingName(true);
    setTimeout(() => nameInputRef.current?.select(), 10);
  }

  function commitName() {
    renamePlayer(nameInput);
    setEditingName(false);
  }

  const { player, zone, maxZoneReached, recordKillsInZone } = state;
  const zoneData = ZONES[zone.zoneId] ?? ZONES[0];
  const killsToAdvance = zoneData.killsToAdvance;
  const recordZone = ZONES[maxZoneReached] ?? ZONES[0];
  const fmt = (n: number) => n >= 1_000_000 ? `${(n/1_000_000).toFixed(1)}M` : n >= 1_000 ? `${(n/1_000).toFixed(1)}k` : String(n);
  const livesLost = makeLivesLost(seed);
  const globalBest = makeGlobalBest(seed);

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

        {/* Right — my record + global best + lives lost + online + options */}
        <div className="flex items-center justify-end gap-2">

          {/* My record */}
          <div
            className="flex-shrink-0 flex flex-col items-center px-2.5 py-1.5 rounded-xl border cursor-default select-none"
            style={{
              background: 'linear-gradient(135deg, rgba(120,53,15,0.55) 0%, rgba(161,98,7,0.45) 100%)',
              borderColor: 'rgba(251,191,36,0.55)',
              boxShadow: '0 0 14px rgba(251,191,36,0.25), inset 0 1px 0 rgba(255,255,255,0.06)',
            }}
            title={`Your best zone: ${recordZone.name} · ${fmt(player.totalKills)} total kills`}
          >
            <div className="flex items-center gap-1 mb-0.5">
              <span className="text-amber-400 text-[11px] leading-none">🏆</span>
              <span className="text-[9px] uppercase tracking-widest font-extrabold text-amber-400" style={{ textShadow: '0 0 8px rgba(251,191,36,0.7)' }}>
                My Best
              </span>
            </div>
            <span className="text-[11px] font-extrabold text-amber-200 leading-tight whitespace-nowrap" style={{ textShadow: '0 0 10px rgba(251,191,36,0.6)' }}>
              {recordZone.name}
            </span>
            <span className="text-[9px] text-amber-500 tabular-nums font-mono mt-0.5">☠ {fmt(recordKillsInZone)} kills</span>
          </div>

          {/* Global best record */}
          <div
            className="flex-shrink-0 flex flex-col items-center px-2.5 py-1.5 rounded-xl border cursor-default select-none"
            style={{
              background: 'linear-gradient(135deg, rgba(49,10,80,0.6) 0%, rgba(88,28,135,0.45) 100%)',
              borderColor: 'rgba(192,132,252,0.5)',
              boxShadow: '0 0 12px rgba(168,85,247,0.2), inset 0 1px 0 rgba(255,255,255,0.06)',
            }}
            title={`Server #1 — ${globalBest.name} reached ${globalBest.zone}`}
          >
            <div className="flex items-center gap-1 mb-0.5">
              <span className="text-violet-300 text-[11px] leading-none">👑</span>
              <span className="text-[9px] uppercase tracking-widest font-extrabold text-violet-400" style={{ textShadow: '0 0 8px rgba(192,132,252,0.7)' }}>
                #1 Player
              </span>
            </div>
            <span className="text-[11px] font-extrabold text-violet-200 leading-tight whitespace-nowrap" style={{ textShadow: '0 0 10px rgba(192,132,252,0.5)' }}>
              {globalBest.name}
            </span>
            <span className="text-[9px] text-violet-400 truncate max-w-[90px] mt-0.5">{globalBest.zone}</span>
          </div>

          {/* Lives lost */}
          <div
            className="flex-shrink-0 flex flex-col items-center px-2.5 py-1.5 rounded-xl border cursor-default select-none"
            style={{
              background: 'linear-gradient(135deg, rgba(60,10,10,0.6) 0%, rgba(127,29,29,0.4) 100%)',
              borderColor: 'rgba(248,113,113,0.4)',
              boxShadow: '0 0 10px rgba(239,68,68,0.15), inset 0 1px 0 rgba(255,255,255,0.05)',
            }}
            title="Total lives lost across all players since launch"
          >
            <div className="flex items-center gap-1 mb-0.5">
              <span className="text-red-400 text-[11px] leading-none">💀</span>
              <span className="text-[9px] uppercase tracking-widest font-extrabold text-red-400" style={{ textShadow: '0 0 8px rgba(248,113,113,0.7)' }}>
                Lives Lost
              </span>
            </div>
            <span className="text-[11px] font-extrabold text-red-200 leading-tight tabular-nums font-mono" style={{ textShadow: '0 0 8px rgba(239,68,68,0.5)' }}>
              {livesLost.toLocaleString()}
            </span>
            <span className="text-[9px] text-red-500 mt-0.5">all players</span>
          </div>

          {/* Online players button */}
          <div className="relative flex-shrink-0">
            <button
              ref={btnRef}
              onClick={() => setShowOnline(v => !v)}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                showOnline
                  ? 'bg-emerald-900/40 border-emerald-500/60 text-emerald-300'
                  : 'bg-emerald-950/30 border-emerald-700/40 text-emerald-400 hover:border-emerald-500/60 hover:text-emerald-300'
              }`}
              title="Online players"
            >
              <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)] animate-pulse" />
              {onlinePlayers.length} online
            </button>

            {showOnline && (
              <div
                ref={popupRef}
                className="absolute right-0 top-full mt-2 w-56 rounded-xl border border-emerald-700/50 shadow-2xl z-50 overflow-hidden"
                style={{ background: 'rgba(10,20,15,0.97)', backdropFilter: 'blur(12px)' }}
              >
                <div className="px-3 py-2 border-b border-emerald-900/60 flex items-center gap-2">
                  <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-400 shadow-[0_0_6px_rgba(52,211,153,0.9)]" />
                  <span className="text-xs font-bold text-emerald-300 uppercase tracking-widest">
                    {onlinePlayers.length} Online
                  </span>
                </div>
                <ul className="max-h-64 overflow-y-auto py-1 custom-scrollbar">
                  {onlinePlayers.map((p, i) => (
                    <li key={i} className="flex items-center justify-between px-3 py-1.5 hover:bg-emerald-900/20 transition-colors">
                      <span className="text-xs font-semibold text-slate-200 truncate max-w-[120px]">{p.name}</span>
                      <span className="text-[10px] text-emerald-600 truncate ml-2">{p.zone}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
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
