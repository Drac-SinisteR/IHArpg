import { useState, useMemo } from 'react';
import { useGame } from '@/game/useGame';
import { WEAPONS, ARMORS, ACCESSORIES, ZONES, spawnEnemy, spawnEnemyByName, spawnPitEnemy, ALL_ENEMY_TEMPLATES, RARITY_TIERS, getPotionTier, ZONE_ENEMIES, zoneBaseLevel } from '@/game/data';
import type { WeaponTier, ArmorTier, AccessoryTier } from '@/game/types';
import { CombatLog } from './CombatLog';

const ENEMY_ZONE_MAP: Record<string, number> = (() => {
  const map: Record<string, number> = {};
  Object.entries(ZONE_ENEMIES).forEach(([zoneId, enemies]) => {
    enemies.forEach(e => { if (!(e.name in map)) map[e.name] = Number(zoneId); });
  });
  return map;
})();

const TABS = ['🗺 Zones', '🏹 Hunter\'s DB', '📋 Atlas', '☠ Kill Log', '🏪 Shop', '📘 Guide', '📜 Log', '💀 Souls'] as const;
type Tab = typeof TABS[number];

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
  const { player, zone, maxZoneReached, targetEnemyName } = state;

  const [activeTab, setActiveTab] = useState<Tab>('🗺 Zones');
  const [huntSort, setHuntSort] = useState<'abc' | 'type' | '123' | '321' | 'zone' | 'kills'>('kills');
  const [expandedZone, setExpandedZone] = useState<number | null>(null);

  const weapon      = WEAPONS[player.equipment.weaponTier];
  const armor       = ARMORS[player.equipment.armorTier];
  const accessory   = ACCESSORIES[player.equipment.accessoryTier];
  const nextWeapon    = WEAPONS[player.equipment.weaponTier + 1];
  const nextArmor     = ARMORS[player.equipment.armorTier + 1];
  const nextAccessory = ACCESSORIES[player.equipment.accessoryTier + 1];

  const unlockedZones = useMemo(() => ZONES.filter(z => z.id <= maxZoneReached), [maxZoneReached]);

  const defeatedEnemyNames = useMemo(
    () => Object.keys(state.enemyKillCounts).filter(n => (state.enemyKillCounts[n] ?? 0) > 0),
    [state.enemyKillCounts],
  );

  const defeatedTemplates = useMemo(
    () => defeatedEnemyNames
      .map(n => ALL_ENEMY_TEMPLATES.find(t => t.name === n))
      .filter((t): t is (typeof ALL_ENEMY_TEMPLATES)[number] => !!t && !t.isBoss),
    [defeatedEnemyNames],
  );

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
      <div className="bottom-panel-tabs flex border-b border-border flex-shrink-0">
        {TABS.map(tab => {
          if (tab === '💀 Souls' && maxZoneReached < 2) return null;
          return (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`px-5 py-2 text-xs font-semibold transition-colors border-b-2 -mb-px ${
                activeTab === tab
                  ? 'text-white border-primary'
                  : 'text-slate-300 border-transparent hover:text-white'
              }`}
            >
              {tab}
            </button>
          );
        })}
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

        {/* ── Hunter's Database ─────────────────────────────── */}
        {activeTab === '🏹 Hunter\'s DB' && (() => {
          const enemyKillCounts = state.enemyKillCounts ?? {};
          const rarityKillCounts = state.rarityKillCounts ?? {};
          const SORT_OPTS: { key: 'abc' | 'type' | '123' | '321' | 'zone' | 'kills'; label: string }[] = [
            { key: 'kills', label: '💀' },
            { key: 'abc',   label: 'A-Z' },
            { key: 'type',  label: 'Type' },
            { key: '123',   label: 'Lv↑' },
            { key: '321',   label: 'Lv↓' },
            { key: 'zone',  label: 'Zone' },
          ];
          const sorted = [...defeatedTemplates].sort((a, b) => {
            if (huntSort === 'kills') return (enemyKillCounts[b.name] ?? 0) - (enemyKillCounts[a.name] ?? 0);
            if (huntSort === 'abc')   return a.name.localeCompare(b.name);
            if (huntSort === 'type')  return a.category.localeCompare(b.category) || a.name.localeCompare(b.name);
            if (huntSort === '123')   return a.baseLevel - b.baseLevel;
            if (huntSort === '321')   return b.baseLevel - a.baseLevel;
            const zA = ENEMY_ZONE_MAP[a.name] ?? 99;
            const zB = ENEMY_ZONE_MAP[b.name] ?? 99;
            return zA - zB || a.name.localeCompare(b.name);
          });
          return (
            <div className="flex flex-col gap-3">
              {/* Controls bar */}
              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => dispatch({ type: 'SET_TARGET_ENEMY', payload: { name: null } })}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-bold transition-all active:scale-95 ${
                    !targetEnemyName
                      ? 'bg-slate-600/60 border-slate-400/50 text-white'
                      : 'bg-slate-800/40 border-slate-500/40 text-slate-300 hover:bg-slate-700/40'
                  }`}
                >
                  ⚔ Any
                </button>
                <span className="text-xs text-slate-500 tabular-nums">
                  {sorted.length} / {ALL_ENEMY_TEMPLATES.length} discovered
                </span>
                <div className="ml-auto flex items-center gap-1">
                  {SORT_OPTS.map(o => (
                    <button
                      key={o.key}
                      onClick={() => setHuntSort(o.key)}
                      className={`px-2.5 py-1 rounded text-xs font-bold border transition-all ${
                        huntSort === o.key
                          ? 'bg-violet-700/70 border-violet-500/60 text-white'
                          : 'bg-slate-800/50 border-slate-600/40 text-slate-300 hover:bg-slate-700/50'
                      }`}
                    >
                      {o.label}
                    </button>
                  ))}
                </div>
              </div>

              {sorted.length === 0 && (
                <p className="text-sm text-slate-400 italic">Defeat enemies to build your Hunter's Database.</p>
              )}

              {/* Enemy cards */}
              <div className="grid grid-cols-2 gap-2">
                {sorted.map(t => {
                  const total = enemyKillCounts[t.name] ?? 0;
                  const rarityByTier = rarityKillCounts[t.name] ?? {};
                  const rarityTotal = Object.values(rarityByTier).reduce((s, n) => s + n, 0);
                  const normalKills = total - rarityTotal;
                  const killedTiers = (Object.entries(rarityByTier) as [string, number][])
                    .sort((a, b) => Number(a[0]) - Number(b[0]));
                  const killBonus = Math.floor(total / 500);
                  const nextAt = (killBonus + 1) * 500;
                  const progressPct = Math.min(100, ((total % 500) / 500) * 100);
                  const zoneId = ENEMY_ZONE_MAP[t.name];
                  const zoneName = zoneId != null ? ZONES[zoneId]?.name : null;
                  const effLevel = zoneBaseLevel(zoneId ?? 0) + t.baseLevel + killBonus;
                  const xpMin  = Math.round((10 + effLevel * 5) * 0.5);
                  const xpMax  = Math.round((10 + effLevel * 5 + 5) * 0.5);
                  const gMin   = Math.round((5 + effLevel * 3) * 0.5);
                  const gMax   = Math.round((5 + effLevel * 3 + 8) * 0.5);
                  const isTargeted = targetEnemyName === t.name;
                  return (
                    <button
                      key={t.name}
                      onClick={() => toggleTarget(t.name)}
                      className={`w-full flex items-start gap-3 px-3 py-2.5 rounded-xl border text-left transition-all active:scale-95 ${
                        isTargeted
                          ? 'bg-red-900/40 border-red-500/50 shadow-[0_0_10px_rgba(239,68,68,0.15)]'
                          : 'bg-slate-800/50 border-slate-600/30 hover:bg-slate-700/50 hover:border-slate-500/40'
                      }`}
                    >
                      {/* Emoji */}
                      <span className="text-2xl flex-shrink-0 leading-none mt-0.5">{t.emoji}</span>

                      <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                        {/* Row 1: name + kill count */}
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-bold text-white leading-tight truncate">{t.name}</span>
                          {isTargeted && (
                            <span className="flex-shrink-0 text-xs px-2 py-0.5 rounded-full bg-red-700/70 border border-red-500/60 text-red-200 font-bold">🎯 Hunting</span>
                          )}
                          <span className="ml-auto flex-shrink-0 text-sm font-bold text-amber-400 tabular-nums">×{total}</span>
                        </div>

                        {/* Row 2: tags */}
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-xs text-slate-400 capitalize font-medium">{t.category}</span>
                          {zoneName && (
                            <span className="text-xs px-2 py-0.5 rounded-full bg-slate-700/60 border border-slate-500/30 text-slate-300">{zoneName}</span>
                          )}
                          <span className="text-xs text-slate-500">Lv {t.baseLevel}{killBonus > 0 ? <span className="text-green-400 font-bold"> +{killBonus}</span> : ''}</span>
                        </div>

                        {/* Row 3: rewards */}
                        <div className="flex items-center gap-2">
                          <span className="text-xs text-cyan-300 font-semibold tabular-nums">✨ {xpMin}–{xpMax} XP</span>
                          <span className="text-xs text-yellow-400 font-semibold tabular-nums">💰 {gMin}–{gMax} g</span>
                        </div>

                        {/* Row 4: mastery progress bar */}
                        <div className="flex flex-col gap-0.5">
                          <div className="flex items-center justify-between">
                            <span className="text-xs text-slate-400">Mastery</span>
                            {killBonus > 0 ? (
                              <span className="text-xs text-green-400 font-bold">+{killBonus} lvl · next {nextAt}</span>
                            ) : (
                              <span className="text-xs text-slate-500 tabular-nums">{total % 500} / 500</span>
                            )}
                          </div>
                          <div className="h-1.5 w-full rounded-full bg-slate-700/60 overflow-hidden">
                            <div
                              className={`h-full rounded-full transition-all ${killBonus > 0 ? 'bg-green-500' : 'bg-violet-500'}`}
                              style={{ width: `${progressPct}%` }}
                            />
                          </div>
                        </div>

                        {/* Row 4: rarity breakdown */}
                        {(normalKills > 0 || killedTiers.length > 0) && (
                          <div className="flex flex-wrap gap-1 pt-0.5">
                            {normalKills > 0 && (
                              <span className="text-xs px-2 py-0.5 rounded-full bg-slate-700/60 border border-slate-500/40 text-slate-300 tabular-nums">
                                Normal ×{normalKills}
                              </span>
                            )}
                            {killedTiers.map(([tierIdx, count]) => {
                              const tier = RARITY_TIERS[Number(tierIdx)];
                              if (!tier) return null;
                              return (
                                <span
                                  key={tierIdx}
                                  className={`text-xs px-2 py-0.5 rounded-full border tabular-nums font-semibold ${tier.bgColor} ${tier.textColor} ${tier.borderColor}`}
                                  style={{ textShadow: `0 0 6px ${tier.glowColor}` }}
                                >
                                  {tier.emoji} {tier.name} ×{count}
                                </span>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>
          );
        })()}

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
              {(() => {
                const pt = getPotionTier(player.level);
                return (
                  <ShopItem
                    emoji="🧪"
                    name={pt.label}
                    sub={`+${pt.restore} HP`}
                    cost={pt.cost}
                    canAfford={player.gold >= pt.cost}
                    maxed={false}
                    onClick={() => dispatch({ type: 'BUY_POTION', payload: { cost: pt.cost } })}
                  />
                );
              })()}
            </div>
            <div className="text-xs text-slate-200 flex flex-col gap-1 pt-2 flex-shrink-0">
              <span>💰 Gold: <span className="text-amber-400 font-bold">{player.gold}</span></span>
            </div>
          </div>
        )}

        {/* ── Atlas ───────────────────────────────────────── */}
        {activeTab === '📋 Atlas' && (() => {
          const fmt = (n: number) => n === Infinity ? '∞' : n >= 1000 ? `${(n / 1000).toFixed(0)}k` : String(n);
          return (
            <div className="flex flex-col gap-1.5">
              {/* Column header */}
              <div className="grid grid-cols-[3rem_1fr_5.5rem_4rem_5.5rem] gap-x-3 px-3 pb-1.5 border-b border-slate-700/60">
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider text-center">#</span>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Zone</span>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider text-right">Kills req</span>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider text-center">Mobs</span>
                <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Lvl range</span>
              </div>

              {/* Zone rows */}
              {ZONES.map(z => {
                const enemies = ZONE_ENEMIES[z.id] ?? [];
                const minLv = enemies.length ? Math.min(...enemies.map(e => zoneBaseLevel(z.id) + e.baseLevel)) : 0;
                const maxLv = enemies.length ? Math.max(...enemies.map(e => zoneBaseLevel(z.id) + e.baseLevel + e.levelVariance)) : 0;
                const isExpanded = expandedZone === z.id;
                const isCurrent = zone.zoneId === z.id;
                const isUnlocked = z.id <= maxZoneReached;
                return (
                  <div key={z.id}>
                    <button
                      onClick={() => setExpandedZone(isExpanded ? null : z.id)}
                      className={`w-full grid grid-cols-[3rem_1fr_5.5rem_4rem_5.5rem] gap-x-3 items-center px-3 py-2 rounded-xl text-left transition-all active:scale-[0.99] ${
                        isCurrent
                          ? 'bg-cyan-900/40 border border-cyan-600/40'
                          : isExpanded
                          ? 'bg-slate-700/50 border border-slate-500/40'
                          : 'hover:bg-slate-800/60 border border-transparent'
                      }`}
                    >
                      {/* # badge */}
                      <span className={`text-sm font-bold tabular-nums text-center font-mono ${isCurrent ? 'text-cyan-400' : 'text-slate-500'}`}>{z.id}</span>

                      {/* Zone name + difficulty */}
                      <div className="min-w-0">
                        <div className={`text-sm font-bold truncate leading-tight ${isCurrent ? 'text-cyan-100' : isUnlocked ? 'text-slate-100' : 'text-slate-400'}`}>
                          {isCurrent && <span className="text-cyan-400 mr-1">▶</span>}{z.name}
                        </div>
                        <div className={`text-xs truncate leading-tight mt-0.5 ${isCurrent ? 'text-cyan-400/70' : 'text-slate-500'}`}>{z.difficulty}</div>
                      </div>

                      {/* Kills required */}
                      <span className={`text-sm font-bold tabular-nums text-right ${isCurrent ? 'text-amber-300' : isUnlocked ? 'text-amber-400' : 'text-slate-500'}`}>
                        {fmt(z.killsToAdvance)}
                      </span>

                      {/* Mob count */}
                      <span className={`text-sm font-bold tabular-nums text-center ${isCurrent ? 'text-violet-300' : enemies.length ? 'text-violet-400' : 'text-slate-600'}`}>
                        {enemies.length > 0 ? enemies.length : '—'}
                      </span>

                      {/* Level range */}
                      <span className={`text-sm tabular-nums font-semibold ${enemies.length ? (isCurrent ? 'text-green-300' : isUnlocked ? 'text-green-400/80' : 'text-slate-500') : 'text-slate-600'}`}>
                        {enemies.length ? `${minLv}–${maxLv}` : '—'}
                      </span>
                    </button>

                    {isExpanded && enemies.length > 0 && (
                      <div className="mx-2 mb-1.5 flex flex-wrap gap-1.5 px-3 py-2 rounded-xl bg-slate-900/60 border border-slate-700/50">
                        {enemies.map((e, i) => {
                          const lvMin = zoneBaseLevel(z.id) + e.baseLevel;
                          const lvMax = lvMin + e.levelVariance;
                          return (
                            <span key={i} className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/80 border border-slate-600/40 text-xs text-slate-200">
                              <span className="text-base leading-none">{e.emoji}</span>
                              <span className="font-semibold">{e.name}</span>
                              <span className="text-slate-400 tabular-nums">Lv {lvMin}–{lvMax}</span>
                            </span>
                          );
                        })}
                      </div>
                    )}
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
          const recent = deathLog.slice(-10);
          const deathCounts: Record<string, number> = {};
          const lastDamage: Record<string, number> = {};
          const lastZone: Record<string, string> = {};
          const lastRarityTier: Record<string, number | undefined> = {};
          for (const e of recent) {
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
              <p className="text-[10px] uppercase tracking-widest text-slate-500 font-bold px-1">Deaths by enemy — last 10 ({state.totalDeaths ?? deathLog.length} total)</p>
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
            { name: 'Dark Woods',             diff: 'Novice',         quota: '5,000',    color: 'text-emerald-400' },
            { name: 'Dark Cave',              diff: 'Apprentice',     quota: '10,000',   color: 'text-stone-300' },
            { name: 'Graveyard',              diff: 'Veteran',        quota: '15,000',   color: 'text-violet-400' },
            { name: 'Haunted Castle',         diff: 'Sinister',       quota: '20,000',   color: 'text-purple-400' },
            { name: 'Demon Realm',            diff: 'Nightmare',      quota: '25,000',   color: 'text-red-400' },
            { name: 'Frozen Tundra',          diff: 'Perilous',       quota: '30,000',   color: 'text-cyan-400' },
            { name: 'Volcanic Crater',        diff: 'Infernal',       quota: '35,000',   color: 'text-orange-400' },
            { name: 'Sunken Ruins',           diff: 'Treacherous',    quota: '40,000',   color: 'text-blue-400' },
            { name: 'Cursed Swamp',           diff: 'Blighted',       quota: '45,000',   color: 'text-lime-400' },
            { name: 'Shadow Realm',           diff: 'Obscure',        quota: '50,000',   color: 'text-slate-300' },
            { name: 'Crystal Cavern',         diff: 'Prismatic',      quota: '55,000',   color: 'text-teal-400' },
            { name: 'Sky Fortress',           diff: 'Aerial',         quota: '60,000',   color: 'text-sky-400' },
            { name: 'Undead Crypt',           diff: 'Deathly',        quota: '65,000',   color: 'text-zinc-300' },
            { name: "Dragon's Lair",          diff: 'Draconic',       quota: '70,000',   color: 'text-rose-400' },
            { name: 'Abyssal Depths',         diff: 'Abyssal',        quota: '75,000',   color: 'text-indigo-400' },
            { name: 'Plague Wastes',          diff: 'Pestilent',      quota: '80,000',   color: 'text-green-400' },
            { name: 'Ancient Temple',         diff: 'Sacred',         quota: '85,000',   color: 'text-yellow-400' },
            { name: 'Void Rift',              diff: 'Dimensional',    quota: '90,000',   color: 'text-purple-300' },
            { name: 'Celestial Spire',        diff: 'Transcendent',   quota: '95,000',   color: 'text-amber-300' },
            { name: 'Chaos Realm',            diff: 'Chaotic',        quota: '100,000',  color: 'text-fuchsia-400' },
            { name: 'Infernal Core',          diff: 'Catastrophic',   quota: '105,000',  color: 'text-red-300' },
            { name: 'Astral Wastes',          diff: 'Ethereal',       quota: '110,000',  color: 'text-violet-300' },
            { name: 'Blood Ocean',            diff: 'Crimson',        quota: '115,000',  color: 'text-red-500' },
            { name: 'Forsaken Nexus',         diff: 'Forsaken',       quota: '120,000',  color: 'text-slate-400' },
            { name: 'Iron Kingdom',           diff: 'Iron',           quota: '125,000',  color: 'text-stone-400' },
            { name: 'Burning Purgatory',      diff: 'Purgatorial',    quota: '130,000',  color: 'text-orange-300' },
            { name: 'Eternal Frost',          diff: 'Ancient',        quota: '135,000',  color: 'text-cyan-300' },
            { name: 'Ghost Realm',            diff: 'Spectral',       quota: '140,000',  color: 'text-white' },
            { name: 'Necropolis',             diff: 'Deathbound',     quota: '145,000',  color: 'text-purple-300' },
            { name: 'Lava Throne',            diff: 'Volcanic',       quota: '150,000',  color: 'text-amber-400' },
            { name: 'Storm Citadel',          diff: 'Tempestuous',    quota: '155,000',  color: 'text-blue-300' },
            { name: 'Jungle Ruins',           diff: 'Primal',         quota: '160,000',  color: 'text-green-300' },
            { name: 'Kingdom of Dread',       diff: 'Dreadful',       quota: '165,000',  color: 'text-rose-500' },
            { name: 'Shattered World',        diff: 'Fractured',      quota: '170,000',  color: 'text-pink-300' },
            { name: 'Twilight Abyss',         diff: 'Twilight',       quota: '175,000',  color: 'text-indigo-300' },
            { name: 'Underworld Gate',        diff: 'Hellbound',      quota: '180,000',  color: 'text-emerald-300' },
            { name: 'Volcanic Empire',        diff: 'Imperial',       quota: '185,000',  color: 'text-orange-400' },
            { name: 'Warp Rift',              diff: 'Warped',         quota: '190,000',  color: 'text-violet-400' },
            { name: "Titan's Throne",         diff: 'Titanic',        quota: '195,000',  color: 'text-blue-400' },
            { name: "God's Domain",           diff: 'Divine',         quota: '200,000',  color: 'text-yellow-200' },
            { name: 'Omega Wasteland',        diff: 'Omega',          quota: '205,000',  color: 'text-red-400' },
            { name: 'Soul Forges',            diff: 'Soulbound',      quota: '210,000',  color: 'text-emerald-400' },
            { name: "Demon Emperor's Keep",   diff: 'Emperial',       quota: '215,000',  color: 'text-red-600' },
            { name: "Void Emperor's Domain",  diff: 'Voidbound',      quota: '220,000',  color: 'text-purple-400' },
            { name: 'Dimension Break',        diff: 'Shattering',     quota: '225,000',  color: 'text-pink-400' },
            { name: "Eternity's End",         diff: 'Eternal',        quota: '230,000',  color: 'text-amber-200' },
            { name: 'Absolute Void',          diff: 'Absolute',       quota: '235,000',  color: 'text-slate-200' },
            { name: "Creation's Edge",        diff: 'Primordial',     quota: '240,000',  color: 'text-sky-300' },
            { name: 'Final Abyss',            diff: 'Ultimate',       quota: '245,000',  color: 'text-indigo-300' },
            { name: 'The Singularity',        diff: 'Singular',       quota: '250,000',  color: 'text-teal-300' },
            { name: 'Origin of All',          diff: 'Omnipotent',     quota: '∞',        color: 'text-amber-300' },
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
                    <StatRow label="🧪 Potion" value="Tiered HP restore" sub="30g / 500g / 2,000g" />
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
                    Every <span className="text-amber-300 font-bold">500 kills</span> of the same enemy → that enemy permanently gains <span className="text-green-300 font-bold">+1 level</span> (scaling HP, ATK, DEF, XP, and gold). Track progress in the 🏹 Hunter's DB.
                  </p>
                </div>

                {/* ── Bosses ── */}
                <div id="guide-bosses"><SectionTitle icon="💀" color="text-red-400">Zone Bosses</SectionTitle></div>
                <Warn>Bosses spawn in zones 1–4 (Dark Woods → Haunted Castle). They never get rarity variants — a pulsing red BOSS badge marks them.</Warn>
                <div className="grid grid-cols-3 gap-2 mb-2">
                  <div className="p-2.5 rounded-xl border border-orange-700/40 bg-orange-900/15">
                    <p className="text-[10px] font-black text-orange-300 mb-1">⚡ Mid-Boss 1 &amp; 2</p>
                    <p className="text-[10px] text-slate-400 leading-relaxed">Forced as the 2nd and 3rd-to-last enemies of the zone. Massive HP &amp; ATK. Both must be slain to unlock the final boss.</p>
                  </div>
                  <div className="p-2.5 rounded-xl border border-red-700/40 bg-red-900/15">
                    <p className="text-[10px] font-black text-red-300 mb-1">💀 Final Boss</p>
                    <p className="text-[10px] text-slate-400 leading-relaxed">Always the very last enemy of the zone — defeat it to advance. Enormous HP — the ultimate test of power.</p>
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

        {/* ── Souls / Pit ─────────────────────────────────── */}
        {activeTab === '💀 Souls' && (() => {
          const { souls, pitUsesToday, pitLastResetDate, pitBestWave, pitMode, pitWave, pitSoulsThisRun } = state;
          const today = new Date().toISOString().split('T')[0];
          const runsLeft = today !== pitLastResetDate ? 3 : Math.max(0, 3 - pitUsesToday);
          const canEnter = !pitMode && runsLeft > 0 && state.phase === 'idle';
          const killedNames = Object.keys(state.enemyKillCounts).filter(n => (state.enemyKillCounts[n] ?? 0) > 0);

          function handleEnterPit() {
            if (!canEnter || killedNames.length === 0) return;
            const firstEnemy = spawnPitEnemy(1, killedNames);
            dispatch({ type: 'PIT_START', payload: { enemy: firstEnemy, today } });
          }

          return (
            <div className="flex flex-col gap-3 max-w-lg">

              {/* Header stats row */}
              <div className="flex items-center gap-4">
                <div className="flex flex-col items-center justify-center w-20 h-20 rounded-2xl border border-purple-500/40 bg-purple-900/20 shadow-[0_0_16px_rgba(168,85,247,0.12)]">
                  <span className="text-3xl leading-none">💀</span>
                  <span className="text-xl font-black text-purple-200 mt-0.5">{souls}</span>
                  <span className="text-[9px] text-purple-400 uppercase tracking-widest">Souls</span>
                </div>

                <div className="flex flex-col gap-1.5 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400 w-20">Runs today</span>
                    <div className="flex gap-1">
                      {[0,1,2].map(i => (
                        <div key={i} className={`w-4 h-4 rounded-sm border ${i < (3 - runsLeft) ? 'bg-purple-600/60 border-purple-500/50' : 'border-slate-600/40 bg-slate-800/30'}`} />
                      ))}
                    </div>
                    <span className="text-[10px] text-slate-300">{runsLeft} left</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400 w-20">Best wave</span>
                    <span className="text-[10px] font-bold text-amber-300">{pitBestWave > 0 ? `Wave ${pitBestWave}` : '—'}</span>
                  </div>
                  {pitMode && (
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] text-slate-400 w-20">Current run</span>
                      <span className="text-[10px] font-bold text-green-300">Wave {pitWave} · {pitSoulsThisRun} 💀</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Description */}
              <div className="text-[10px] text-slate-400 leading-relaxed border border-slate-700/30 rounded-xl p-2.5 bg-slate-800/20">
                <span className="text-purple-300 font-semibold">The Pit</span> — an endless gauntlet drawn from enemies you have already slain. Each wave you survive earns <span className="text-purple-300 font-semibold">1 Soul 💀</span>. Die and the run ends. No zone bonuses apply. <span className="text-amber-300 font-semibold">3 runs per day.</span>
              </div>

              {/* Enter button */}
              {pitMode ? (
                <div className="flex items-center gap-2 px-3 py-2 rounded-xl border border-green-500/40 bg-green-900/20 text-[10px] text-green-300">
                  ⚔ Pit run in progress — Wave {pitWave}. Fight in the battle area above.
                </div>
              ) : (
                <button
                  onClick={handleEnterPit}
                  disabled={!canEnter || killedNames.length === 0}
                  className="flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl border font-semibold text-xs transition-all active:scale-95
                    disabled:opacity-30 disabled:cursor-not-allowed
                    border-purple-500/50 bg-purple-900/30 text-purple-200 hover:bg-purple-800/40 hover:border-purple-400/60
                    shadow-[0_0_12px_rgba(168,85,247,0.15)]"
                >
                  💀 Enter the Pit
                  {runsLeft === 0 && <span className="text-[9px] text-purple-400 ml-1">(resets tomorrow)</span>}
                  {killedNames.length === 0 && <span className="text-[9px] text-purple-400 ml-1">(defeat enemies first)</span>}
                </button>
              )}

              {/* Run history */}
              {state.pitRunHistory.length > 0 && (
                <div className="flex flex-col gap-1">
                  <div className="text-[9px] uppercase tracking-widest text-slate-500 font-semibold mt-1">Recent Runs</div>
                  <div className="flex flex-col gap-1">
                    {state.pitRunHistory.map((run, i) => (
                      <div
                        key={i}
                        className={`flex items-center gap-2 px-2.5 py-1.5 rounded-lg border text-[10px] ${
                          i === 0
                            ? 'border-purple-500/30 bg-purple-900/15'
                            : 'border-slate-700/30 bg-slate-800/20'
                        }`}
                      >
                        {/* rank badge */}
                        <span className={`text-[9px] font-black w-4 text-center ${i === 0 ? 'text-purple-400' : 'text-slate-600'}`}>
                          #{i + 1}
                        </span>
                        {/* killed by */}
                        <span className="text-base leading-none">{run.killedByEmoji}</span>
                        <span className="text-slate-300 flex-1 truncate">{run.killedBy}</span>
                        {/* wave */}
                        <span className="text-amber-300 font-bold whitespace-nowrap">W{run.wave}</span>
                        {/* souls */}
                        <span className="text-purple-300 whitespace-nowrap">+{run.soulsEarned}💀</span>
                        {/* max hit */}
                        <span className="text-red-400 whitespace-nowrap">⚔{run.maxDamage}</span>
                        {/* date */}
                        <span className="text-slate-600 whitespace-nowrap text-[9px]">{run.date.slice(5)}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

            </div>
          );
        })()}

      </div>
    </div>
  );
}
