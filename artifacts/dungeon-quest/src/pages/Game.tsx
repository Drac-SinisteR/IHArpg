import { useState, useCallback, useRef, useEffect, useLayoutEffect } from 'react';
import { useAuth } from '@clerk/react';
import { GameProvider } from '@/game/GameContext';
import { useStatsSync } from '@/hooks/useStatsSync';
import { useGame } from '@/game/useGame';
import { TopBar } from '@/components/TopBar';
import { Sidebar } from '@/components/Sidebar';
import { PlayerStatsPanel } from '@/components/PlayerStatsPanel';
import { CombatCenter } from '@/components/CombatCenter';
import { BottomPanel } from '@/components/BottomPanel';
import { ChatPanel } from '@/components/ChatPanel';
import { HpBar } from '@/components/HpBar';
import { TABS, type Tab } from '@/game/tabs';
import { ZONES, VOID_ZONE_ID, BEYOND_ARENA_ID, ZONE_TOWER_UPGRADES, spawnEnemy } from '@/game/data';
import { fmtN } from '@/lib/utils';
import { getEventCountdown } from '@/lib/eventUtils';
import { setEventNavTarget, type EventSection } from '@/lib/eventNavStore';
import { useServerSave } from '@/hooks/useServerSave';
import { useGlobalBoost } from '@/hooks/useGlobalBoost';
import { useSessionLock } from '@/hooks/useSessionLock';
import { GameOver } from './GameOver';
import { RareDropPopup } from '@/components/RareDropPopup';
import { GemDropPopup } from '@/components/GemDropPopup';
import { GiftPopup } from '@/components/GiftPopup';
import { CraftFailPopup } from '@/components/CraftFailPopup';
import { LevelUpPopup } from '@/components/LevelUpPopup';
import { GatherLevelUpPopup } from '@/components/GatherLevelUpPopup';
import { motion } from 'framer-motion';
import { useClerk } from '@clerk/react';
import { CloudSaveStatus } from '@/components/CloudSaveStatus';

const SPEED_STEPS = [1, 2, 4, 6, 8, 10] as const;

function fmtMs(ms: number): string {
  const s = Math.ceil(ms / 1000);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const r = s % 60;
  if (h > 0) return `${h}h ${m.toString().padStart(2, '0')}m`;
  return m > 0 ? `${m}m ${r.toString().padStart(2, '0')}s` : `${s}s`;
}

