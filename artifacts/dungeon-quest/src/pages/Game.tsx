import { useState, useCallback, useRef, useEffect, useLayoutEffect } from 'react';
import { useAuth } from '@clerk/react';
import { GameProvider } from '@/game/GameContext';
import { useStatsSync } from '@/hooks/useStatsSync';
import { useGame } from '@/game/useGame';
import { TopBar } from '@/components/TopBar';
import { Sidebar } from '@/components/Sidebar';
import { PlayerStatsPanel } from '@/components/PlayerStatsPanel';
import { CombatCenter } from '@/components/CombatCenter';
import { MeadowZone } from '@/components/MeadowZone';
import { BottomPanel } from '@/components/BottomPanel';
import { ChatPanel } from '@/components/ChatPanel';
import { HpBar } from '@/components/HpBar';
import { TABS, type Tab } from '@/game/tabs';
import { ZONES, VOID_ZONE_ID, BEYOND_ARENA_ID, ZONE_TOWER_UPGRADES, spawnEnemy } from '@/game/data';
import { fmtN } from '@/lib/utils';
import { getEventCountdown } from '@/lib/eventUtils';
import { isMeadowWindowActive } from '@/lib/meadowWindowUtils';
import { useServerSave } from '@/hooks/useServerSave';
import { useGlobalBoost } from '@/hooks/useGlobalBoost';
import { useSessionLock } from '@/hooks/useSessionLock';
import { GameOver } from './GameOver';
import { RareDropPopup } from '@/components/RareDropPopup';
import { GemDropPopup } from '@/components/GemDropPopup';
import { LevelUpPopup } from '@/components/LevelUpPopup';
import { GatherLevelUpPopup } from '@/components/GatherLevelUpPopup';
import { motion } from 'framer-motion';
import { useClerk } from '@clerk/react';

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

function OptionsPanel({ animationsEnabled, soundsEnabled, announcementsEnabled, onToggleAnimations, onToggleSounds, onToggleAnnouncements, onClose }: {
  animationsEnabled: boolean; soundsEnabled: boolean; announcementsEnabled: boolean;
  onToggleAnimations: () => void; onToggleSounds: () => void; onToggleAnnouncements: () => void; onClose: () => void;
}) {
  const { saveGame, resetGame, setHeroImage, heroImage } = useGame();
  const { signOut } = useClerk();
  const [showResetModal, setShowResetModal] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);

  return (
    <>
      {showResetModal && <ResetConfirmModal onConfirm={() => { setShowResetModal(false); onClose(); resetGame(); }} onCancel={() => setShowResetModal(false)} />}
      <div className="fixed inset-0 z-40" onClick={onClose} />
      <div className="absolute top-12 right-3 z-50 w-60 bg-card border border-border rounded-xl shadow-2xl p-4 flex flex-col gap-3">
        <div className="text-xs font-bold uppercase tracking-widest text-muted-foreground">⚙ Options</div>
        <div className="flex flex-col gap-2">
          <Toggle label="Animations" enabled={animationsEnabled} onToggle={onToggleAnimations} />
          <Toggle label="Sounds" enabled={soundsEnabled} onToggle={onToggleSounds} note="(coming soon)" />
          <Toggle label="World Announcements" enabled={announcementsEnabled} onToggle={onToggleAnnouncements} />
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
          <button onClick={() => { saveGame(); setSavedFlash(true); setTimeout(() => setSavedFlash(false), 1500); }}
            className="w-full py-1.5 rounded-lg text-xs font-semibold border border-emerald-700/50 bg-emerald-900/30 text-emerald-400 hover:bg-emerald-800/50 transition-colors">
            {savedFlash ? '✓ Saved!' : '💾 Save Game'}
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
  'ALLOCATE_MASTERY_MARK','EQUIP_TITLE','UNEQUIP_TITLE','PIT_START','UPGRADE_RAGE','UPGRADE_IRONSKIN','UPGRADE_BURST',
]);

