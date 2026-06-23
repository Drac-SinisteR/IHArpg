import { useState, useEffect, useRef } from 'react';
import { useGame } from '@/game/useGame';
import { WEAPONS, ARMORS, ACCESSORIES, POTION_COST, POTION_RESTORE, ZONES, spawnEnemy, spawnEnemyByName, ALL_ENEMY_TEMPLATES, RARITY_TIERS } from '@/game/data';
import type { WeaponTier, ArmorTier, AccessoryTier } from '@/game/types';
import { CombatLog } from './CombatLog';

const ALL_TABS = ['🗺 Zones', '⚔ Hunt', '📖 Bestiary', '☠ Kill Log', '🏪 Shop', '📘 Guide', '📜 Log'];
type Tab = string;

const TAB_PREFS_KEY = 'ihasolo-tab-prefs';
function loadTabPrefs(): { order: string[]; hidden: string[] } {
  try {
    const raw = localStorage.getItem(TAB_PREFS_KEY);
    if (raw) {
      const p = JSON.parse(raw);
      const order = ALL_TABS.slice().sort((a, b) => {
        const ai = p.order?.indexOf(a) ?? -1;
        const bi = p.order?.indexOf(b) ?? -1;
        if (ai === -1 && bi === -1) return 0;
        if (ai === -1) return 1;
        if (bi === -1) return -1;
        return ai - bi;
      });
      return { order, hidden: Array.isArray(p.hidden) ? p.hidden.filter((h: string) => ALL_TABS.includes(h)) : [] };
    }
  } catch {}
  return { order: ALL_TABS.slice(), hidden: [] };
}
function saveTabPrefs(order: string[], hidden: string[]) {
  try { localStorage.setItem(TAB_PREFS_KEY, JSON.stringify({ order, hidden })); } catch {}
}

/* ── chip ─────────────────────────────────────────────────────────── */
function Chip({ active, onClick, children, title }: { active: boolean; onClick: () => void; children: React.ReactNode; title?: string }) {
  return (
    <button
      onClick={onClick}
      title={title}
      className={`px-2 py-0.5 rounded text-[11px] font-semibold border transition-all duration-100 active:scale-95 whitespace-nowrap flex-shrink-0
        ${active
          ? 'bg-cyan-700/60 text-cyan-100 border-cyan-500/70'
          : 'bg-slate-800/60 text-slate-200 border-slate-500/50 hover:text-white hover:bg-slate-700/50'
        }`}
    >
      {children}
    </button>
  );
}

/* ── shop item ────────────────────────────────────────────────────── */
function ShopItem({ emoji, name, sub, cost, canAfford, maxed, onClick }: {
  emoji: string; name: string; sub: string; cost: number; canAfford: boolean; maxed: boolean; onClick: () => void;
}) {
  if (maxed) return (
    <div className="flex flex-col items-center gap-1 p-2 rounded-lg bg-slate-800/20 border border-slate-700/20 opacity-40">
      <span className="text-2xl">{emoji}</span>
      <span className="text-[10px] text-slate-300">MAX</span>
    </div>
  );
  return (
    <button
      onClick={onClick}
      disabled={!canAfford}
      className="flex flex-col items-center gap-1 p-2 rounded-lg border bg-slate-800/50 border-slate-600/40
        hover:bg-slate-700/60 hover:border-slate-500/50 disabled:opacity-30 disabled:cursor-not-allowed
        transition-all duration-100 active:scale-95"
    >
      <span className="text-2xl">{emoji}</span>
      <span className="text-[10px] font-semibold text-slate-200 leading-tight text-center">{name}</span>
      <span className="text-[10px] text-slate-300">{sub}</span>
      <span className={`text-[10px] font-bold ${canAfford ? 'text-amber-400' : 'text-slate-400'}`}>{cost}💰</span>
    </button>
  );
}