function RightSidebarDevTools({ speedMultiplier, onSpeedChange }: { speedMultiplier: number; onSpeedChange: (v: number) => void }) {
  const { state } = useGame();
  const { active: boostActive, remainingMs: boostRemainingMs, activate: activateBoost } = useGlobalBoost();
  const playerName = state.player.name;
  const isBoostDev = playerName === 'DracSinisteR' || playerName === 'SilverDragoN';
  const isSpeedDev = playerName === '1ManMonsteR' || playerName === 'SilverDragoN' || playerName === 'DracSinisteR';
  if (!isBoostDev && !isSpeedDev) return null;
  return (
    <div className="flex-shrink-0 border-t px-2 py-2 flex flex-col gap-1.5"
      style={{ borderColor: 'rgba(120,35,185,0.40)', background: 'rgba(6,3,14,0.98)' }}>
      <div style={{ fontSize: '10px', fontWeight: 900, letterSpacing: '0.13em', textTransform: 'uppercase', color: '#dc2626', textShadow: '0 0 6px rgba(220,38,38,0.45)' }}>
        ⚙ Dev Tools
      </div>
      {isBoostDev && (
        <button
          onClick={() => activateBoost(playerName)}
          className="w-full py-1 rounded text-[11px] font-bold border transition-all active:scale-95"
          style={{
            background: boostActive ? 'rgba(120,40,200,0.22)' : 'rgba(120,40,200,0.07)',
            borderColor: boostActive ? 'rgba(147,51,234,0.65)' : 'rgba(147,51,234,0.30)',
            color: boostActive ? '#c084fc' : '#8060b0',
            boxShadow: boostActive ? '0 0 6px rgba(147,51,234,0.3)' : 'none',
          }}
        >
          {boostActive ? `⚡ ${fmtMs(boostRemainingMs)}` : '⚡ BOOST'}
        </button>
      )}
      {isSpeedDev && (
        <div className="flex items-center gap-0.5 flex-wrap">
          {SPEED_STEPS.map(s => {
            const active = speedMultiplier === s;
            return (
              <button key={s} onClick={() => onSpeedChange(s)}
                className="flex-1 text-[11px] font-bold px-1 py-0.5 rounded transition-all"
                style={{
                  background: active ? 'rgba(245,158,11,0.22)' : 'rgba(245,158,11,0.05)',
                  color: active ? '#f59e0b' : '#6b5535',
                  border: active ? '1px solid rgba(245,158,11,0.55)' : '1px solid rgba(245,158,11,0.14)',
                  boxShadow: active ? '0 0 5px rgba(245,158,11,0.28)' : 'none',
                }}
              >
                {s === 1 ? '1×' : `×${s}`}
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ── helpers ─────────────────────────────────────────────────── */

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

/* ── Modals / Panels ─────────────────────────────────────────── */

function ResetConfirmModal({ onConfirm, onCancel }: { onConfirm: () => void; onCancel: () => void }) {
  return (
    <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onCancel} />
      <div className="relative z-10 w-full max-w-sm rounded-2xl border border-red-800/60 bg-[#0d1220] shadow-2xl p-6 flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <span className="text-3xl">⚠️</span>
          <div>
            <p className="text-white font-black text-base">Reset All Progress?</p>
            <p className="text-slate-300 text-xs mt-0.5">This cannot be undone.</p>
          </div>
        </div>
        <p className="text-slate-300 text-sm leading-relaxed">
          All kills, levels, gear, titles, souls, and zone progress will be permanently deleted.
        </p>
        <div className="flex gap-3">
          <button onClick={onCancel} className="flex-1 py-2.5 rounded-xl text-sm font-semibold border border-slate-600/50 bg-slate-800/50 text-slate-300 hover:bg-slate-700/60 transition-colors">Cancel</button>
          <button onClick={onConfirm} className="flex-1 py-2.5 rounded-xl text-sm font-black border border-red-600/60 bg-red-900/40 text-red-300 hover:bg-red-800/60 transition-colors">🗑 Yes, Reset</button>
        </div>
      </div>
    </div>
  );
}

function Toggle({ label, enabled, onToggle, note }: { label: string; enabled: boolean; onToggle: () => void; note?: string }) {
  return (
    <div className="flex items-center justify-between">
      <span className="text-sm text-foreground">{label}{note && <span className="text-xs text-muted-foreground ml-1">{note}</span>}</span>
      <button onClick={onToggle} className={`w-10 h-5 rounded-full border transition-colors relative ${enabled ? 'bg-primary border-primary/70' : 'bg-slate-700 border-slate-600'}`}>
        <span className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow transition-transform ${enabled ? 'translate-x-5' : 'translate-x-0.5'}`} />
      </button>
    </div>
  );
}

function OptionsPanel({ animationsEnabled, soundsEnabled, announcementsEnabled, showCombatDrop, showCombatNodes, showPopups, onToggleAnimations, onToggleSounds, onToggleAnnouncements, onToggleCombatDrop, onToggleCombatNodes, onTogglePopups, onClose }: {
  animationsEnabled: boolean; soundsEnabled: boolean; announcementsEnabled: boolean;
  showCombatDrop: boolean; showCombatNodes: boolean; showPopups: boolean;
  onToggleAnimations: () => void; onToggleSounds: () => void; onToggleAnnouncements: () => void;
  onToggleCombatDrop: () => void; onToggleCombatNodes: () => void; onTogglePopups: () => void; onClose: () => void;
}) {
  const { saveGame, resetGame, setHeroImage, heroImage } = useGame();
  const { signOut } = useClerk();
  const [showResetModal, setShowResetModal] = useState(false);
  const [savedFlash, setSavedFlash] = useState<'idle' | 'saving' | 'ok' | 'fail'>('idle');

  return (
    <>
      {showResetModal && <ResetConfirmModal onConfirm={() => { setShowResetModal(false); onClose(); resetGame(); }} onCancel={() => setShowResetModal(false)} />}
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="options-panel-mobile absolute top-12 right-3 z-50 w-60 bg-card border border-border rounded-xl shadow-2xl p-4 flex flex-col gap-3 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 60px)' }}>
        <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground">⚙ Options</div>
        <div className="flex flex-col gap-2">
          <Toggle label="Animations" enabled={animationsEnabled} onToggle={onToggleAnimations} />
          <Toggle label="Sounds" enabled={soundsEnabled} onToggle={onToggleSounds} note="(coming soon)" />
          <Toggle label="World Announcements" enabled={announcementsEnabled} onToggle={onToggleAnnouncements} />
          <Toggle label="Floating Popups" enabled={showPopups} onToggle={onTogglePopups} />
        </div>
        <div className="border-t border-border pt-2 flex flex-col gap-1.5">
          <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Combat UI</div>
          <div className="flex flex-col gap-2">
            <Toggle label="Last Drop Card" enabled={showCombatDrop} onToggle={onToggleCombatDrop} />
            <Toggle label="Node Spawns" enabled={showCombatNodes} onToggle={onToggleCombatNodes} />
          </div>
        </div>
        <div className="border-t border-border pt-2 flex flex-col gap-1.5">
          <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Hero Image</div>
          {heroImage && <img src={heroImage} alt="Hero" className="w-full h-24 object-contain rounded-lg border border-border bg-black/20" />}
          <label className="w-full py-1.5 rounded-lg text-xs font-semibold border border-slate-600/50 bg-slate-800/50 text-slate-300 hover:bg-slate-700/50 transition-colors cursor-pointer text-center block">
            {heroImage ? '🖼 Change Image' : '📷 Set Image'}
            <input type="file" accept="image/*" className="hidden"
              onChange={async e => { if (e.target.files?.[0]) setHeroImage(await resizeImage(e.target.files[0])); }} />
          </label>
          {heroImage && <button onClick={() => setHeroImage(null)} className="w-full py-1 rounded text-xs text-red-400/60 hover:text-red-400 transition-colors">Remove Image</button>}
        </div>
        <div className="border-t border-border pt-2 flex flex-col gap-2">
          <button
            disabled={savedFlash === 'saving'}
            onClick={async () => {
              if (savedFlash === 'saving') return;
              setSavedFlash('saving');
              const ok = await saveGame();
              setSavedFlash(ok ? 'ok' : 'fail');
              setTimeout(() => setSavedFlash('idle'), 2000);
            }}
            className="w-full py-1.5 rounded-lg text-xs font-semibold border transition-colors"
            style={savedFlash === 'ok'
              ? { borderColor: 'rgba(52,211,153,0.6)', background: 'rgba(6,78,59,0.5)', color: '#34d399', cursor: 'default' }
              : savedFlash === 'fail'
              ? { borderColor: 'rgba(239,68,68,0.5)', background: 'rgba(127,29,29,0.4)', color: '#f87171', cursor: 'default' }
              : savedFlash === 'saving'
              ? { borderColor: 'rgba(100,116,139,0.4)', background: 'rgba(15,23,42,0.6)', color: '#a8c0d0', cursor: 'wait' }
              : { borderColor: 'rgba(4,120,87,0.5)', background: 'rgba(6,78,59,0.3)', color: '#34d399', cursor: 'pointer' }}>
            {savedFlash === 'saving' ? '⏳ Saving…' : savedFlash === 'ok' ? '✓ Saved!' : savedFlash === 'fail' ? '✗ Save failed' : '💾 Save Game'}
          </button>
        </div>
        <div className="border-t border-border pt-2">
          <a
            href="https://ko-fi.com/sinistergrind"
            target="_blank"
            rel="noopener noreferrer"
            className="w-full py-1.5 rounded-lg text-xs font-semibold border flex items-center justify-center gap-1.5 transition-colors"
            style={{
              background: 'rgba(0,191,165,0.12)',
              borderColor: 'rgba(0,191,165,0.35)',
              color: '#2dd4c0',
            }}
            onMouseEnter={e => { (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(0,191,165,0.22)'; }}
            onMouseLeave={e => { (e.currentTarget as HTMLAnchorElement).style.background = 'rgba(0,191,165,0.12)'; }}
          >
            <img src="https://storage.ko-fi.com/cdn/nav-logo-stroke.png" alt="Ko-fi" style={{ height: 14, width: 'auto' }} />
            Support on Ko-Fi
          </a>
        </div>
        <div className="border-t border-border pt-2">
          <button onClick={() => signOut({ redirectUrl: `${import.meta.env.BASE_URL}` })}
            className="w-full py-1.5 rounded-lg text-xs font-semibold border border-slate-600/40 bg-slate-800/40 text-slate-300 hover:bg-slate-700/50 hover:text-slate-200 transition-colors">
            🚪 Log Out
          </button>
        </div>
      </div>
    </>
  );
}

function UsernameModal() {
  const { state, renamePlayer } = useGame();
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  useEffect(() => { inputRef.current?.focus(); }, []);
  if (state.player.name !== 'Hero') return null;
  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = input.trim();
    if (trimmed.length < 2) { setError('Name must be at least 2 characters.'); return; }
    if (trimmed.length > 20) { setError('Name must be 20 characters or fewer.'); return; }
      renamePlayer(trimmed);
      return;
    setChecking(true);
    setError('');
    try {
      const res = await fetch(`/api/save/check-name?name=${encodeURIComponent(trimmed)}`, { credentials: 'include' });
      const data = await res.json();
      if (!data.available) {
        setError('That name is already taken. Please choose another.');
        setChecking(false);
        return;
      }
    } catch {
      setError('Could not verify name availability. Please try again.');
      setChecking(false);
      return;
    }
    setChecking(false);
    renamePlayer(trimmed);
  }
  return (
    <motion.div className="fixed inset-0 z-[100] flex items-center justify-center"
      style={{ background: 'rgba(5,8,20,0.96)', backdropFilter: 'blur(8px)' }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <motion.div className="w-full max-w-sm mx-4 rounded-2xl border p-8 flex flex-col items-center gap-6"
        style={{ background: 'linear-gradient(160deg,#0d1528 0%,#111827 100%)', borderColor: 'rgba(201,162,39,0.4)', boxShadow: '0 0 60px rgba(201,162,39,0.15),0 20px 60px rgba(0,0,0,0.8)' }}
        initial={{ scale: 0.9, y: 20, opacity: 0 }} animate={{ scale: 1, y: 0, opacity: 1 }}
        transition={{ delay: 0.05, type: 'spring', stiffness: 260, damping: 22 }}>
        <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="IHAsolo" className="w-16 h-16" />
        <div className="text-center">
          <h2 className="text-2xl font-black mb-1" style={{ color: '#c9a227', fontFamily: 'Georgia,serif', textShadow: '0 0 20px rgba(201,162,39,0.5)' }}>Choose Your Name</h2>
          <p className="text-sm text-slate-300">This is how all other players will see you.<br />You can't change it later, so choose wisely.</p>
        </div>
        <form onSubmit={handleSubmit} className="w-full flex flex-col gap-3">
          <input ref={inputRef} value={input} onChange={e => { setInput(e.target.value); setError(''); }}
            maxLength={20} placeholder="Enter your hero name..."
            className="w-full px-4 py-3 rounded-xl text-white font-semibold text-center text-lg outline-none border transition-all"
            style={{ background: 'rgba(255,255,255,0.05)', borderColor: error ? 'rgba(239,68,68,0.6)' : 'rgba(201,162,39,0.4)', caretColor: '#c9a227' }} />
          {error && <p className="text-xs text-red-400 text-center -mt-1">{error}</p>}
          <button type="submit" disabled={!input.trim() || checking}
            className="w-full py-3 rounded-xl font-black text-base uppercase tracking-widest transition-all disabled:opacity-40 disabled:cursor-not-allowed"
            style={{ background: input.trim() && !checking ? 'linear-gradient(135deg,#c9a227 0%,#a07c1a 100%)' : 'rgba(201,162,39,0.2)', color: input.trim() && !checking ? '#0d1528' : '#c9a227' }}>
            {checking ? 'Checking…' : 'Enter the Dungeon ⚔'}
          </button>
        </form>
      </motion.div>
    </motion.div>
  );
}

/* ── Zone + Event panels ──────────────────────────────────────── */

const PURCHASE_ACTIONS = new Set([
  'BUY_WEAPON','BUY_ARMOR','BUY_ACCESSORY','BUY_POTION','BUY_PIT_CRYSTAL',
  'BUY_ZERK_POTION','UPGRADE_POTIONS','UPGRADE_SKY_FORTRESS','BUY_FOUNDATION_STONE',
  'BUILD_PORTAL','ZONE_TOWER_UPGRADE','UNLOCK_ZONE','CRAFT_MEADOW_POTION',
  'ALLOCATE_MASTERY_MARK','EQUIP_TITLE','UNEQUIP_TITLE','SET_DISPLAY_TITLE',
  'PIT_START','UPGRADE_RAGE','UPGRADE_IRONSKIN','UPGRADE_BURST',
  'CRAFT_COMBAT_GEAR','EQUIP_CRAFTED_ITEM','UNEQUIP_CRAFTED_ITEM',
  'EQUIP_GATHER_GEAR','UNEQUIP_GATHER_GEAR',
  'DISMANTLE_GEAR','NPC_SELL_GEAR','TOGGLE_GEAR_LOCK',
  'ENCHANT_GEAR','ENCHANT_GATHER_GEAR',
  'MARKET_LIST_ITEM','MARKET_BUY_ITEM','MARKET_PLACE_BUY_ORDER',
  'MARKET_CANCEL_BUY_ORDER','MARKET_FILL_BUY_ORDER',
  'TRADE_DEDUCT_ITEMS','TRADE_RECEIVE_ITEMS',
  'SET_GEM_BONUSES','ADD_BOUND_GEMS',
]);

function ZoneEventRow({ onTower }: { onTower: () => void }) {
  const { state, dispatch: _dispatch, saveGame } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 0);
  }, [_dispatch, saveGame]);
  const { zone } = state;

  const towerPct = (() => {
    const upgMap = (state.zoneUpgrades ?? {})[zone.zoneId] ?? {};
    const relevant = ZONE_TOWER_UPGRADES.filter(u => u.type === 'combat');
    const totalLevels = relevant.reduce((s, u) => s + (upgMap[u.key] ?? 0), 0);
    const maxLevels   = relevant.reduce((s, u) => s + u.maxLevel, 0);
    return maxLevels > 0 ? Math.floor((totalLevels / maxLevels) * 100) : 0;
  })();
  const [, setTick] = useState(0);
  useEffect(() => { const id = setInterval(() => setTick(n => n + 1), 1000); return () => clearInterval(id); }, []);
  const now = Date.now();
  const potionActive = (state.meadowPotionExpiry ?? 0) > now;

  const pitMode = state.pitMode;
  const zoneData = ZONES[zone.zoneId] ?? ZONES[0];
  const ev = getEventCountdown();

  const zoneName = pitMode ? `Wave ${state.pitWave}` :
    zone.zoneId === BEYOND_ARENA_ID ? 'Combat Arena' :
    zone.zoneId === VOID_ZONE_ID ? 'The Void' :
    zoneData.name;
  const zoneLabel = pitMode ? '⚔ THE PIT' :
    (zone.zoneId === BEYOND_ARENA_ID || zone.zoneId === VOID_ZONE_ID) ? '🌟 THE BEYOND' :
    `ZONE ${zone.zoneId + 1}`;

  // Lock logic — only for normal combat zones (not Pit/Beyond/Void/last zone)
  const isNormalZone = !pitMode && zone.zoneId !== BEYOND_ARENA_ID && zone.zoneId !== VOID_ZONE_ID && zone.zoneId < ZONES.length - 1;
  const isLocked = state.lockedZoneId === zone.zoneId;
  // "Requirement met" = zone has been cleared at least once (locked loop or advance) OR cleared previously
  const reqMet = isNormalZone && (
    ((state.zoneBossKillCount ?? {})[zone.zoneId] ?? 0) > 0 ||
    !!(state.zoneBossKilled ?? {})[zone.zoneId]
  );
  // Green = locked AND requirement met
  const lockIsGreen = isLocked && reqMet;

  function handleLockClick() {
    if (!isNormalZone) return;
    if (!isLocked) {
      // Lock current zone
      dispatch({ type: 'LOCK_ZONE', payload: { zoneId: zone.zoneId } });
    } else if (lockIsGreen) {
      // Advance to next zone immediately
      const nextEnemy = spawnEnemy(zone.zoneId + 1, 0, state.enemyKillCounts);
      dispatch({ type: 'LOCK_ADVANCE_ZONE', payload: { nextEnemy } });
    } else {
      // Just unlock
      dispatch({ type: 'UNLOCK_ZONE' });
    }
  }

  return (
    <div className="flex flex-shrink-0 border-b" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
      {/* Zone panel — kills/HP only */}
      <div className="flex flex-col justify-center px-4 py-2 flex-1" style={{ borderColor: 'rgba(255,255,255,0.06)', background: 'rgba(13,17,23,0.6)' }}>

        {/* Zone name row + lock + Tower button */}
        <div className="flex items-center justify-between mb-1">
          <div className="flex items-center gap-2">
            <span className="text-[12px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded"
              style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8', border: '1px solid rgba(99,102,241,0.25)' }}>
              {zoneLabel}
            </span>
            <span className="text-[13px] font-bold" style={{ color: '#e2e8f0' }}>{zoneName}</span>
            {/* Zone lock toggle */}
            {isNormalZone && (
              <button
                onClick={handleLockClick}
                title={
                  !isLocked ? 'Lock zone (repeat on clear)' :
                  lockIsGreen ? 'Advance to next zone' :
                  'Unlock zone'
                }
                className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[13px] font-black transition-all active:scale-95"
                style={{
                  background: lockIsGreen
                    ? 'rgba(74,222,128,0.15)'
                    : isLocked
                      ? 'rgba(251,191,36,0.12)'
                      : 'rgba(255,255,255,0.05)',
                  border: lockIsGreen
                    ? '1px solid rgba(74,222,128,0.5)'
                    : isLocked
                      ? '1px solid rgba(251,191,36,0.35)'
                      : '1px solid rgba(255,255,255,0.12)',
                  color: lockIsGreen ? '#4ade80' : isLocked ? '#fbbf24' : '#64748b',
                  boxShadow: lockIsGreen ? '0 0 8px rgba(74,222,128,0.4)' : 'none',
                }}
              >
                <span style={{ fontSize: '12px' }}>{isLocked ? '🔒' : '🔓'}</span>
                {lockIsGreen && <span className="text-[12px] font-black tracking-wide" style={{ color: '#4ade80' }}>ADVANCE</span>}
              </button>
            )}
          </div>
          <button
            onClick={onTower}
            className="flex items-center gap-1.5 px-2 py-0.5 rounded text-[12px] font-black uppercase tracking-wide transition-all active:scale-95"
            style={{ background: 'rgba(250,204,21,0.08)', color: '#fbbf24', border: '1px solid rgba(250,204,21,0.2)' }}
          >
            🏰 Tower
            <span
              className="tabular-nums"
              style={{ color: towerPct >= 100 ? '#4ade80' : '#94a3b8', fontWeight: 700, fontSize: '12px', letterSpacing: 0 }}
            >
              {towerPct}%
            </span>
          </button>
        </div>

        {/* Kills/gather progress + HP bar */}
        <div className="zone-stats-row flex items-center gap-3">
          {!pitMode && zoneData?.killsToAdvance ? (
            /* Combat zones: kill progress */
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <span className="text-[14px] tabular-nums" style={{ color: '#a8c0d0' }}>
                ☠ <span style={{ color: '#e2e8f0', fontWeight: 700 }}>{fmtN(zone.killsInZone)}</span>/{fmtN(zoneData.killsToAdvance)}
              </span>
              <div className="h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)', width: '64px' }}>
                <div className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${Math.min(100, (zone.killsInZone / zoneData.killsToAdvance) * 100)}%`, background: '#6366f1' }} />
              </div>
            </div>
          ) : null}
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            <span className="text-[14px] flex-shrink-0" style={{ color: '#a8c0d0' }}>❤ HP</span>
            <div className="flex-1 min-w-0">
              <HpBar current={state.player.hp} max={state.player.maxHp} size="sm" showText={false} />
            </div>
            <span className="text-[14px] tabular-nums flex-shrink-0" style={{ color: '#a8c0d0' }}>{fmtN(state.player.hp)}/{fmtN(state.player.maxHp)}</span>
          </div>
        </div>
        {/* Gold — below HP bar */}
        <div className="flex items-center gap-1.5 mt-1">
          <span className="text-[14px] flex-shrink-0" style={{ color: '#a8c0d0' }}>💰 Gold</span>
          <span className="text-[14px] tabular-nums font-bold" style={{ color: '#f59e0b' }}>{fmtN(state.player.gold)}</span>
        </div>

      </div>
    </div>
  );
}

/* ── Horizontal Tabs Strip ────────────────────────────────────── */

const TAB_LABELS: Record<string, string> = {
  '🏹 Hunter\'s DB': "Hunter's DB",
  '🏆 Titles':       'Titles',
  '💀 Souls':        'Souls',
  '🏪 Shop':         'Shop',
  '📊 Status':       'Status',
  '🏅 Boards':       'Boards',
  '☠ Kill Log':      'Kill Log',
  '📜 Log':          'Log',
  '🗺 Atlas':        'Atlas',
  '🌌 The Beyond':   'The Beyond',
  '📘 Guide':        'Guide',
  '🏰 Sky Fortress': 'Sky Fortress',
  '🤝 Trading':      'Trading',
};

function TabsStrip({ activeTab, onTabChange, skyFortressUnlocked, maxZoneReached }: {
  activeTab: Tab | null;
  onTabChange: (t: Tab | null) => void;
  skyFortressUnlocked: boolean;
  maxZoneReached: number;
}) {
  const visibleTabs = TABS.filter(t => {
    if (t === '🏰 Sky Fortress' && !skyFortressUnlocked) return false;
    if (t === '💀 Souls' && maxZoneReached < 2) return false;
    if (t === '🛠 Dev Admin') return false; // hidden from mobile strip; accessible via sidebar only
    return true;
  });

  return (
    <div
      className="flex flex-shrink-0 border-b overflow-x-auto"
      style={{ borderColor: 'rgba(255,255,255,0.08)', background: '#0d1117', scrollbarWidth: 'none', height: '36px' }}
    >
      {visibleTabs.map(tab => {
        const isActive = activeTab === tab;
        return (
          <button
            key={tab}
            onClick={() => onTabChange(isActive ? null : tab)}
            className="flex-shrink-0 px-3 h-full text-[14px] font-medium whitespace-nowrap border-r transition-all"
            style={{
              borderColor: 'rgba(255,255,255,0.06)',
              background: isActive ? 'rgba(255,255,255,0.06)' : 'transparent',
              color: isActive ? '#e2e8f0' : '#94a3b8',
              borderBottom: isActive ? '2px solid #6366f1' : '2px solid transparent',
            }}
            onMouseEnter={e => { if (!isActive) (e.currentTarget as HTMLElement).style.color = '#94a3b8'; }}
            onMouseLeave={e => { if (!isActive) (e.currentTarget as HTMLElement).style.color = '#94a3b8'; }}
          >
            {TAB_LABELS[tab] ?? tab}
          </button>
        );
      })}
    </div>
  );
}

/* ── Main GameContent ─────────────────────────────────────────── */

function GameContent() {
  useStatsSync();
  useServerSave();
  const { state, heroImage } = useGame();
  const [autoAttack, setAutoAttack] = useState(() => localStorage.getItem('dq-autoattack') !== 'false');
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [speedMultiplier, setSpeedMultiplier] = useState(1);
  const [activeTab, setActiveTab] = useState<Tab | null>(null);
  const { active: boostActive } = useGlobalBoost();

  // ── Session lock: prevent two simultaneous logins for the same account ──
  const hasName = state.player.name !== 'Hero';
  const { status: sessionStatus, handleSignOut: sessionSignOut } = useSessionLock(hasName);

  if (sessionStatus === 'displaced') {
    return (
      <div className="fixed inset-0 z-[200] flex items-center justify-center p-4"
        style={{ background: 'rgba(5,8,20,0.97)', backdropFilter: 'blur(12px)' }}>
        <motion.div
          className="w-full max-w-sm rounded-2xl border p-8 flex flex-col items-center gap-5 text-center"
          style={{
            background: 'linear-gradient(160deg,#1a0a0a 0%,#120d1a 100%)',
            borderColor: 'rgba(239,68,68,0.4)',
            boxShadow: '0 0 60px rgba(239,68,68,0.15), 0 20px 60px rgba(0,0,0,0.9)',
          }}
          initial={{ scale: 0.85, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 22 }}>
          <div className="text-5xl">🔒</div>
          <div>
            <h2 className="text-xl font-black mb-2" style={{ color: '#ef4444', textShadow: '0 0 20px rgba(239,68,68,0.5)' }}>
              Session Ended
            </h2>
            <p className="text-slate-300 text-sm leading-relaxed">
              Your account was opened in another window or device.<br />
              Only one session is allowed at a time.
            </p>
          </div>
          <button
            onClick={sessionSignOut}
            className="w-full py-3 rounded-xl text-sm font-black border transition-all"
            style={{
              background: 'rgba(239,68,68,0.15)',
              borderColor: 'rgba(239,68,68,0.5)',
              color: '#fca5a5',
            }}>
            Sign Out
          </button>
        </motion.div>
      </div>
    );
  }

  const effectiveSpeed = speedMultiplier * (boostActive ? 6 : 1);
  const { setGameSpeed } = useGame();
  useEffect(() => { setGameSpeed(effectiveSpeed); }, [effectiveSpeed, setGameSpeed]);
  useEffect(() => { localStorage.setItem('dq-autoattack', String(autoAttack)); }, [autoAttack]);

  const [animationsEnabled, setAnimationsEnabled] = useState(() => localStorage.getItem('dq-animations') !== 'false');
  const [soundsEnabled, setSoundsEnabled] = useState(() => localStorage.getItem('dq-sounds') !== 'false');
  const [announcementsEnabled, setAnnouncementsEnabled] = useState(() => localStorage.getItem('dq-announcements') !== 'false');

  const CHAT_MIN = 80;
  const CHAT_MAX = 480;
  const CHAT_DEFAULT = 196;
  const [chatHeight, setChatHeight] = useState(() => {
    const stored = parseInt(localStorage.getItem('dq-chat-height') ?? '', 10);
    return isNaN(stored) ? CHAT_DEFAULT : Math.max(CHAT_MIN, Math.min(CHAT_MAX, stored));
  });
  const [chatCollapsed, setChatCollapsed] = useState(() => localStorage.getItem('dq-chat-collapsed') === 'true');
  const dragRef = useRef<{ startY: number; startH: number } | null>(null);
  const [lastChatMessageAt, setLastChatMessageAt] = useState(0);
  const lastChatReadRef = useRef(Date.now());

  const onDragStart = useCallback((e: React.MouseEvent) => {
    e.preventDefault();
    dragRef.current = { startY: e.clientY, startH: chatHeight };
    const onMove = (ev: MouseEvent) => {
      if (!dragRef.current) return;
      const delta = dragRef.current.startY - ev.clientY;
      const next = Math.max(CHAT_MIN, Math.min(CHAT_MAX, dragRef.current.startH + delta));
      setChatHeight(next);
    };
    const onUp = (ev: MouseEvent) => {
      if (!dragRef.current) return;
      const delta = dragRef.current.startY - ev.clientY;
      const next = Math.max(CHAT_MIN, Math.min(CHAT_MAX, dragRef.current.startH + delta));
      localStorage.setItem('dq-chat-height', String(next));
      dragRef.current = null;
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup', onUp);
    };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup', onUp);
  }, [chatHeight]);

  const toggleChatCollapse = useCallback(() => {
    setChatCollapsed(v => {
      const next = !v;
      localStorage.setItem('dq-chat-collapsed', String(next));
      return next;
    });
  }, []);

  // Poll for new messages only when chat is collapsed, so we can signal activity
  useEffect(() => {
    if (!chatCollapsed) {
      lastChatReadRef.current = Date.now();
      setLastChatMessageAt(0);
      return;
    }
    const BASE_URL = import.meta.env.BASE_URL.replace(/\/$/, '');
    const poll = async () => {
      try {
        const r = await fetch(`${BASE_URL}/api/chat`);
        if (!r.ok) return;
        const data = await r.json() as { messages: { created_at: string }[] };
        if (data.messages.length > 0) {
          const newest = new Date(data.messages[data.messages.length - 1].created_at).getTime();
          setLastChatMessageAt(newest);
        }
      } catch { /* non-critical */ }
    };
    poll();
    const id = setInterval(poll, 6000);
    return () => clearInterval(id);
  }, [chatCollapsed]);

  const chatHasNew = chatCollapsed && lastChatMessageAt > lastChatReadRef.current;
  const toggleAnimations = useCallback(() => {
    setAnimationsEnabled(v => { const n = !v; localStorage.setItem('dq-animations', String(n)); return n; });
  }, []);
  const toggleSounds = useCallback(() => {
    setSoundsEnabled(v => { const n = !v; localStorage.setItem('dq-sounds', String(n)); return n; });
  }, []);
  const toggleAnnouncements = useCallback(() => {
    setAnnouncementsEnabled(v => { const n = !v; localStorage.setItem('dq-announcements', String(n)); return n; });
  }, []);
  const [showCombatDrop, setShowCombatDrop] = useState(() => localStorage.getItem('dq-combat-drop') !== 'false');
  const [showCombatNodes, setShowCombatNodes] = useState(() => localStorage.getItem('dq-combat-nodes') !== 'false');
  const [showPopups, setShowPopups] = useState(() => localStorage.getItem('dq-popups') !== 'false');
  const toggleCombatDrop = useCallback(() => {
    setShowCombatDrop(v => { const n = !v; localStorage.setItem('dq-combat-drop', String(n)); return n; });
  }, []);
  const toggleCombatNodes = useCallback(() => {
    setShowCombatNodes(v => { const n = !v; localStorage.setItem('dq-combat-nodes', String(n)); return n; });
  }, []);
  const togglePopups = useCallback(() => {
    setShowPopups(v => { const n = !v; localStorage.setItem('dq-popups', String(n)); return n; });
  }, []);

  const skyFortressUnlocked =
    state.player.name === 'testIHAsolo' ||
    state.player.name === '1ManMonsteR' ||
    state.player.name === 'DracSinisteR' ||
    state.player.name === 'SilverDragoN' ||
    state.player.name.toLowerCase() === 'tester' ||
    (state.zoneBossKilled?.[11] === true);

  const { dispatch: _dispatch, saveGame } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 0);
  }, [_dispatch, saveGame]);

  const DEV_ACCOUNTS = ['testIHAsolo', '1ManMonsteR', 'DracSinisteR', 'SilverDragoN'];
  const isDevAccount = DEV_ACCOUNTS.includes(state.player.name) || state.player.name.toLowerCase() === 'tester';

  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const ev = getEventCountdown();
  const [shadowMode, setShadowMode] = useState(false);

  return (
    <div
      className={`flex game-shell ${!animationsEnabled ? 'animations-off' : ''}`}
      style={{ background: '#0d1117' }}
    >
      <UsernameModal />

      {/* ── Left sidebar — full height, flush to top ── */}
      <Sidebar
        activeTab={activeTab}
        onTabChange={setActiveTab}
        onOptions={() => setOptionsOpen(o => !o)}
        heroImage={heroImage}
        skyFortressUnlocked={skyFortressUnlocked}
        maxZoneReached={state.maxZoneReached}
      />

      {/* ── Center column (top bar + combat area) ── */}
      <div className="flex flex-col md:flex-1 md:min-w-0 md:min-h-0 mobile-safe-bottom">

        {/* Top bar — sticky on mobile so it stays visible while scrolling */}
        <div className="sticky top-0 z-30 flex-shrink-0 md:static md:relative">
          <TopBar
            onOptions={() => setOptionsOpen(o => !o)}
            optionsOpen={optionsOpen}
            speedMultiplier={speedMultiplier}
            onSpeedChange={setSpeedMultiplier}
            announcementsEnabled={announcementsEnabled}
            shadowMode={shadowMode}
            onShadowToggle={() => setShadowMode(v => !v)}
            onEventClick={(section: string) => {
              setEventNavTarget(section as EventSection);
              setActiveTab('📅 Events');
            }}
          />
          {optionsOpen && (
            <OptionsPanel
              animationsEnabled={animationsEnabled}
              soundsEnabled={soundsEnabled}
              announcementsEnabled={announcementsEnabled}
              showCombatDrop={showCombatDrop}
              showCombatNodes={showCombatNodes}
              showPopups={showPopups}
              onToggleAnimations={toggleAnimations}
              onToggleSounds={toggleSounds}
              onToggleAnnouncements={toggleAnnouncements}
              onToggleCombatDrop={toggleCombatDrop}
              onToggleCombatNodes={toggleCombatNodes}
              onTogglePopups={togglePopups}
              onClose={() => setOptionsOpen(false)}
            />
          )}
        </div>

        {/* Fixed overlays — sit above everything, gated by Floating Popups toggle */}
        {showPopups && <LevelUpPopup />}
        {showPopups && <GatherLevelUpPopup />}
        {showPopups && <RareDropPopup />}
        {showPopups && <GemDropPopup />}
        <GiftPopup />
        {showPopups && <CraftFailPopup />}

        {/* Zone + Event row */}
        <ZoneEventRow onTower={() => setActiveTab('🏰 Zone Tower')} />

        {/* Content area */}
        <div className="flex flex-col md:flex-row md:flex-1 md:min-h-0 md:min-w-0">
          {/* Always mounted so auto-attack/gather keeps running — hidden when a tab is open */}
          <div className={activeTab !== null ? 'hidden' : 'flex flex-col mobile-combat-area md:flex-1 md:min-w-0 overflow-hidden'}>
            <CombatCenter autoAttack={autoAttack} setAutoAttack={setAutoAttack} speedMultiplier={effectiveSpeed} showCombatDrop={showCombatDrop} showCombatNodes={showCombatNodes} announcementsEnabled={announcementsEnabled} showPopups={showPopups} />
          </div>
          {activeTab !== null && (
            <div className="tab-panel-wrapper md:flex-1 md:min-h-0 overflow-y-auto" style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.08) transparent' }}>
              <BottomPanel activeTab={activeTab} onTabChange={setActiveTab} />
            </div>
          )}
        </div>

        {/* World Chat — resizable */}
        <div
          className="flex-shrink-0 border-t flex flex-col"
          style={{
            borderColor: chatHasNew ? 'rgba(56,189,248,0.55)' : 'rgba(255,255,255,0.08)',
            height: chatCollapsed ? '32px' : `${chatHeight}px`,
            transition: dragRef.current ? 'none' : 'height 0.15s ease',
            overflow: 'hidden',
            boxShadow: chatHasNew ? '0 -2px 12px rgba(56,189,248,0.18)' : 'none',
          }}
        >
          {/* Drag handle + collapse toggle */}
          <div
            className="flex items-center flex-shrink-0 select-none"
            style={{
              height: '32px',
              background: chatHasNew ? 'rgba(10,25,40,0.95)' : 'rgba(13,17,23,0.9)',
              borderBottom: '1px solid rgba(255,255,255,0.06)',
              cursor: chatCollapsed ? 'default' : 'ns-resize',
              animation: chatHasNew ? 'chatBarGlow 2s ease-in-out infinite' : 'none',
            }}
            onMouseDown={chatCollapsed ? undefined : onDragStart}
          >
            <div className="flex items-center gap-1.5 px-2 flex-1 min-w-0 pointer-events-none">
              <span
                style={{
                  fontSize: '12px',
                  fontWeight: 700,
                  letterSpacing: '0.08em',
                  textTransform: 'uppercase',
                  color: chatHasNew ? '#38bdf8' : '#a8c0d0',
                  textShadow: chatHasNew ? '0 0 8px rgba(56,189,248,0.7)' : 'none',
                  animation: chatHasNew ? 'chatTextBlink 2s ease-in-out infinite' : 'none',
                }}
              >
                💬 World Chat {chatHasNew && <span style={{ fontSize: '10px', marginLeft: 4 }}>● NEW</span>}
              </span>
              {!chatCollapsed && <span style={{ fontSize: '12px', color: '#a8c0d0' }}>drag to resize</span>}
            </div>
            <button
              onMouseDown={e => e.stopPropagation()}
              onClick={toggleChatCollapse}
              style={{
                flexShrink: 0,
                height: '100%',
                padding: '0 10px',
                fontSize: '12px',
                fontWeight: 700,
                color: chatHasNew ? '#38bdf8' : '#64748b',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                letterSpacing: '0.05em',
              }}
              title={chatCollapsed ? 'Expand chat' : 'Collapse chat'}
            >
              {chatCollapsed ? '▲ Show' : '▼ Hide'}
            </button>
          </div>
          {!chatCollapsed && (
            <div className="flex-1 min-h-0 overflow-hidden">
              <ChatPanel username={state.player.name} />
            </div>
          )}
        </div>

      </div>

      {/* ── Right sidebar — full height, single scrollable column ── */}
      <div className="hidden md:flex flex-col flex-shrink-0 border-l overflow-hidden"
        style={{ width: '200px', borderColor: 'rgba(255,255,255,0.08)', background: '#0d1117' }}>

        {/* ── Logo corner — height synced with .topbar-shell (142px) to match left sidebar ── */}
        <div
          className="relative flex flex-col items-center justify-center gap-2 border-b flex-shrink-0 overflow-hidden"
          style={{ height: '142px', borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(13,17,23,0.4)' }}
        >
          {/* Emblem — faded background, same as left sidebar player card */}
          <img
            src={`${import.meta.env.BASE_URL}game-emblem.webp`}
            alt=""
            aria-hidden="true"
            className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
            style={{ opacity: 0.3, transform: 'scale(1.5)', transformOrigin: 'center center' }}
          />
          {/* IHA Helmet Logo */}
          <img
            src={`${import.meta.env.BASE_URL}logo.svg`}
            alt="IHAsolo"
            className="relative w-14 h-14"
            style={{ filter: 'drop-shadow(0 0 10px rgba(201,162,39,0.55))' }}
          />
          <span
            className="relative text-[13px] font-black tracking-widest uppercase"
            style={{ color: '#c9a227', textShadow: '0 0 12px rgba(201,162,39,0.5)', letterSpacing: '0.18em' }}
          >
            IHAsolo
          </span>
        </div>

        {/* Scrollable: compact event card + player stats */}
        <div className="flex-1 min-h-0 overflow-y-auto" style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.06) transparent' }}>

          {/* Player stats */}
          <PlayerStatsPanel />
        </div>

        {/* ── Bottom dock — Shadow, BETA, cloud save ── */}
        <div
          className="flex-shrink-0 flex flex-col items-center gap-2 px-3 py-3 border-t"
          style={{ borderColor: 'rgba(255,255,255,0.07)', background: 'rgba(8,5,16,0.92)' }}
        >
          {/* Shadow toggle */}
          <button
            onClick={() => setShadowMode(v => !v)}
            title={shadowMode ? 'Lift the Shadow' : 'Cast Shadow'}
            className="relative flex items-center justify-center gap-1.5 w-full px-2.5 py-1.5 rounded border transition-all active:scale-95"
            style={{
              background: shadowMode ? 'radial-gradient(circle at 40% 35%, #2a0000 0%, #060000 100%)' : 'rgba(28,4,8,0.70)',
              borderColor: shadowMode ? 'rgba(255,30,30,0.78)' : 'rgba(160,20,40,0.55)',
              boxShadow: shadowMode
                ? '0 0 10px 3px rgba(220,0,0,0.45), inset 0 0 8px rgba(255,40,40,0.12)'
                : '0 0 6px 1px rgba(180,10,40,0.28)',
              animation: shadowMode ? 'shadowPulse 1.6s ease-in-out infinite' : 'shadowIdlePulse 3s ease-in-out infinite',
              transition: 'box-shadow 0.4s ease, background 0.4s ease, border-color 0.4s ease',
            }}
          >
            {shadowMode && (
              <span style={{
                position: 'absolute', top: -4, right: -4,
                width: 8, height: 8, borderRadius: '50%',
                background: '#ff3333', boxShadow: '0 0 6px 2px rgba(255,50,50,0.8)',
                animation: 'shadowDotPulse 1.2s ease-in-out infinite',
                border: '1px solid rgba(255,100,100,0.6)',
              }} />
            )}
            <span style={{
              fontSize: '13px', lineHeight: 1,
              filter: shadowMode ? 'drop-shadow(0 0 4px rgba(255,60,60,0.9))' : 'drop-shadow(0 0 3px rgba(220,20,50,0.7))',
            }}>🌑</span>
            <span style={{
              fontSize: '12px', fontWeight: 900, letterSpacing: '0.08em', textTransform: 'uppercase',
              color: shadowMode ? '#ff5555' : '#cc2233',
              textShadow: shadowMode ? '0 0 6px rgba(255,60,60,0.8)' : '0 0 5px rgba(200,20,50,0.6)',
            }}>{shadowMode ? 'Resume' : 'Shadow'}</span>
          </button>

          {/* BETA refresh reminder */}
          <div
            className="flex items-center justify-center gap-1.5 w-full px-2.5 py-1 rounded border"
            style={{
              background: 'rgba(180,0,40,0.13)',
              borderColor: 'rgba(239,68,68,0.58)',
              boxShadow: '0 0 8px rgba(239,68,68,0.2)',
            }}
          >
            <span style={{ fontSize: '13px', lineHeight: 1 }}>🔄</span>
            <span style={{ fontSize: '12px', fontWeight: 900, letterSpacing: '0.1em', textTransform: 'uppercase', color: '#ff6080', textShadow: '0 0 6px rgba(255,60,80,0.5)' }}>BETA</span>
            <span style={{ fontSize: '11px', fontWeight: 600, color: '#f87171' }}>Refresh!</span>
          </div>

          {/* Cloud save status */}
          <div className="flex items-center justify-center">
            <CloudSaveStatus />
          </div>
        </div>

        {/* Dev tools — pinned to bottom, only visible to dev accounts */}
        <RightSidebarDevTools speedMultiplier={speedMultiplier} onSpeedChange={setSpeedMultiplier} />
      </div>

      {/* ── Mobile bottom nav (hidden on md+) ── */}
      <MobileNav activeTab={activeTab} onTabChange={setActiveTab} />

      {state.phase === 'player-dead' && <GameOver />}

      {/* ── Shadow Overlay ── */}
      {shadowMode && (
        <div
          className="fixed inset-0 pointer-events-none"
          style={{
            zIndex: 9000,
            background: 'radial-gradient(ellipse at center, rgba(20,20,20,0.6) 0%, rgba(0,0,0,0.97) 100%)',
            backdropFilter: 'brightness(0.08) grayscale(0.85)',
            WebkitBackdropFilter: 'brightness(0.08) grayscale(0.85)',
          }}
        />
      )}


      <style>{`
        @keyframes chatBarGlow {
          0%, 100% { background: rgba(10,25,40,0.95); box-shadow: inset 0 0 0 0 transparent; }
          50%       { background: rgba(14,35,55,0.98); box-shadow: inset 0 0 16px rgba(56,189,248,0.10); }
        }
        @keyframes chatTextBlink {
          0%, 100% { opacity: 1;   text-shadow: 0 0 8px rgba(56,189,248,0.7); }
          50%       { opacity: 0.6; text-shadow: 0 0 14px rgba(56,189,248,0.9); }
        }
        @keyframes shadowPulse {
          0%, 100% { box-shadow: 0 0 0 4px rgba(200,0,0,0.18), 0 0 22px 8px rgba(220,0,0,0.55), 0 0 60px 20px rgba(180,0,0,0.3), inset 0 0 18px rgba(255,40,40,0.18); }
          50%       { box-shadow: 0 0 0 6px rgba(200,0,0,0.28), 0 0 36px 14px rgba(255,0,0,0.75), 0 0 90px 30px rgba(200,0,0,0.45), inset 0 0 26px rgba(255,60,60,0.28); }
        }
        @keyframes shadowIdlePulse {
          0%, 100% { box-shadow: 0 0 0 2px rgba(140,0,0,0.12), 0 0 12px 4px rgba(160,0,0,0.35), inset 0 0 10px rgba(200,20,20,0.1); }
          50%       { box-shadow: 0 0 0 3px rgba(160,0,0,0.2),  0 0 20px 7px rgba(200,0,0,0.5),  inset 0 0 14px rgba(220,30,30,0.16); }
        }
        @keyframes shadowDotPulse {
          0%, 100% { opacity: 1; box-shadow: 0 0 6px 2px rgba(255,50,50,0.8); }
          50%       { opacity: 0.6; box-shadow: 0 0 10px 4px rgba(255,80,80,0.5); }
        }
      `}</style>
    </div>
  );
}

