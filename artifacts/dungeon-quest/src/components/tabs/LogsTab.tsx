import { useState, useMemo, useCallback, useRef, useEffect } from 'react';
import { useGame } from '@/game/useGame';
import { WEAPONS, ARMORS, ACCESSORIES, ZONES, spawnEnemy, spawnEnemyByName, spawnPitEnemy, ALL_ENEMY_TEMPLATES, RARITY_TIERS, getPotionTier, POTION_TIERS, getPotionCount, ZONE_ENEMIES, zoneBaseLevel, BEYOND_ARENA_ID, VOID_ZONE_ID, TRAINING_DUMMY_ZONE_ID, getZoneName, PORTAL_COSTS, GATHER_NODE_INFO, FIELD_NODE_DROPS, FIELD_DROP_RATES, ZONE_TOWER_UPGRADES, FIELD_DROP_BY_KEY, MEADOW_POTION_RECIPES, FIELD_DROP_RARITY_COLORS } from '@/game/data';
import type { WeaponTier, ArmorTier, AccessoryTier, CraftedGearSlot, CraftSkill, CraftingSkills } from '@/game/types';
import { WEAPON_TYPES, ARMOR_TYPES, RING_TYPES, NECKLACE_TYPES, TALISMAN_TYPES, getGearDef, MATERIAL_BY_ID, XP_POTION_DEFS, GATHER_POTION_DEFS, COMBAT_RAGE_POTION_DEFS, COMBAT_RAGE_POTION_BY_KEY, COMBAT_BLITZ_POTION_DEFS, COMBAT_BLITZ_POTION_BY_KEY, GATHER_RAGE_POTION_DEFS, GATHER_RAGE_POTION_BY_KEY, GATHER_BLITZ_POTION_DEFS, GATHER_BLITZ_POTION_BY_KEY, tierZone, craftFailChance, craftUpgradeChance } from '@/game/craftingData';
import { GATHERING_GEAR_BY_ID, GATHER_GEAR_RARITY_COLOR } from '@/game/gatheringGearData';
import { isMeadowWindowActive, getMeadowWindowInfo } from '@/lib/meadowWindowUtils';
import { fmtN } from '@/lib/utils';
import { TITLES, TIER_COLORS, TIER_LABEL, checkTitleRequirement, getTotalTitleBonuses, getBondHours, TITLE_FONTS, TITLE_FONT_SIZES } from '@/game/titles';
import type { TitleTier } from '@/game/titles';
import { G, ENEMY_ZONE_MAP, Chip, nodeAttunementBonus, nodeRarityBonusFn, nodeFortBonusFn, towerTotalBonus, BASE, BASE_RES_TO_MEADOW, getMatHave, ShopItem, BoardCard, timeAgo, GATHER_LABEL, fmtGather, fmtPotionCountdown, PURCHASE_ACTIONS, fmtStatValue, STAT_LABEL, TIER_LABEL_ROM, MAT_RARITY_COL, resolveMatInfo, MatIngredientRow, PotIngChip } from './tabUtils';
import { CombatLog } from '../CombatLog';
import { ChatLogTab } from '../ChatLogTab';
import { DevLogTab } from './DevLogTab';