/* ── tabs ─────────────────────────────────────────────────────────── */
export function BottomPanel() {
  const { state, dispatch } = useGame();
  const { player, zone, maxZoneReached, defeatedEnemyNames, targetEnemyName } = state;

  const [tabPrefs, setTabPrefs] = useState(() => loadTabPrefs());
  const [customizing, setCustomizing] = useState(false);
  const customizeRef = useRef<HTMLDivElement>(null);
  const dragIdx = useRef<number | null>(null);

  const visibleTabs = tabPrefs.order.filter(t => !tabPrefs.hidden.includes(t));
  const [activeTab, setActiveTab] = useState<Tab>(() => {
    const prefs = loadTabPrefs();
    const visible = prefs.order.filter(t => !prefs.hidden.includes(t));
    return visible[0] ?? ALL_TABS[0];
  });

  useEffect(() => {
    if (!visibleTabs.includes(activeTab)) {
      setActiveTab(visibleTabs[0] ?? ALL_TABS[0]);
    }
  }, [visibleTabs.join(',')]);

  useEffect(() => {
    function onClickOutside(e: MouseEvent) {
      if (customizeRef.current && !customizeRef.current.contains(e.target as Node)) {
        setCustomizing(false);
      }
    }
    if (customizing) document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [customizing]);

  function updatePrefs(order: string[], hidden: string[]) {
    setTabPrefs({ order, hidden });
    saveTabPrefs(order, hidden);
  }

  function toggleHidden(tab: string) {
    const isHidden = tabPrefs.hidden.includes(tab);
    const newHidden = isHidden ? tabPrefs.hidden.filter(h => h !== tab) : [...tabPrefs.hidden, tab];
    updatePrefs(tabPrefs.order, newHidden);
  }

  function onDragStart(e: React.DragEvent, idx: number) {
    dragIdx.current = idx;
    e.dataTransfer.effectAllowed = 'move';
  }

  function onDragOver(e: React.DragEvent, idx: number) {
    e.preventDefault();
    if (dragIdx.current === null || dragIdx.current === idx) return;
    const newOrder = tabPrefs.order.slice();
    const [moved] = newOrder.splice(dragIdx.current, 1);
    newOrder.splice(idx, 0, moved);
    dragIdx.current = idx;
    updatePrefs(newOrder, tabPrefs.hidden);
  }

  function onDragEnd() { dragIdx.current = null; }

  const weapon      = WEAPONS[player.equipment.weaponTier];
  const armor       = ARMORS[player.equipment.armorTier];
  const accessory   = ACCESSORIES[player.equipment.accessoryTier];
  const nextWeapon    = WEAPONS[player.equipment.weaponTier + 1];
  const nextArmor     = ARMORS[player.equipment.armorTier + 1];
  const nextAccessory = ACCESSORIES[player.equipment.accessoryTier + 1];

  const unlockedZones = ZONES.filter(z => z.id <= maxZoneReached);
  const defeatedTemplates = defeatedEnemyNames
    .map(n => ALL_ENEMY_TEMPLATES.find(t => t.name === n))
    .filter((t): t is (typeof ALL_ENEMY_TEMPLATES)[number] => !!t && !t.isBoss);

  function travelTo(zoneId: number) {
    const enemy = targetEnemyName ? spawnEnemyByName(targetEnemyName, state.enemyKillCounts, zoneId) : spawnEnemy(zoneId, 0, state.enemyKillCounts);
    dispatch({ type: 'TRAVEL_TO_ZONE', payload: { zoneId, enemy } });
  }
  function toggleTarget(name: string) {
    dispatch({ type: 'SET_TARGET_ENEMY', payload: { name: targetEnemyName === name ? null : name } });
  }

  return (
    <div className="bottom-panel-outer border-t border-border bg-card/95 backdrop-blur-sm flex-shrink-0 flex flex-col">

      {/* Tab bar */}
      <div className="bottom-panel-tabs flex border-b border-border flex-shrink-0 relative" ref={customizeRef}>
        <div className="flex flex-1 overflow-x-auto scrollbar-none">
          {visibleTabs.map(tab => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-2 text-xs font-semibold transition-colors border-b-2 -mb-px whitespace-nowrap flex-shrink-0 ${
                activeTab === tab
                  ? 'text-white border-primary'
                  : 'text-slate-300 border-transparent hover:text-white'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Customize button */}
        <button
          onClick={() => setCustomizing(c => !c)}
          title="Customize tabs"
          className={`flex-shrink-0 px-3 py-2 text-sm border-b-2 -mb-px transition-colors ${
            customizing ? 'text-amber-400 border-amber-500/70' : 'text-slate-500 border-transparent hover:text-slate-300'
          }`}
        >
          ⚙
        </button>

        {/* Customize popover */}
        {customizing && (
          <div className="absolute top-full right-0 z-50 mt-1 w-56 rounded-xl border border-border bg-card shadow-2xl shadow-black/60 p-2 flex flex-col gap-0.5">
            <div className="text-[10px] uppercase tracking-widest text-slate-400 font-bold px-2 pb-1">Drag to reorder · click eye to toggle</div>
            {tabPrefs.order.map((tab, idx) => {
              const hidden = tabPrefs.hidden.includes(tab);
              return (
                <div
                  key={tab}
                  draggable
                  onDragStart={e => onDragStart(e, idx)}
                  onDragOver={e => onDragOver(e, idx)}
                  onDragEnd={onDragEnd}
                  className={`flex items-center gap-2 px-2 py-1.5 rounded-lg cursor-grab active:cursor-grabbing select-none transition-colors ${
                    hidden ? 'opacity-40 hover:opacity-60' : 'hover:bg-slate-700/50'
                  }`}
                >
                  <span className="text-slate-500 text-sm">☰</span>
                  <span className="flex-1 text-xs font-semibold text-slate-200">{tab}</span>
                  <button
                    onClick={() => toggleHidden(tab)}
                    title={hidden ? 'Show tab' : 'Hide tab'}
                    className="text-sm transition-colors hover:scale-110"
                  >
                    {hidden ? '🙈' : '👁'}
                  </button>
                </div>
              );
            })}
            <div className="border-t border-border mt-1 pt-1">
              <button
                onClick={() => updatePrefs(ALL_TABS.slice(), [])}
                className="w-full text-[10px] text-slate-400 hover:text-slate-200 py-1 transition-colors"
              >
                Reset to default
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Tab content */}
      <div className="bottom-panel-content px-4 py-2.5">

        {/* ── Zones ────────────────────────────────────────── */}
        {activeTab === '🗺 Zones' && (
          <div className="flex gap-3">

            {/* Zone cards */}
            <div className="flex-1 flex flex-col gap-1.5 min-w-0">
              <div className="text-xs uppercase tracking-widest text-slate-300 font-semibold">Travel</div>
              {unlockedZones.length > 1 ? (
                <div className="flex flex-wrap gap-1.5 content-start">
                  {unlockedZones.map(z => (
                    <button
                      key={z.id}
                      onClick={() => travelTo(z.id)}
                      className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-left transition-all whitespace-nowrap active:scale-95 ${
                        zone.zoneId === z.id
                          ? 'bg-cyan-800/60 border-cyan-500/70 text-cyan-100 shadow-[0_0_8px_rgba(6,182,212,0.25)]'
                          : 'bg-slate-800/50 border-slate-600/30 text-slate-300 hover:bg-slate-700/60 hover:border-slate-500/50'
                      }`}
                    >
                      <span className="text-sm">🗺</span>
                      <span className="text-sm font-semibold">{z.name}</span>
                      {zone.zoneId === z.id && <span className="text-xs text-cyan-400/70 ml-0.5">▶</span>}
                    </button>
                  ))}
                </div>
              ) : (
                <p className="text-sm text-slate-400 italic">Clear enemies to unlock zones</p>
              )}
            </div>

            {/* Divider */}
            <div className="w-px bg-white/10 flex-shrink-0" />

            {/* Kill stats */}
            <div className="flex-1 flex flex-col gap-1.5 min-w-0">
              <div className="text-xs uppercase tracking-widest text-slate-300 font-semibold">Kill Stats</div>
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/40 border border-slate-600/30">
                  <span className="text-lg">💀</span>
                  <div>
                    <div className="text-xs text-slate-400">Total Kills</div>
                    <div className="text-base font-bold text-amber-400 tabular-nums">{player.totalKills}</div>
                  </div>
                </div>
                <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/40 border border-slate-600/30">
                  <span className="text-lg">📍</span>
                  <div>
                    <div className="text-xs text-slate-400">Zone Kills</div>
                    <div className="text-base font-bold text-cyan-400 tabular-nums">{zone.killsInZone}</div>
                  </div>
                </div>
              </div>
            </div>

          </div>
        )}

        {/* ── Hunt ─────────────────────────────────────────── */}
        {activeTab === '⚔ Hunt' && (
          <div className="flex flex-col gap-1">
            <button
              onClick={() => dispatch({ type: 'SET_TARGET_ENEMY', payload: { name: null } })}
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-sm font-semibold transition-all active:scale-95 ${
                !targetEnemyName
                  ? 'bg-slate-600/60 border-slate-400/50 text-white'
                  : 'bg-slate-800/40 border-slate-500/40 text-slate-200 hover:bg-slate-700/40'
              }`}
            >
              ⚔ Any Enemy
            </button>
            {defeatedTemplates.map(t => (
              <button
                key={t.name}
                onClick={() => toggleTarget(t.name)}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-sm font-semibold transition-all active:scale-95 ${
                  targetEnemyName === t.name
                    ? 'bg-red-900/60 border-red-500/60 text-red-100 shadow-[0_0_8px_rgba(239,68,68,0.2)]'
                    : 'bg-slate-800/40 border-slate-600/30 text-slate-300 hover:bg-slate-700/50'
                }`}
              >
                <span>{t.emoji}</span>
                <span className="truncate">{t.name}</span>
                {(state.enemyKillCounts?.[t.name] ?? 0) > 0 && (
                  <span className="ml-auto text-xs text-slate-400 font-normal tabular-nums">×{state.enemyKillCounts?.[t.name] ?? 0}</span>
                )}
              </button>
            ))}
            {defeatedTemplates.length === 0 && (
              <p className="text-sm text-slate-400 italic leading-tight">Defeat enemies to unlock targeting</p>
            )}
          </div>
        )}

        {/* ── Shop ────────────────────────────────────────── */}
        {activeTab === '🏪 Shop' && (
          <div className="flex items-start gap-3">
            <div className="grid grid-cols-4 gap-2 flex-1">
              <ShopItem
                emoji={nextWeapon?.emoji ?? weapon.emoji}
                name={nextWeapon?.name ?? weapon.name}
                sub={nextWeapon ? `+${nextWeapon.attackBonus} ATK` : `+${weapon.attackBonus} ATK`}
                cost={nextWeapon?.cost ?? 0}
                canAfford={!!nextWeapon && player.gold >= nextWeapon.cost}
                maxed={!nextWeapon}
                onClick={() => nextWeapon && dispatch({ type: 'BUY_WEAPON', payload: { tier: (player.equipment.weaponTier + 1) as WeaponTier, cost: nextWeapon.cost } })}
              />
              <ShopItem
                emoji={nextArmor?.emoji ?? armor.emoji}
                name={nextArmor?.name ?? armor.name}
                sub={nextArmor ? `+${nextArmor.defenseBonus} DEF` : `+${armor.defenseBonus} DEF`}
                cost={nextArmor?.cost ?? 0}
                canAfford={!!nextArmor && player.gold >= nextArmor.cost}
                maxed={!nextArmor}
                onClick={() => nextArmor && dispatch({ type: 'BUY_ARMOR', payload: { tier: (player.equipment.armorTier + 1) as ArmorTier, cost: nextArmor.cost } })}
              />
              <ShopItem
                emoji={nextAccessory?.emoji ?? accessory.emoji}
                name={nextAccessory?.name ?? accessory.name}
                sub={nextAccessory ? `+${nextAccessory.hpBonus} MaxHP` : `+${accessory.hpBonus} MaxHP`}
                cost={nextAccessory?.cost ?? 0}
                canAfford={!!nextAccessory && player.gold >= nextAccessory.cost}
                maxed={!nextAccessory}
                onClick={() => nextAccessory && dispatch({ type: 'BUY_ACCESSORY', payload: { tier: (player.equipment.accessoryTier + 1) as AccessoryTier, cost: nextAccessory.cost } })}
              />
              <ShopItem
                emoji="🧪"
                name="Potion"
                sub={`+${POTION_RESTORE} HP`}
                cost={POTION_COST}
                canAfford={player.gold >= POTION_COST}
                maxed={false}
                onClick={() => dispatch({ type: 'BUY_POTION', payload: { cost: POTION_COST } })}
              />
            </div>
            <div className="text-xs text-slate-200 flex flex-col gap-1 pt-2 flex-shrink-0">
              <span>💰 Gold: <span className="text-amber-400 font-bold">{player.gold}</span></span>
            </div>
          </div>
        )}

        {/* ── Bestiary ────────────────────────────────────── */}
        {activeTab === '📖 Bestiary' && (() => {
          const enemyKillCounts = state.enemyKillCounts ?? {};
          const rarityKillCounts = state.rarityKillCounts ?? {};
          const encountered = ALL_ENEMY_TEMPLATES.filter(t => (enemyKillCounts[t.name] ?? 0) > 0)
            .sort((a, b) => (enemyKillCounts[b.name] ?? 0) - (enemyKillCounts[a.name] ?? 0));
          if (encountered.length === 0) {
            return <p className="text-sm text-slate-400 italic">Defeat enemies to fill the Bestiary.</p>;
          }
          return (
            <div className="flex flex-col gap-2">
              {encountered.map(t => {
                const total = enemyKillCounts[t.name] ?? 0;
                const rarityByTier = rarityKillCounts[t.name] ?? {};
                const rarityTotal = Object.values(rarityByTier).reduce((s, n) => s + n, 0);
                const normalKills = total - rarityTotal;
                const killedTiers = (Object.entries(rarityByTier) as [string, number][])
                  .sort((a, b) => Number(a[0]) - Number(b[0]));
                return (
                  <div key={t.name} className="flex items-start gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/40 border border-slate-600/30">
                    <span className="text-xl flex-shrink-0 mt-0.5">{t.emoji}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-sm font-bold text-slate-100">{t.name}</span>
                        <span className="text-xs text-slate-400">{t.category}</span>
                        {(() => {
                          const bonus = Math.floor(total / 500);
                          const nextAt = (bonus + 1) * 500;
                          return bonus > 0 ? (
                            <span className="text-[10px] px-1.5 py-0.5 rounded border bg-green-900/50 text-green-300 border-green-600/60 font-bold tabular-nums">
                              +{bonus} lvl · next at {nextAt}
                            </span>
                          ) : (
                            <span className="text-[10px] px-1.5 py-0.5 rounded border bg-slate-800/60 text-slate-500 border-slate-600/40 tabular-nums">
                              {total}/500 to +1 lvl
                            </span>
                          );
                        })()}
                        <span className="ml-auto text-xs font-bold text-amber-400 tabular-nums flex-shrink-0">💀 ×{total}</span>
                      </div>
                      <div className="flex flex-wrap gap-1 mt-1">
                        {normalKills > 0 && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-slate-700/60 border border-slate-500/40 text-slate-300 tabular-nums">
                            Normal ×{normalKills}
                          </span>
                        )}
                        {killedTiers.map(([tierIdx, count]) => {
                          const tier = RARITY_TIERS[Number(tierIdx)];
                          if (!tier) return null;
                          return (
                            <span
                              key={tierIdx}
                              className={`text-[10px] px-1.5 py-0.5 rounded border tabular-nums font-semibold ${tier.bgColor} ${tier.textColor} ${tier.borderColor}`}
                              style={{ textShadow: `0 0 6px ${tier.glowColor}` }}
                            >
                              {tier.emoji} {tier.name} ×{count}
                            </span>
                          );
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          );
        })()}

        {/* ── Kill Log ────────────────────────────────────── */}
        {activeTab === '☠ Kill Log' && (() => {
          const deathLog = state.deathLog ?? [];
          const enemyKillCounts = state.enemyKillCounts ?? {};
          if (deathLog.length === 0) {
            return <p className="text-sm text-slate-400 italic">You haven't died yet. Stay alive!</p>;
          }
          const last = deathLog[deathLog.length - 1];
          const deathCounts: Record<string, number> = {};
          const lastDamage: Record<string, number> = {};
          const lastZone: Record<string, string> = {};
          const lastRarityTier: Record<string, number | undefined> = {};
          for (const e of deathLog) {
            deathCounts[e.enemyName] = (deathCounts[e.enemyName] ?? 0) + 1;
            lastDamage[e.enemyName] = e.damage;
            lastZone[e.enemyName] = e.zoneName;
            lastRarityTier[e.enemyName] = e.rarityTier;
          }
          const sorted = Object.entries(deathCounts).sort((a, b) => b[1] - a[1]);
          const template = (name: string) => ALL_ENEMY_TEMPLATES.find(t => t.name === name);
          const rarityBadge = (tierIdx: number | undefined) => {
            if (tierIdx == null) return null;
            const tier = RARITY_TIERS[tierIdx];
            if (!tier) return null;
            return (
              <span
                className={`text-[10px] px-1.5 py-0.5 rounded border font-bold ${tier.bgColor} ${tier.textColor} ${tier.borderColor}`}
                style={{ textShadow: `0 0 6px ${tier.glowColor}` }}
              >
                {tier.emoji} {tier.name}
              </span>
            );
          };
          return (
            <div className="flex flex-col gap-3">
              {/* Last killed by */}
              <div className="px-3 py-2 rounded-lg bg-red-950/50 border border-red-700/50">
                <p className="text-[10px] uppercase tracking-widest text-red-400 font-bold mb-1">Last killed by</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xl">{template(last.enemyName)?.emoji ?? '👹'}</span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-bold text-red-200">{last.enemyName}</span>
                    {rarityBadge(last.rarityTier)}
                    <span className="text-xs text-red-400">— {last.damage} dmg</span>
                  </div>
                  <span className="ml-auto text-[10px] text-slate-500">{last.zoneName}</span>
                </div>
              </div>
              {/* Death leaderboard */}
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold px-1">Deaths by enemy ({deathLog.length} total)</p>
              {sorted.map(([name, count]) => {
                const t = template(name);
                const killBonus = Math.floor((enemyKillCounts[name] ?? 0) / 500);
                const tierIdx = lastRarityTier[name];
                return (
                  <div key={name} className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg bg-slate-800/40 border border-slate-600/30">
                    <span className="text-lg flex-shrink-0">{t?.emoji ?? '👹'}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-bold text-slate-100">{name}</span>
                        {rarityBadge(tierIdx)}
                        {(() => {
                          const kills = enemyKillCounts[name] ?? 0;
                          const nextAt = (killBonus + 1) * 500;
                          return killBonus > 0 ? (
                            <span className="text-[10px] px-1.5 py-0.5 rounded border bg-green-900/50 text-green-300 border-green-600/60 font-bold tabular-nums">
                              +{killBonus} lvl · {kills} kills · next at {nextAt}
                            </span>
                          ) : kills > 0 ? (
                            <span className="text-[10px] px-1.5 py-0.5 rounded border bg-slate-800/60 text-slate-400 border-slate-600/40 tabular-nums">
                              {kills}/500 kills to +1 lvl
                            </span>
                          ) : null;
                        })()}
                      </div>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-xs text-slate-400">Last dmg: <span className="text-red-300 font-semibold tabular-nums">{lastDamage[name]}</span></span>
                        <span className="text-xs text-slate-400">{lastZone[name]}</span>
                      </div>
                    </div>
                    <span className="text-sm font-extrabold text-red-400 tabular-nums flex-shrink-0">☠ ×{count}</span>
                  </div>
                );
              })}
            </div>
          );
        })()}

        {/* ── Guide ───────────────────────────────────────── */}
        {activeTab === '📘 Guide' && (() => {
          const Kbd = ({ children }: { children: React.ReactNode }) => (
            <span className="inline-block text-[10px] px-1.5 py-0.5 rounded border bg-slate-900 text-amber-300 border-amber-600/50 font-bold tracking-wide">{children}</span>
          );
          const SectionTitle = ({ icon, children, color = 'text-slate-200' }: { icon: string; children: React.ReactNode; color?: string }) => (
            <div className="flex items-center gap-2 mt-4 mb-2 first:mt-0">
              <span className="text-base">{icon}</span>
              <h3 className={`text-xs font-black uppercase tracking-widest ${color}`}>{children}</h3>
              <div className="flex-1 h-px bg-white/10" />
            </div>
          );
          const Tip = ({ children }: { children: React.ReactNode }) => (
            <div className="flex gap-2 items-start px-3 py-2 rounded-lg border border-amber-500/30 bg-amber-500/8 mb-1">
              <span className="text-amber-400 flex-shrink-0 mt-0.5">💡</span>
              <p className="text-[11px] text-amber-200 leading-relaxed">{children}</p>
            </div>
          );
          const Warn = ({ children }: { children: React.ReactNode }) => (
            <div className="flex gap-2 items-start px-3 py-2 rounded-lg border border-red-500/30 bg-red-500/8 mb-1">
              <span className="text-red-400 flex-shrink-0 mt-0.5">⚠</span>
              <p className="text-[11px] text-red-200 leading-relaxed">{children}</p>
            </div>
          );
          const StatRow = ({ label, value, sub }: { label: string; value: string; sub?: string }) => (
            <div className="flex items-center gap-2 px-2.5 py-1.5 rounded-lg bg-slate-800/50 border border-slate-700/40">
              <span className="text-[11px] text-slate-400 w-28 flex-shrink-0">{label}</span>
              <span className="text-[11px] font-bold text-white">{value}</span>
              {sub && <span className="text-[10px] text-slate-500 ml-auto">{sub}</span>}
            </div>
          );

          const zones = [
            { name: 'Dark Woods',      diff: 'Novice',        quota: '1,000',  color: 'text-emerald-400' },
            { name: 'Dark Cave',       diff: 'Apprentice',    quota: '2,000',  color: 'text-stone-300' },
            { name: 'Graveyard',       diff: 'Veteran',       quota: '3,000',  color: 'text-violet-400' },
            { name: 'Haunted Castle',  diff: 'Sinister',      quota: '4,000',  color: 'text-purple-400' },
            { name: 'Demon Realm',     diff: 'Nightmare',     quota: '5,000',  color: 'text-red-400' },
            { name: 'Frozen Tundra',   diff: 'Perilous',      quota: '6,000',  color: 'text-cyan-400' },
            { name: 'Volcanic Crater', diff: 'Infernal',      quota: '7,000',  color: 'text-orange-400' },
            { name: 'Sunken Ruins',    diff: 'Treacherous',   quota: '8,000',  color: 'text-blue-400' },
            { name: 'Cursed Swamp',    diff: 'Blighted',      quota: '9,000',  color: 'text-lime-400' },
            { name: 'Shadow Realm',    diff: 'Obscure',       quota: '10,000', color: 'text-slate-300' },
            { name: 'Crystal Cavern',  diff: 'Prismatic',     quota: '11,000', color: 'text-teal-400' },
            { name: 'Sky Fortress',    diff: 'Aerial',        quota: '12,000', color: 'text-sky-400' },
            { name: 'Undead Crypt',    diff: 'Deathly',       quota: '13,000', color: 'text-zinc-300' },
            { name: "Dragon's Lair",   diff: 'Draconic',      quota: '14,000', color: 'text-rose-400' },
            { name: 'Abyssal Depths',  diff: 'Abyssal',       quota: '15,000', color: 'text-indigo-400' },
            { name: 'Plague Wastes',   diff: 'Pestilent',     quota: '16,000', color: 'text-green-400' },
            { name: 'Ancient Temple',  diff: 'Sacred',        quota: '17,000', color: 'text-yellow-400' },
            { name: 'Void Rift',       diff: 'Dimensional',   quota: '18,000', color: 'text-purple-300' },
            { name: 'Celestial Spire', diff: 'Transcendent',  quota: '19,000', color: 'text-amber-300' },
            { name: 'Chaos Realm',     diff: 'Chaotic',       quota: '20,000', color: 'text-fuchsia-400' },
            { name: 'Infernal Core',   diff: 'Catastrophic',  quota: '∞',      color: 'text-red-300' },
          ];

          const rarities = [
            { name: 'Uncommon',     mult: '1.5×',   color: 'text-slate-200',   bg: 'bg-slate-600/60',   border: 'border-slate-400' },
            { name: 'Rare',         mult: '2×',     color: 'text-blue-300',    bg: 'bg-blue-800/60',    border: 'border-blue-400' },
            { name: 'Elite',        mult: '2.5×',   color: 'text-green-300',   bg: 'bg-green-800/60',   border: 'border-green-400' },
            { name: 'Champion',     mult: '3×',     color: 'text-teal-300',    bg: 'bg-teal-800/60',    border: 'border-teal-400' },
            { name: 'Heroic',       mult: '4×',     color: 'text-cyan-300',    bg: 'bg-cyan-800/60',    border: 'border-cyan-400' },
            { name: 'Epic',         mult: '5×',     color: 'text-purple-300',  bg: 'bg-purple-800/60',  border: 'border-purple-400' },
            { name: 'Legendary',    mult: '7×',     color: 'text-orange-300',  bg: 'bg-orange-800/60',  border: 'border-orange-400' },
            { name: 'Mythic',       mult: '9×',     color: 'text-pink-300',    bg: 'bg-pink-800/60',    border: 'border-pink-400' },
            { name: 'Ancient',      mult: '12×',    color: 'text-amber-300',   bg: 'bg-amber-800/60',   border: 'border-amber-400' },
            { name: 'Celestial',    mult: '15×',    color: 'text-yellow-200',  bg: 'bg-yellow-800/60',  border: 'border-yellow-300' },
            { name: 'Infernal',     mult: '18×',    color: 'text-red-300',     bg: 'bg-red-800/60',     border: 'border-red-400' },
            { name: 'Abyssal',      mult: '22×',    color: 'text-indigo-300',  bg: 'bg-indigo-800/60',  border: 'border-indigo-400' },
            { name: 'Eternal',      mult: '28×',    color: 'text-emerald-300', bg: 'bg-emerald-800/60', border: 'border-emerald-400' },
            { name: 'Divine',       mult: '35×',    color: 'text-yellow-100',  bg: 'bg-yellow-700/60',  border: 'border-yellow-200' },
            { name: 'Cosmic',       mult: '45×',    color: 'text-violet-200',  bg: 'bg-violet-800/60',  border: 'border-violet-300' },
            { name: 'Primordial',   mult: '55×',    color: 'text-rose-200',    bg: 'bg-rose-800/60',    border: 'border-rose-300' },
            { name: 'Transcendent', mult: '70×',    color: 'text-sky-200',     bg: 'bg-sky-700/60',     border: 'border-sky-300' },
            { name: 'Godlike',      mult: '90×',    color: 'text-lime-200',    bg: 'bg-lime-700/60',    border: 'border-lime-300' },
            { name: 'Omnipotent',   mult: '120×',   color: 'text-fuchsia-200', bg: 'bg-fuchsia-800/60', border: 'border-fuchsia-300' },
            { name: 'Apocalyptic',  mult: '200×',   color: 'text-red-200',     bg: 'bg-red-950/90',     border: 'border-red-300' },
          ];

          return (
            <div className="pb-4" style={{ fontFamily: 'Georgia, serif' }}>

              {/* Wiki header */}
              <div className="sticky top-0 z-10 pb-2 pt-0.5" style={{ background: 'var(--color-card, #1e2030)' }}>
                <div className="flex items-center gap-3 px-1 py-2 border-b-2 border-amber-500/40">
                  <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="IHAsolo" className="w-6 h-6 opacity-90" />
                  <div>
                    <h2 className="text-sm font-black tracking-wide" style={{ color: '#c9a227' }}>IHAsolo Wiki</h2>
                    <p className="text-[10px] text-slate-500 font-sans" style={{ fontFamily: 'sans-serif' }}>Official Game Guide · All Mechanics Explained</p>
                  </div>
                  <div className="ml-auto flex flex-wrap gap-1 font-sans" style={{ fontFamily: 'sans-serif' }}>
                    {['Combat','Zones','Rarities','Stats','Bosses','Shop'].map(s => (
                      <a key={s} href={`#guide-${s.toLowerCase()}`}
                        className="text-[9px] px-2 py-0.5 rounded border border-slate-600/50 text-slate-400 hover:text-white hover:border-slate-400 transition-colors bg-slate-800/60">
                        {s}
                      </a>
                    ))}
                  </div>
                </div>
              </div>

              <div className="px-1 font-sans" style={{ fontFamily: 'system-ui, sans-serif' }}>

                {/* ── Quick Start ── */}
                <SectionTitle icon="🎮" color="text-amber-300">Quick Start</SectionTitle>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  {[
                    { icon: '⚔', title: 'Fight', desc: 'Click ATK to battle enemies. Earn XP & gold.' },
                    { icon: '📈', title: 'Level Up', desc: 'Gain stats every level. Buy gear in the Shop.' },
                    { icon: '🗺', title: 'Explore', desc: 'Hit kill quotas to unlock the next zone.' },
                  ].map(c => (
                    <div key={c.title} className="flex flex-col gap-1 p-2.5 rounded-xl border border-slate-700/50 bg-slate-800/40">
                      <span className="text-xl">{c.icon}</span>
                      <span className="text-xs font-bold text-white">{c.title}</span>
                      <span className="text-[10px] text-slate-400 leading-relaxed">{c.desc}</span>
                    </div>
                  ))}
                </div>
                <Tip>On death you respawn at Dark Woods with full HP — gold, XP and progress are never lost.</Tip>

                {/* ── Combat ── */}
                <div id="guide-combat"><SectionTitle icon="⚔" color="text-red-300">Combat</SectionTitle></div>
                <div className="grid grid-cols-2 gap-2 mb-2">
                  <div className="flex flex-col gap-1">
                    <StatRow label="ATK button" value="One exchange per click" sub="You hit → enemy hits" />
                    <StatRow label="AUTO toggle" value="Hands-free auto-attack" sub="Repeats every tick" />
                    <StatRow label="🧪 Potion" value="Restores 40 HP" sub="30 gold each" />
                    <StatRow label="⚡ ATK Surge" value="+50 flat ATK, 60 sec" sub="Resets on respawn" />
                  </div>
                  <div className="flex flex-col gap-1.5 p-2.5 rounded-xl border border-slate-700/50 bg-slate-800/30">
                    <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold">Damage Formula</p>
                    <p className="text-[11px] text-slate-300 leading-relaxed">
                      <span className="text-amber-300 font-bold">DMG</span> = (Your ATK − Enemy DEF) × level scaling<br/>
                      <span className="text-amber-300 font-bold">Crit</span>: multiplies by your Crit Damage<br/>
                      <span className="text-cyan-300 font-bold">Dodge</span>: nullifies the enemy hit entirely
                    </p>
                    <div className="h-px bg-white/10 my-1" />
                    <p className="text-[10px] text-slate-400 leading-relaxed">
                      Use <Kbd>AUTO</Kbd> + <Kbd>HUNT</Kbd> target for maximum efficiency while grinding kill bonuses.
                    </p>
                  </div>
                </div>

                {/* ── Zones ── */}
                <div id="guide-zones"><SectionTitle icon="🗺" color="text-cyan-300">Zone Progression</SectionTitle></div>
                <p className="text-[10px] text-slate-400 mb-2 leading-relaxed">Reach each zone's kill quota to permanently unlock the next. Travel freely between all unlocked zones.</p>
                <div className="rounded-xl border border-slate-700/50 overflow-hidden mb-2">
                  <table className="w-full text-[10px]">
                    <thead>
                      <tr className="border-b border-slate-700/50" style={{ background: 'rgba(30,32,50,0.8)' }}>
                        <th className="text-left px-2.5 py-1.5 text-slate-400 font-bold uppercase tracking-wider">#</th>
                        <th className="text-left px-2.5 py-1.5 text-slate-400 font-bold uppercase tracking-wider">Zone</th>
                        <th className="text-left px-2.5 py-1.5 text-slate-400 font-bold uppercase tracking-wider">Difficulty</th>
                        <th className="text-right px-2.5 py-1.5 text-slate-400 font-bold uppercase tracking-wider">Kill Quota</th>
                      </tr>
                    </thead>
                    <tbody>
                      {zones.map((z, i) => (
                        <tr key={z.name} className={`border-b border-slate-800/60 ${i % 2 === 0 ? 'bg-slate-800/20' : 'bg-slate-900/20'} hover:bg-slate-700/20 transition-colors`}>
                          <td className="px-2.5 py-1 text-slate-600 tabular-nums">{i + 1}</td>
                          <td className={`px-2.5 py-1 font-semibold ${z.color}`}>{z.name}</td>
                          <td className="px-2.5 py-1 text-slate-400">{z.diff}</td>
                          <td className="px-2.5 py-1 text-right text-amber-400 font-bold tabular-nums">{z.quota}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* ── Rarity ── */}
                <div id="guide-rarities"><SectionTitle icon="✦" color="text-purple-300">Rarity System</SectionTitle></div>
                <p className="text-[10px] text-slate-400 mb-2 leading-relaxed">
                  <span className="text-white font-semibold">1%</span> of enemies spawn as a rare variant. Rarer variants have massively boosted HP, ATK, and DEF — but drop proportionally higher rewards.
                </p>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {rarities.map(r => (
                    <div key={r.name} className={`flex items-center gap-1.5 px-2 py-1 rounded-lg border ${r.bg} ${r.border} ${r.color}`}>
                      <span className="text-[10px] font-bold">{r.name}</span>
                      <span className="text-[9px] opacity-70">·</span>
                      <span className="text-[10px] font-black tabular-nums">{r.mult}</span>
                    </div>
                  ))}
                </div>
                <Tip>Rare enemies give proportionally more XP & gold. Don't retreat — rare kills accelerate your progression.</Tip>

                {/* ── Stats ── */}
                <div id="guide-stats"><SectionTitle icon="📊" color="text-green-300">Stats &amp; Scaling</SectionTitle></div>
                <div className="grid grid-cols-2 gap-1.5 mb-2">
                  <StatRow label="Crit Chance" value="5% + 0.2% / level" sub="Cap: 60%" />
                  <StatRow label="Crit Damage" value="1.5× + 0.005× / level" sub="Cap: 3.0×" />
                  <StatRow label="Dodge" value="3% + 0.1% / level" sub="Cap: 40%" />
                  <StatRow label="Agility" value="Starts 3, +1 / 8 lvls" sub="Reduces incoming dmg" />
                </div>
                <div className="p-3 rounded-xl border border-indigo-500/25 bg-indigo-500/8 mb-2">
                  <p className="text-[10px] font-bold text-indigo-300 mb-1">☠ Kill Bonus System</p>
                  <p className="text-[11px] text-slate-300 leading-relaxed">
                    Every <span className="text-amber-300 font-bold">500 kills</span> of the same enemy → that enemy permanently gains <span className="text-green-300 font-bold">+1 level</span> (scaling HP, ATK, DEF, XP, and gold). Track progress in the 📖 Bestiary.
                  </p>
                </div>

                {/* ── Bosses ── */}
                <div id="guide-bosses"><SectionTitle icon="💀" color="text-red-400">Dark Woods Bosses</SectionTitle></div>
                <Warn>Bosses spawn only in Dark Woods. They never get rarity variants — a pulsing red BOSS badge marks them.</Warn>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-orange-700/40 bg-orange-900/15">
                    <p className="text-[10px] font-black text-orange-300 mb-1">⚡ Mid-Boss 1 &amp; 2</p>
                    <p className="text-[10px] text-slate-400 leading-relaxed">0.5% spawn chance each after unlocking. Massive HP &amp; ATK. Defeat both to unlock the final boss.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-red-700/40 bg-red-900/15">
                    <p className="text-[10px] font-black text-red-300 mb-1">💀 Final Boss</p>
                    <p className="text-[10px] text-slate-400 leading-relaxed">Unlocks at kill 999 after both mid-bosses are slain. 500× base HP — the ultimate test of power.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-amber-700/40 bg-amber-900/15">
                    <p className="text-[10px] font-black text-amber-300 mb-1">💡 Strategy</p>
                    <p className="text-[10px] text-slate-400 leading-relaxed">Use ⚡ ATK Surge, stock potions, and grind gear upgrades before attempting bosses.</p>
                  </div>
                </div>

                {/* ── Shop ── */}
                <div id="guide-shop"><SectionTitle icon="🏪" color="text-amber-300">Shop &amp; Gear</SectionTitle></div>
                <div className="grid grid-cols-2 gap-1.5 mb-2">
                  <div className="p-2.5 rounded-xl border border-slate-700/50 bg-slate-800/30">
                    <p className="text-[10px] font-black text-slate-200 mb-1.5">⚔ Weapon / 🛡 Armor / 💍 Accessory</p>
                    <p className="text-[10px] text-slate-400 leading-relaxed"><span className="text-white font-semibold">101 tiers</span> each — purchased sequentially with gold.<br/>Weapon adds flat ATK · Armor adds flat DEF · Accessory adds max HP.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-slate-700/50 bg-slate-800/30">
                    <p className="text-[10px] font-black text-slate-200 mb-1.5">🧪 Potions</p>
                    <p className="text-[10px] text-slate-400 leading-relaxed">Restore <span className="text-green-300 font-semibold">40 HP</span> for <span className="text-amber-300 font-semibold">30 gold</span>. No cap on stock. Buy extras before boss attempts or deep zone pushes.</p>
                  </div>
                </div>
                <Tip>Hunt target a high-gold enemy while using AUTO to rapidly farm gear upgrades — then push the next zone.</Tip>

                {/* ── Footer ── */}
                <div className="mt-4 pt-3 border-t border-white/10 flex items-center gap-2">
                  <img src={`${import.meta.env.BASE_URL}logo.svg`} alt="" className="w-4 h-4 opacity-40" />
                  <span className="text-[9px] text-slate-600">IHAsolo Wiki · All content subject to change with game updates.</span>
                </div>

              </div>
            </div>
          );
        })()}

        {/* ── Combat Log ──────────────────────────────────── */}
        {activeTab === '📜 Log' && <CombatLog />}

      </div>
    </div>
  );
}