function ZoneEventRow({ onTower }: { onTower: () => void }) {
  const { state, dispatch: _dispatch, saveGame } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 300);
  }, [_dispatch, saveGame]);
  const { zone } = state;

  const towerPct = (() => {
    const upgMap = (state.zoneUpgrades ?? {})[zone.zoneId] ?? {};
    const isMeadow = zone.zoneId === 12;
    const relevant = ZONE_TOWER_UPGRADES.filter(u => u.type === (isMeadow ? 'gather' : 'combat'));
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

  // Lock logic — only for normal combat zones (not Meadow/Pit/Beyond/Void/last zone)
  const isNormalZone = !pitMode && zone.zoneId !== 12 && zone.zoneId !== BEYOND_ARENA_ID && zone.zoneId !== VOID_ZONE_ID && zone.zoneId < ZONES.length - 1;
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
            <span className="text-[9px] font-black uppercase tracking-widest px-1.5 py-0.5 rounded"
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
                className="flex items-center gap-1 px-1.5 py-0.5 rounded text-[11px] font-black transition-all active:scale-95"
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
                {lockIsGreen && <span className="text-[9px] font-black tracking-wide" style={{ color: '#4ade80' }}>ADVANCE</span>}
              </button>
            )}
          </div>
          <button
            onClick={onTower}
            className="flex items-center gap-1.5 px-2 py-0.5 rounded text-[10px] font-black uppercase tracking-wide transition-all active:scale-95"
            style={{ background: 'rgba(250,204,21,0.08)', color: '#fbbf24', border: '1px solid rgba(250,204,21,0.2)' }}
          >
            🏰 Tower
            <span
              className="tabular-nums"
              style={{ color: towerPct >= 100 ? '#4ade80' : '#94a3b8', fontWeight: 700, fontSize: '9px', letterSpacing: 0 }}
            >
              {towerPct}%
            </span>
          </button>
        </div>

        {/* Kills/gather progress + HP bar */}
        <div className="flex items-center gap-3">
          {zone.zoneId === 12 ? (
            /* Meadow: gather session progress + potion timer */
            <div className="flex items-center gap-2 flex-shrink-0">
              <span className="text-[14px] tabular-nums" style={{ color: '#94a3b8' }}>
                🌿 <span style={{ color: '#4ade80', fontWeight: 700 }}>{fmtN(state.meadowGatherCount ?? 0)}</span>/{fmtN(100_000)}
              </span>
              <div className="h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)', width: '48px' }}>
                <div className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${Math.min(100, ((state.meadowGatherCount ?? 0) / 100_000) * 100)}%`, background: '#4ade80' }} />
              </div>
              {potionActive && (() => {
                const rem = Math.max(0, (state.meadowPotionExpiry ?? 0) - now);
                const totalSec = Math.floor(rem / 1000);
                const h = Math.floor(totalSec / 3600);
                const m = Math.floor((totalSec % 3600) / 60);
                const s = totalSec % 60;
                const label = h > 0 ? `${h}h ${String(m).padStart(2,'0')}m` : m > 0 ? `${m}m ${String(s).padStart(2,'0')}s` : `${s}s`;
                return (
                  <span className="text-[11px] font-bold px-1.5 py-0.5 rounded-full tabular-nums"
                    style={{ background: 'rgba(129,140,248,0.18)', color: '#a78bfa', border: '1px solid rgba(129,140,248,0.35)' }}>
                    🧪 {label}
                  </span>
                );
              })()}
            </div>
          ) : !pitMode && zoneData?.killsToAdvance ? (
            /* Combat zones: kill progress */
            <div className="flex items-center gap-1.5 flex-shrink-0">
              <span className="text-[14px] tabular-nums" style={{ color: '#94a3b8' }}>
                ☠ <span style={{ color: '#e2e8f0', fontWeight: 700 }}>{fmtN(zone.killsInZone)}</span>/{fmtN(zoneData.killsToAdvance)}
              </span>
              <div className="h-1 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)', width: '64px' }}>
                <div className="h-full rounded-full transition-all duration-700"
                  style={{ width: `${Math.min(100, (zone.killsInZone / zoneData.killsToAdvance) * 100)}%`, background: '#6366f1' }} />
              </div>
            </div>
          ) : null}
          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            <span className="text-[14px] flex-shrink-0" style={{ color: '#94a3b8' }}>❤ HP</span>
            <div className="flex-1 min-w-0">
              <HpBar current={state.player.hp} max={state.player.maxHp} size="sm" showText={false} />
            </div>
            <span className="text-[14px] tabular-nums flex-shrink-0" style={{ color: '#94a3b8' }}>{fmtN(state.player.hp)}/{fmtN(state.player.maxHp)}</span>
          </div>
        </div>
        {/* Gold — below HP bar */}
        <div className="flex items-center gap-1.5 mt-1">
          <span className="text-[14px] flex-shrink-0" style={{ color: '#94a3b8' }}>💰 Gold</span>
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
  const toggleAnimations = useCallback(() => {
    setAnimationsEnabled(v => { const n = !v; localStorage.setItem('dq-animations', String(n)); return n; });
  }, []);
  const toggleSounds = useCallback(() => {
    setSoundsEnabled(v => { const n = !v; localStorage.setItem('dq-sounds', String(n)); return n; });
  }, []);
  const toggleAnnouncements = useCallback(() => {
    setAnnouncementsEnabled(v => { const n = !v; localStorage.setItem('dq-announcements', String(n)); return n; });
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
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 300);
  }, [_dispatch, saveGame]);

  const DEV_ACCOUNTS = ['testIHAsolo', '1ManMonsteR', 'DracSinisteR', 'SilverDragoN'];
  const isDevAccount = DEV_ACCOUNTS.includes(state.player.name) || state.player.name.toLowerCase() === 'tester';

  const [meadowWindowActive, setMeadowWindowActive] = useState(() => isMeadowWindowActive());
  const prevMeadowActive = useRef(meadowWindowActive);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      const nowActive = isMeadowWindowActive();
      setMeadowWindowActive(nowActive);
      const wasActive = prevMeadowActive.current;
      prevMeadowActive.current = nowActive;

      if (wasActive && !nowActive && state.zone.zoneId === 12 && !isDevAccount) {
        const enemy = spawnEnemy(0, 0, state.enemyKillCounts ?? {});
        dispatch({ type: 'TRAVEL_TO_ZONE', payload: { zoneId: 0, enemy } });
        setAutoAttack(true);
      }
    }, 5000);
    return () => clearInterval(id);
  }, [dispatch, state.enemyKillCounts, state.zone.zoneId]);

  // Kick player when meadow potion expires (if not in event window + not dev)
  useEffect(() => {
    const expiry = state.meadowPotionExpiry ?? 0;
    if (expiry <= Date.now()) return;
    if (state.zone.zoneId !== 12) return;
    const delay = expiry - Date.now();
    const id = setTimeout(() => {
      if (!isMeadowWindowActive() && !isDevAccount) {
        const enemy = spawnEnemy(0, 0, state.enemyKillCounts ?? {});
        dispatch({ type: 'TRAVEL_TO_ZONE', payload: { zoneId: 0, enemy } });
        setAutoAttack(true);
      }
    }, delay);
    return () => clearTimeout(id);
  }, [state.meadowPotionExpiry, state.zone.zoneId, dispatch, state.enemyKillCounts]);

  const potionActive = (state.meadowPotionExpiry ?? 0) > now;
  const isMeadowZone = state.zone.zoneId === 12 && (meadowWindowActive || isDevAccount || potionActive);

  const ev = getEventCountdown();
  const [shadowMode, setShadowMode] = useState(false);

  return (
    <div
      className={`flex game-shell ${!animationsEnabled ? 'animations-off' : ''}`}
      style={{ background: '#0d1117' }}
    >
      <UsernameModal />

      {/* ── Left+Center column (top bar + body) ── */}
      <div className="flex flex-col md:flex-1 md:min-w-0 md:min-h-0 mobile-safe-bottom">

        {/* Top bar — sticky on mobile so it stays visible while scrolling */}
        <div className="sticky top-0 z-30 flex-shrink-0 md:static md:relative">
          <TopBar
            onOptions={() => setOptionsOpen(o => !o)}
            optionsOpen={optionsOpen}
            speedMultiplier={speedMultiplier}
            onSpeedChange={setSpeedMultiplier}
            announcementsEnabled={announcementsEnabled}
          />
          {optionsOpen && (
            <OptionsPanel
              animationsEnabled={animationsEnabled}
              soundsEnabled={soundsEnabled}
              announcementsEnabled={announcementsEnabled}
              onToggleAnimations={toggleAnimations}
              onToggleSounds={toggleSounds}
              onToggleAnnouncements={toggleAnnouncements}
              onClose={() => setOptionsOpen(false)}
            />
          )}
        </div>

        {/* Fixed overlays — sit above everything */}
        <LevelUpPopup />
        <GatherLevelUpPopup />
        <RareDropPopup />
        <GemDropPopup />

        {/* Body */}
        <div className="flex flex-col md:flex-row md:flex-1 md:min-h-0">

          {/* Sidebar */}
          <Sidebar
            activeTab={activeTab}
            onTabChange={setActiveTab}
            onOptions={() => setOptionsOpen(o => !o)}
            heroImage={heroImage}
            skyFortressUnlocked={skyFortressUnlocked}
            maxZoneReached={state.maxZoneReached}
          />

          {/* Center column */}
          <div className="flex flex-col md:flex-1 md:min-w-0 md:min-h-0">

            {/* Zone + Event row */}
            <ZoneEventRow onTower={() => setActiveTab('🏰 Zone Tower')} />

            {/* Content area */}
            <div className="flex flex-col md:flex-row md:flex-1 md:min-h-0 md:min-w-0">
              {/* Always mounted so auto-attack/gather keeps running — hidden when a tab is open */}
              <div className={activeTab !== null ? 'hidden' : 'flex flex-col mobile-combat-area md:flex-1 md:min-w-0 overflow-hidden'}>
                {isMeadowZone ? <MeadowZone /> : (
                  <CombatCenter autoAttack={autoAttack} setAutoAttack={setAutoAttack} speedMultiplier={effectiveSpeed} />
                )}
              </div>
              {activeTab !== null && (
                <div className="md:flex-1 md:min-h-0 overflow-y-auto" style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.08) transparent' }}>
                  <BottomPanel activeTab={activeTab} onTabChange={setActiveTab} />
                </div>
              )}
            </div>

            {/* World Chat — resizable */}
            <div
              className="flex-shrink-0 border-t flex flex-col"
              style={{
                borderColor: 'rgba(255,255,255,0.08)',
                height: chatCollapsed ? '32px' : `${chatHeight}px`,
                transition: dragRef.current ? 'none' : 'height 0.15s ease',
                overflow: 'hidden',
              }}
            >
              {/* Drag handle + collapse toggle */}
              <div
                className="flex items-center flex-shrink-0 select-none"
                style={{ height: '32px', background: 'rgba(13,17,23,0.9)', borderBottom: '1px solid rgba(255,255,255,0.06)', cursor: chatCollapsed ? 'default' : 'ns-resize' }}
                onMouseDown={chatCollapsed ? undefined : onDragStart}
              >
                <div className="flex items-center gap-1.5 px-2 flex-1 min-w-0 pointer-events-none">
                  <span style={{ fontSize: '11px', color: '#94a3b8', fontWeight: 700, letterSpacing: '0.08em', textTransform: 'uppercase' }}>💬 World Chat</span>
                  {!chatCollapsed && <span style={{ fontSize: '9px', color: '#475569' }}>drag to resize</span>}
                </div>
                <button
                  onMouseDown={e => e.stopPropagation()}
                  onClick={toggleChatCollapse}
                  style={{
                    flexShrink: 0,
                    height: '100%',
                    padding: '0 10px',
                    fontSize: '11px',
                    fontWeight: 700,
                    color: '#64748b',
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
        </div>
      </div>

      {/* ── Right sidebar — full height, flush to top ── */}
      <div className="hidden md:flex flex-col flex-shrink-0 border-l overflow-hidden"
        style={{ width: '200px', borderColor: 'rgba(255,255,255,0.08)', background: '#0d1117' }}>
        {/* Event box */}
        <div className="flex flex-col items-center justify-center px-4 py-3 flex-shrink-0 border-b"
          style={{ borderColor: 'rgba(255,255,255,0.08)', background: 'rgba(13,17,23,0.4)' }}>
          {ev.active ? (
            <>
              <div className="text-[14px] font-semibold uppercase tracking-widest mb-1" style={{ color: '#94a3b8' }}>🌙 EVENT #2</div>
              <div className="text-[30px] font-black tabular-nums leading-none mb-1" style={{ color: '#f1f5f9' }}>{ev.endsIn}</div>
              <div className="text-[14px] font-bold mb-1" style={{ color: '#f59e0b' }}>×5 XP &amp; ×5 GOLD</div>
              <div className="text-[14px]" style={{ color: '#94a3b8' }}>Fri 5pm – Sun 11pm ET</div>
            </>
          ) : (
            <>
              <div className="text-[14px] font-semibold uppercase tracking-widest mb-1" style={{ color: '#94a3b8' }}>NEXT EVENT</div>
              <div className="text-[24px] font-black tabular-nums leading-none mb-1" style={{ color: '#94a3b8' }}>{ev.startsIn}</div>
              <div className="text-[14px] font-bold mb-1" style={{ color: '#94a3b8' }}>×5 XP &amp; ×5 GOLD</div>
              <div className="text-[14px]" style={{ color: '#94a3b8' }}>Fri 5pm – Sun 11pm ET</div>
            </>
          )}
        </div>
        {/* Player stats */}
        <div className="flex-1 min-h-0 overflow-hidden">
          <PlayerStatsPanel />
        </div>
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

      {/* ── Shadow Button ── */}
      <button
        className="shadow-btn"
        onClick={() => setShadowMode(v => !v)}
        style={{
          position: 'fixed',
          bottom: '24px',
          right: '24px',
          zIndex: 9999,
          width: '76px',
          height: '76px',
          borderRadius: '50%',
          border: shadowMode
            ? '2px solid rgba(255,30,30,0.9)'
            : '2px solid rgba(180,20,20,0.7)',
          background: shadowMode
            ? 'radial-gradient(circle at 40% 35%, #3a0000 0%, #0a0000 70%)'
            : 'radial-gradient(circle at 40% 35%, #1a0000 0%, #050000 70%)',
          boxShadow: shadowMode
            ? '0 0 0 4px rgba(200,0,0,0.18), 0 0 22px 8px rgba(220,0,0,0.55), 0 0 60px 20px rgba(180,0,0,0.3), inset 0 0 18px rgba(255,40,40,0.18)'
            : '0 0 0 2px rgba(140,0,0,0.12), 0 0 12px 4px rgba(160,0,0,0.35), inset 0 0 10px rgba(200,20,20,0.1)',
          cursor: 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          flexDirection: 'column',
          gap: '1px',
          animation: shadowMode ? 'shadowPulse 1.6s ease-in-out infinite' : 'shadowIdlePulse 3s ease-in-out infinite',
          transition: 'box-shadow 0.4s ease, background 0.4s ease, border-color 0.4s ease',
        }}
        title={shadowMode ? 'Lift the Shadow' : 'Cast Shadow'}
      >
        <span style={{
          fontSize: shadowMode ? '28px' : '26px',
          lineHeight: 1,
          filter: shadowMode
            ? 'drop-shadow(0 0 6px rgba(255,60,60,0.9)) drop-shadow(0 0 14px rgba(200,0,0,0.7))'
            : 'drop-shadow(0 0 4px rgba(200,20,20,0.6))',
          transition: 'all 0.3s ease',
        }}>🌑</span>
        <span style={{
          fontSize: '9px',
          fontWeight: 900,
          letterSpacing: '0.10em',
          textTransform: 'uppercase',
          color: shadowMode ? '#ff4444' : '#cc2222',
          textShadow: shadowMode ? '0 0 8px rgba(255,60,60,0.9)' : '0 0 4px rgba(180,20,20,0.6)',
          transition: 'all 0.3s ease',
        }}>{shadowMode ? 'Resume' : 'Shadow'}</span>
      </button>

      <style>{`
        @keyframes shadowPulse {
          0%, 100% { box-shadow: 0 0 0 4px rgba(200,0,0,0.18), 0 0 22px 8px rgba(220,0,0,0.55), 0 0 60px 20px rgba(180,0,0,0.3), inset 0 0 18px rgba(255,40,40,0.18); }
          50%       { box-shadow: 0 0 0 6px rgba(200,0,0,0.28), 0 0 36px 14px rgba(255,0,0,0.75), 0 0 90px 30px rgba(200,0,0,0.45), inset 0 0 26px rgba(255,60,60,0.28); }
        }
        @keyframes shadowIdlePulse {
          0%, 100% { box-shadow: 0 0 0 2px rgba(140,0,0,0.12), 0 0 12px 4px rgba(160,0,0,0.35), inset 0 0 10px rgba(200,20,20,0.1); }
          50%       { box-shadow: 0 0 0 3px rgba(160,0,0,0.2),  0 0 20px 7px rgba(200,0,0,0.5),  inset 0 0 14px rgba(220,30,30,0.16); }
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
            <span style={{ fontSize: '9px', fontWeight: 700, letterSpacing: '0.04em', textTransform: 'uppercase' }}>{label}</span>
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