function MobileNav({ activeTab, onTabChange }: { activeTab: Tab | null; onTabChange: (t: Tab | null) => void }) {
  function nav(tab: Tab | null) { onTabChange(activeTab === tab ? null : tab); }
  const items: { label: string; icon: string; tab: Tab | null }[] = [
    { label: 'Play',  icon: '⚔',  tab: null },
    { label: 'Stats', icon: '📊',  tab: '📊 Status' },
    { label: 'Shop',  icon: '🏪',  tab: '🏪 Shop' },
    { label: 'Atlas', icon: '🗺',  tab: '🗺 Atlas' },
    { label: 'Log',   icon: '📜',  tab: '📋 Logs' },
  ];
  return (
    <div className="flex md:hidden fixed bottom-0 left-0 right-0 border-t z-50"
      style={{ background: '#0d1117', borderColor: 'rgba(255,255,255,0.12)', height: '52px' }}>
      {items.map(({ label, icon, tab }) => {
        const active = activeTab === tab;
        return (
          <button key={label} onClick={() => nav(tab)}
            className="flex-1 flex flex-col items-center justify-center gap-0.5 transition-colors"
            style={{ color: active ? '#818cf8' : '#64748b', background: active ? 'rgba(99,102,241,0.1)' : 'transparent' }}>
            <span style={{ fontSize: '19px', lineHeight: 1 }}>{icon}</span>
            <span style={{ fontSize: '12px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase' }}>{label}</span>
          </button>
        );
      })}
    </div>
  );
}

export function Game() {
  const { userId } = useAuth();
  // userId is guaranteed non-null here because Game only renders inside
  // Clerk's <Show when="signed-in">, but we key the provider on it so
  // switching accounts fully remounts and loads the correct save.
  if (!userId) return null;
  return (
    <GameProvider key={userId} userId={userId}>
      <GameContent />
    </GameProvider>
  );
}