export function LogsTab() {
  const { state } = useGame();
  const [logsSubTab, setLogsSubTab] = useState<'kill'|'combat'|'drops'|'crafting'|'whispers'>('kill');

  return (
    <>
          <div className="flex gap-1.5 mb-3 flex-shrink-0">
            {(['kill', 'combat', 'drops', 'crafting', 'whispers'] as const).map(t => (
              <button
                key={t}
                onClick={() => setLogsSubTab(t)}
                className="px-3 py-1 rounded-lg text-xs font-bold border transition-all"
                style={{
                  background: logsSubTab === t ? 'rgba(99,102,241,0.25)' : G.ashDim,
                  borderColor: logsSubTab === t ? 'rgba(129,140,248,0.6)' : 'rgba(50,65,85,0.4)',
                  color: logsSubTab === t ? '#a5b4fc' : G.boneDim,
                }}
              >
                {t === 'kill' ? '☠ Kill Log' : t === 'combat' ? '📜 Combat Log' : t === 'drops' ? '📦 Item Drops' : t === 'crafting' ? '⚒ Crafting' : '💬 Whispers'}
              </button>
            ))}
          </div>

      {logsSubTab === 'kill' && (() => {
          const deathLog = state.deathLog ?? [];
          const enemyKillCounts = state.enemyKillCounts ?? {};
          if (deathLog.length === 0) {
            return <p className="text-sm italic" style={{ color: G.boneDim }}>You haven't died yet. Stay alive!</p>;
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
                className={`text-xs px-1.5 py-0.5 rounded border font-bold ${tier.bgColor} ${tier.textColor} ${tier.borderColor}`}
                style={{ textShadow: `0 0 6px ${tier.glowColor}` }}
              >
                <span style={{ fontSize: '10px', opacity: 0.7 }}>T{tierIdx + 1}</span> {tier.emoji} {tier.name}
              </span>
            );
          };
          return (
            <div className="flex flex-col gap-3">
              {/* Last killed by */}
              <div className="px-3 py-2 rounded-lg bg-red-950/50 border border-red-700/50">
                <p className="text-xs uppercase tracking-widest text-red-400 font-bold mb-1">Last killed by</p>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xl">{template(last.enemyName)?.emoji ?? '👹'}</span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-sm font-bold text-red-200">{last.enemyName}</span>
                    {rarityBadge(last.rarityTier)}
                    <span className="text-xs text-red-400">— {last.damage} dmg</span>
                  </div>
                  <span className="ml-auto text-xs" style={{ color: G.boneDim }}>{last.zoneName}</span>
                </div>
              </div>
              {/* Death leaderboard */}
              <p className="text-xs uppercase tracking-widest font-bold px-1" style={{ color: G.bone }}>Deaths by enemy — last 10 ({state.totalDeaths ?? deathLog.length} total)</p>
              {sorted.map(([name, count]) => {
                const t = template(name);
                const killBonus = Math.floor((enemyKillCounts[name] ?? 0) / 500);
                const tierIdx = lastRarityTier[name];
                return (
                  <div key={name} className="flex items-center gap-2.5 px-2.5 py-1.5 rounded-lg" style={{ background: G.rowBg, border: G.rowBdr }}>
                    <span className="text-lg flex-shrink-0">{t?.emoji ?? '👹'}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-sm font-bold" style={{ color: G.bone }}>{name}</span>
                        {rarityBadge(tierIdx)}
                        {(() => {
                          const kills = enemyKillCounts[name] ?? 0;
                          const nextAt = (killBonus + 1) * 500;
                          return killBonus > 0 ? (
                            <span className="text-xs px-1.5 py-0.5 rounded border bg-green-900/50 text-green-300 border-green-600/60 font-bold tabular-nums">
                              +{killBonus} lvl · {fmtN(kills)} kills · next at {fmtN(nextAt)}
                            </span>
                          ) : kills > 0 ? (
                            <span className="text-xs px-1.5 py-0.5 rounded tabular-nums" style={{ background: G.ash, color: G.boneDim, border: G.rowBdr }}>
                              {fmtN(kills)}/500 kills to +1 lvl
                            </span>
                          ) : null;
                        })()}
                      </div>
                      <div className="flex items-center gap-3 mt-0.5">
                        <span className="text-xs" style={{ color: G.boneDim }}>Last dmg: <span className="text-red-300 font-semibold tabular-nums">{fmtN(lastDamage[name])}</span></span>
                        <span className="text-xs" style={{ color: G.boneDim }}>{lastZone[name]}</span>
                      </div>
                    </div>
                    <span className="text-sm font-extrabold text-red-400 tabular-nums flex-shrink-0">☠ ×{fmtN(count)}</span>
                  </div>
                );
              })}
            </div>
          );
      })()}

      {logsSubTab === 'combat' && (() => {
          const isDevPlayer = ['1ManMonsteR','DracSinisteR','SilverDragoN'].includes(state.player.name);
          return isDevPlayer ? <DevLogTab playerName={state.player.name} /> : <CombatLog />;
      })()}

      {logsSubTab === 'drops' && (() => {
          const dropLog = [...(state.dropLog ?? [])].reverse();
          if (dropLog.length === 0) {
            return <p className="text-sm italic" style={{ color: G.boneDim }}>No item drops recorded yet. Notable drops from enemies and gathering nodes will appear here.</p>;
          }
          return (
            <div className="space-y-1.5">
              {dropLog.map(entry => {
                const ago = Math.floor((Date.now() - entry.ts) / 1000);
                const agoStr = ago < 60 ? `${ago}s ago` : ago < 3600 ? `${Math.floor(ago / 60)}m ago` : `${Math.floor(ago / 3600)}h ago`;
                return (
                  <div key={entry.id} className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm" style={{ background: G.ashDim, borderLeft: `3px solid ${entry.color}` }}>
                    <span className="text-base leading-none">{entry.emoji}</span>
                    <span className="font-semibold" style={{ color: entry.color }}>{entry.label}</span>
                    {entry.qty > 1 && <span className="text-xs" style={{ color: G.boneDim }}>×{entry.qty}</span>}
                    <span className="text-xs" style={{ color: G.boneDim }}>from {entry.source}</span>
                    <span className="ml-auto text-xs shrink-0" style={{ color: G.boneDim }}>{agoStr}</span>
                  </div>
                );
              })}
            </div>
          );
      })()}

      {logsSubTab === 'crafting' && (() => {
          const craftLog = [...(state.craftLog ?? [])].reverse();

          // ── Stats header ─────────────────────────────────
          const total    = craftLog.length;
          const successes = craftLog.filter(e => e.result === 'success').length;
          const upgrades  = craftLog.filter(e => e.result === 'upgrade').length;
          const fails     = craftLog.filter(e => e.result === 'fail').length;
          const rate      = total > 0 ? Math.round(((successes + upgrades) / total) * 100) : 0;
          const totalXp   = craftLog.reduce((s, e) => s + e.xpGained, 0);

          // ── Per-skill breakdown ──────────────────────────
          const skillNames: Record<string, string> = {
            weapon: '⚔ Weapon', armor: '🛡 Armor', ring: '💍 Ring',
            necklace: '📿 Necklace', talisman: '🪬 Talisman', alchemy: '🧪 Alchemy',
          };
          const skillKeys = Object.keys(skillNames);
          const skillStats = skillKeys.map(sk => {
            const entries = craftLog.filter(e => e.skill === sk);
            const s = entries.filter(e => e.result === 'success').length;
            const u = entries.filter(e => e.result === 'upgrade').length;
            const f = entries.filter(e => e.result === 'fail').length;
            const xp = entries.reduce((a, e) => a + e.xpGained, 0);
            return { sk, label: skillNames[sk], total: entries.length, s, u, f, xp };
          }).filter(x => x.total > 0);

          const resultBadge = (r: string) => {
            if (r === 'upgrade') return { label: '✨ Upgrade', color: '#f59e0b', bg: 'rgba(245,158,11,0.15)' };
            if (r === 'success') return { label: '✓ Success', color: '#4ade80', bg: 'rgba(74,222,128,0.12)' };
            return { label: '✗ Failed',  color: '#f87171', bg: 'rgba(248,113,113,0.12)' };
          };

          const agoStr = (ts: number) => {
            const s = Math.floor((Date.now() - ts) / 1000);
            return s < 60 ? `${s}s` : s < 3600 ? `${Math.floor(s / 60)}m` : `${Math.floor(s / 3600)}h`;
          };

          if (total === 0) return (
            <p className="text-sm italic" style={{ color: G.boneDim }}>No crafts recorded yet. Head to the Crafting tab and make something!</p>
          );

          return (
            <div className="space-y-3">

              {/* ── Summary stats ───────────────────────────── */}
              <div style={{
                display: 'grid', gridTemplateColumns: 'repeat(5,1fr)', gap: '6px',
              }}>
                {[
                  { label: 'Total', value: total, color: G.boneDim },
                  { label: 'Successes', value: successes + upgrades, color: '#4ade80' },
                  { label: 'Upgrades', value: upgrades, color: '#f59e0b' },
                  { label: 'Fails', value: fails, color: '#f87171' },
                  { label: 'Success %', value: `${rate}%`, color: rate >= 80 ? '#4ade80' : rate >= 50 ? '#facc15' : '#f87171' },
                ].map(stat => (
                  <div key={stat.label} style={{
                    background: G.rowBg, borderRadius: '8px',
                    padding: '7px 6px', textAlign: 'center',
                  }}>
                    <div style={{ fontSize: '15px', fontWeight: 800, color: stat.color }}>{stat.value}</div>
                    <div style={{ fontSize: '14px', color: G.boneDim, textTransform: 'uppercase', letterSpacing: '0.08em', marginTop: '2px' }}>{stat.label}</div>
                  </div>
                ))}
              </div>
              <div style={{
                background: 'rgba(167,139,250,0.08)', borderRadius: '8px',
                padding: '6px 10px', fontSize: '14px', color: '#a78bfa', textAlign: 'center',
              }}>
                Total Craft XP earned: <span style={{ fontWeight: 700 }}>{totalXp.toLocaleString()}</span>
              </div>

              {/* ── Per-skill breakdown ──────────────────────── */}
              {skillStats.length > 0 && (
                <div>
                  <div style={{ fontSize: '14px', color: G.boneDim, textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '6px' }}>By Skill</div>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '5px' }}>
                    {skillStats.map(st => (
                      <div key={st.sk} style={{
                        background: G.rowBg, border: G.rowBdr,
                        borderRadius: '8px', padding: '6px 10px', minWidth: '130px', flex: '1 1 130px',
                      }}>
                        <div style={{ fontSize: '14px', fontWeight: 700, color: '#c4b5fd', marginBottom: '4px' }}>{st.label}</div>
                        <div style={{ display: 'flex', gap: '8px', fontSize: '14px' }}>
                          <span style={{ color: '#4ade80' }}>✓ {st.s + st.u}</span>
                          {st.u > 0 && <span style={{ color: '#f59e0b' }}>✨ {st.u}</span>}
                          <span style={{ color: '#f87171' }}>✗ {st.f}</span>
                          <span style={{ color: G.boneDim, marginLeft: 'auto' }}>{st.total} crafts</span>
                        </div>
                        <div style={{ fontSize: '14px', color: '#a78bfa', marginTop: '2px' }}>+{st.xp} XP</div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ── Individual entries ───────────────────────── */}
              <div>
                <div style={{ fontSize: '14px', color: G.boneDim, textTransform: 'uppercase', letterSpacing: '0.03em', marginBottom: '6px' }}>Recent Crafts (newest first)</div>
                <div className="space-y-1.5">
                  {craftLog.slice(0, 100).map(entry => {
                    const badge = resultBadge(entry.result);
                    const tierStr = entry.tier != null ? ` T${entry.tier}` : '';
                    const upgStr  = entry.result === 'upgrade' && entry.actualTier != null && entry.actualTier !== entry.tier
                      ? ` → T${entry.actualTier}` : '';
                    const skillLeveled = entry.skillLevelAfter > entry.skillLevelBefore;
                    return (
                      <div key={entry.id} style={{
                        background: badge.bg,
                        border: `1px solid ${badge.color}33`,
                        borderLeft: `3px solid ${badge.color}`,
                        borderRadius: '8px', padding: '7px 10px',
                        display: 'flex', alignItems: 'center', gap: '8px',
                      }}>
                        {/* Emoji */}
                        <span style={{ fontSize: '20px', flexShrink: 0 }}>{entry.itemEmoji}</span>

                        {/* Item info */}
                        <div style={{ flex: 1, minWidth: 0 }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', flexWrap: 'wrap' }}>
                            <span style={{ fontSize: '14px', fontWeight: 700, color: G.bone }}>
                              {entry.itemName}{tierStr}{upgStr}
                            </span>
                            <span style={{
                              fontSize: '14px', fontWeight: 800, letterSpacing: '0.07em',
                              color: badge.color, background: `${badge.color}22`,
                              borderRadius: '4px', padding: '1px 5px',
                            }}>{badge.label}</span>
                            {skillLeveled && (
                              <span style={{
                                fontSize: '14px', fontWeight: 800, color: '#a78bfa',
                                background: 'rgba(167,139,250,0.15)', borderRadius: '4px', padding: '1px 5px',
                              }}>⬆ Lv.{entry.skillLevelAfter}</span>
                            )}
                          </div>
                          <div style={{ display: 'flex', gap: '10px', marginTop: '2px', fontSize: '14px', color: G.boneDim }}>
                            <span style={{ color: G.boneDim }}>{skillNames[entry.skill] ?? entry.skill}</span>
                            <span style={{ color: '#a78bfa' }}>+{Math.floor(entry.xpGained)} XP</span>
                            {!skillLeveled && (
                              <span>Lv.{entry.skillLevelAfter}</span>
                            )}
                          </div>
                        </div>

                        {/* Timestamp */}
                        <span style={{ fontSize: '14px', color: G.boneDim, flexShrink: 0 }}>{agoStr(entry.ts)}</span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          );
      })()}

      {logsSubTab === 'whispers' && <ChatLogTab username={state.player.name} />}
    </>
  );
}
