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

function enchantBaseChance(pl: number): number {
  if (pl <= 4)       return 0.25;
  if (pl <= 9)       return 0.20;
  if (pl <= 19)      return 0.15;
  if (pl <= 29)      return 0.10;
  if (pl <= 49)      return 0.05;
  return 0.025;
}

export function EnchantPane() {
  const { state, dispatch: _dispatch, saveGame } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    // ENCHANT_GEAR saves immediately (0ms) to minimize the window where
    // 5 consumed copies could be lost if the tab is closed before the save fires.
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 0);
  }, [_dispatch, saveGame]);

  const enchanterLvl = state.player.enchanterLevel ?? 1;
  const bag = state.craftedBag ?? [];
  const modal = state.enchantModal ?? null;
  const enchantLog = state.enchantLog ?? [];

  // Track which card was last enchanted so we can overlay the result on it
  const [lastEnchantedKey, setLastEnchantedKey] = useState<string | null>(null);

  // Auto-dismiss the inline result after 2.2 s
  useEffect(() => {
    if (!modal) return;
    const t = setTimeout(() => dispatch({ type: 'DISMISS_ENCHANT_MODAL' }), 2200);
    return () => clearTimeout(t);
  }, [modal]);

  // Build list of eligible combat gear groups (≥5 identical copies)
  const eligibleGroups: Array<{
    slot: CraftedGearSlot; typeId: string; tier: number; pl: number;
    qty: number; def: ReturnType<typeof getGearDef>; chance: number;
  }> = [];
  for (const b of bag) {
    if (b.qty < 5) continue;
    const def = getGearDef(b.slot, b.typeId, b.tier);
    if (!def) continue;
    const pl = b.plusLevel ?? 0;
    const bonus = (enchanterLvl - 1) * 0.0025;
    const chance = Math.min(1, enchantBaseChance(pl) + bonus);
    eligibleGroups.push({ slot: b.slot, typeId: b.typeId, tier: b.tier, pl, qty: b.qty, def, chance });
  }
  eligibleGroups.sort((a, b) => {
    const slotOrder = ['weapon','armor','ring','necklace','talisman'];
    const sd = slotOrder.indexOf(a.slot) - slotOrder.indexOf(b.slot);
    if (sd) return sd;
    if (a.tier !== b.tier) return a.tier - b.tier;
    return a.pl - b.pl;
  });

  // Build list of eligible gathering gear groups (≥5 identical copies)
  const gatheringBag = state.gatheringBag ?? [];
  const eligibleGatherGroups: Array<{
    id: string; pl: number; qty: number;
    def: NonNullable<typeof GATHERING_GEAR_BY_ID[string]>; chance: number;
  }> = [];
  for (const b of gatheringBag) {
    if (b.qty < 5) continue;
    const def = GATHERING_GEAR_BY_ID[b.id];
    if (!def) continue;
    const pl = b.plusLevel ?? 0;
    const bonus = (enchanterLvl - 1) * 0.0025;
    const chance = Math.min(1, enchantBaseChance(pl) + bonus);
    eligibleGatherGroups.push({ id: b.id, pl, qty: b.qty, def, chance });
  }
  eligibleGatherGroups.sort((a, b) => {
    const rarityOrder = ['uncommon','rare','epic','legendary'];
    const rd = rarityOrder.indexOf(b.def.rarity) - rarityOrder.indexOf(a.def.rarity);
    if (rd) return rd;
    return a.pl - b.pl;
  });

  const totalEligible = eligibleGroups.length + eligibleGatherGroups.length;

  return (
    <div className="flex flex-col gap-4">
      {/* Header: enchanter level + how it works */}
      <div className="rounded-2xl border p-4 flex flex-col gap-2"
        style={{ background: 'rgba(40,10,80,0.35)', borderColor: 'rgba(120,60,200,0.4)' }}>
        <div className="flex items-center gap-3">
          <span className="text-3xl">✨</span>
          <div>
            <div className="text-sm font-black" style={{ color: '#c084fc' }}>Enchanting</div>
            <div className="text-xs" style={{ color: G.boneDim }}>
              Enchanter <span className="font-black" style={{ color: '#c084fc' }}>Lv.{enchanterLvl}</span>
              <span className="ml-2" style={{ color: G.boneDim }}>+{((enchanterLvl - 1) * 0.25).toFixed(3).replace(/\.?0+$/, '')}% bonus chance</span>
            </div>
          </div>
        </div>
        <div className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
          Combine <span style={{ color: '#c084fc', fontWeight: 700 }}>5 identical copies</span> of the same gear for a chance at +1.
          Each <span style={{ color: '#c084fc', fontWeight: 700 }}>+1</span> adds <span style={{ color: '#c084fc', fontWeight: 700 }}>+5%</span> to all stats or gathering bonuses.
          Levels up on success.
        </div>
      </div>


      {/* Eligible items */}
      {totalEligible === 0 ? (
        <div className="rounded-2xl border p-6 flex flex-col items-center gap-2 text-center"
          style={{ background: 'rgba(10,14,26,0.8)', borderColor: 'rgba(50,65,85,0.45)' }}>
          <span className="text-3xl">🎒</span>
          <div className="text-sm font-black" style={{ color: G.boneDim }}>No Eligible Items</div>
          <div className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
            You need <span style={{ color: '#c084fc', fontWeight: 700 }}>5 or more copies</span> of the same gear to enchant.
            Craft or gather duplicates to unlock enchanting.
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {/* Combat gear */}
          {eligibleGroups.length > 0 && (
            <>
              <div className="text-xs font-black uppercase tracking-widest px-1" style={{ color: '#a8c0d0' }}>⚔️ Combat Gear</div>
              {eligibleGroups.map(g => {
                const cardKey   = `${g.slot}:${g.typeId}:${g.tier}:${g.pl}`;
                const chancePct = (g.chance * 100).toFixed(3).replace(/\.?0+$/, '');
                const plMult   = 1 + g.pl * 0.05;
                const nextMult = 1 + (g.pl + 1) * 0.05;
                const stats    = Object.entries(g.def!.stats).filter(([, v]) => v && (v as number) !== 0);
                const goldCost = (g.pl + 1) * 100_000;
                const canAfford = state.player.gold >= goldCost;
                const showResult = modal && lastEnchantedKey === cardKey;
                return (
                  <div key={cardKey}
                    className="rounded-xl border p-3 flex flex-col gap-2"
                    style={{ background: 'rgba(40,10,80,0.18)', borderColor: 'rgba(120,60,200,0.25)', position: 'relative', overflow: 'hidden' }}>
                    {/* top row: icon · name · badges · enchant btn */}
                    <div className="flex items-center gap-3">
                      <span className="text-2xl flex-shrink-0">{g.def!.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-black" style={{ color: '#d4b896' }}>{g.def!.name}</span>
                          <span className="text-xs font-black px-1 rounded" style={{ background: 'rgba(60,20,120,0.45)', color: '#c084fc', border: '1px solid rgba(120,60,200,0.5)' }}>
                            +{g.pl}
                          </span>
                          <span className="text-xs font-bold px-1 rounded" style={{ background: G.ashDim, color: G.bright }}>T{g.tier}</span>
                        </div>
                        <div className="text-xs mt-0.5" style={{ color: G.boneDim }}>
                          <span style={{ color: '#c084fc', fontWeight: 700 }}>×{g.qty}</span> owned ·
                          <span style={{ color: '#fbbf24', fontWeight: 700 }}> {chancePct}%</span> chance → <span style={{ color: '#c084fc', fontWeight: 700 }}>+{g.pl + 1}</span>
                          {' · '}
                          <span style={{ color: canAfford ? '#fbbf24' : '#f87171', fontWeight: 700 }}>💰 {goldCost.toLocaleString()}g</span>
                        </div>
                      </div>
                      <button
                        onClick={() => { setLastEnchantedKey(cardKey); dispatch({ type: 'ENCHANT_GEAR', payload: { slot: g.slot, typeId: g.typeId, tier: g.tier, plusLevel: g.pl } }); }}
                        disabled={!canAfford}
                        className="flex-shrink-0 px-3 py-2 rounded-xl text-sm font-black transition-all active:scale-95"
                        style={{ background: canAfford ? 'rgba(80,20,160,0.5)' : 'rgba(40,40,40,0.4)', color: canAfford ? '#c084fc' : '#6b7280', border: `1px solid ${canAfford ? 'rgba(120,60,200,0.6)' : 'rgba(80,80,80,0.4)'}`, cursor: canAfford ? 'pointer' : 'not-allowed', opacity: canAfford ? 1 : 0.6 }}>
                        ✨ Enchant
                      </button>
                    </div>
                    {/* stat preview: current → next */}
                    {stats.length > 0 && (
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 pt-1.5 border-t" style={{ borderColor: 'rgba(120,60,200,0.18)' }}>
                        {stats.map(([k, v]) => {
                          const cur  = fmtStatValue(k, (v as number) * plMult);
                          const next = fmtStatValue(k, (v as number) * nextMult);
                          return (
                            <span key={k} className="text-xs" style={{ color: G.boneDim }}>
                              {STAT_LABEL[k] ?? k}{' '}
                              <span style={{ color: '#94a3b8' }}>{cur}</span>
                              <span style={{ color: 'rgba(140,160,185,0.4)', margin: '0 3px' }}>→</span>
                              <span style={{ color: '#c084fc', fontWeight: 700 }}>{next}</span>
                            </span>
                          );
                        })}
                      </div>
                    )}
                    {/* Inline result overlay */}
                    {showResult && (
                      <div
                        onClick={() => dispatch({ type: 'DISMISS_ENCHANT_MODAL' })}
                        style={{
                          position: 'absolute', inset: 0, zIndex: 10,
                          background: modal.success ? 'rgba(4,30,14,0.93)' : 'rgba(30,4,4,0.93)',
                          borderRadius: 'inherit',
                          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                          gap: 6, cursor: 'pointer',
                          border: `1px solid ${modal.success ? 'rgba(74,222,128,0.5)' : 'rgba(239,68,68,0.45)'}`,
                          boxShadow: modal.success ? 'inset 0 0 24px rgba(74,222,128,0.08)' : 'inset 0 0 24px rgba(239,68,68,0.08)',
                          animation: 'fadeInScale 0.18s ease-out',
                        }}>
                        <div style={{ fontSize: 28 }}>{modal.success ? '✨' : '💔'}</div>
                        <div style={{ fontWeight: 900, fontSize: 15, color: modal.success ? '#4ade80' : '#f87171' }}>
                          {modal.success ? 'Enchant Success!' : 'Enchant Failed'}
                        </div>
                        {modal.success && modal.newPlusLevel != null && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#4ade80', fontWeight: 700 }}>
                            <span style={{ color: G.boneDim }}>+{modal.fromPl}</span>
                            <span style={{ color: 'rgba(140,160,185,0.5)' }}>→</span>
                            <span style={{ background: 'rgba(60,20,120,0.6)', color: '#c084fc', fontWeight: 900, fontSize: 12, padding: '1px 6px', borderRadius: 4, border: '1px solid rgba(120,60,200,0.6)' }}>+{modal.newPlusLevel}</span>
                          </div>
                        )}
                        {!modal.success && (
                          <div style={{ fontSize: 11, color: '#f87171', opacity: 0.8 }}>5 copies consumed</div>
                        )}
                        <div style={{ fontSize: 11, color: '#fbbf24', opacity: 0.75 }}>💰 {modal.goldSpent.toLocaleString()}g</div>
                        <div style={{ fontSize: 10, color: G.boneDim, marginTop: 2 }}>tap to dismiss</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
          {/* Gathering gear */}
          {eligibleGatherGroups.length > 0 && (
            <>
              <div className="text-xs font-black uppercase tracking-widest px-1 mt-1" style={{ color: '#a8c0d0' }}>⛏️ Gathering Gear</div>
              {eligibleGatherGroups.map(g => {
                const cardKey   = `gg:${g.id}:${g.pl}`;
                const rc = GATHER_GEAR_RARITY_COLOR[g.def.rarity] ?? '#94a3b8';
                const chancePct = (g.chance * 100).toFixed(3).replace(/\.?0+$/, '');
                const plMult   = 1 + g.pl * 0.05;
                const nextMult = 1 + (g.pl + 1) * 0.05;
                const gStats: { key: string; cur: string; next: string }[] = [];
                if (g.def.yieldPct > 0)    gStats.push({ key: '🌿 Yield',     cur: `+${(g.def.yieldPct    * plMult).toFixed(3).replace(/\.?0+$/, '')}%`, next: `+${(g.def.yieldPct    * nextMult).toFixed(3).replace(/\.?0+$/, '')}%` });
                if (g.def.nodeFindPct > 0) gStats.push({ key: '🔍 Node Find', cur: `+${(g.def.nodeFindPct * plMult).toFixed(3).replace(/\.?0+$/, '')}%`, next: `+${(g.def.nodeFindPct * nextMult).toFixed(3).replace(/\.?0+$/, '')}%` });
                if (g.def.tierPct > 0)     gStats.push({ key: '💎 Tier Luck', cur: `+${(g.def.tierPct     * plMult).toFixed(3).replace(/\.?0+$/, '')}%`, next: `+${(g.def.tierPct     * nextMult).toFixed(3).replace(/\.?0+$/, '')}%` });
                const gGoldCost = (g.pl + 1) * 100_000;
                const gCanAfford = state.player.gold >= gGoldCost;
                const showResult = modal && lastEnchantedKey === cardKey;
                return (
                  <div key={`${g.id}:${g.pl}`}
                    className="rounded-xl border p-3 flex flex-col gap-2"
                    style={{ background: 'rgba(20,40,20,0.18)', borderColor: `${rc}30`, position: 'relative', overflow: 'hidden' }}>
                    {/* top row: icon · name · badges · enchant btn */}
                    <div className="flex items-center gap-3">
                      <span className="text-2xl flex-shrink-0">{g.def.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="text-sm font-black" style={{ color: rc }}>{g.def.name}</span>
                          <span className="text-xs font-black px-1 rounded" style={{ background: 'rgba(60,20,120,0.45)', color: '#c084fc', border: '1px solid rgba(120,60,200,0.5)' }}>
                            +{g.pl}
                          </span>
                        </div>
                        <div className="text-xs mt-0.5" style={{ color: G.boneDim }}>
                          <span style={{ color: '#c084fc', fontWeight: 700 }}>×{g.qty}</span> owned ·
                          <span style={{ color: '#fbbf24', fontWeight: 700 }}> {chancePct}%</span> chance → <span style={{ color: '#c084fc', fontWeight: 700 }}>+{g.pl + 1}</span>
                          {' · '}
                          <span style={{ color: gCanAfford ? '#fbbf24' : '#f87171', fontWeight: 700 }}>💰 {gGoldCost.toLocaleString()}g</span>
                        </div>
                      </div>
                      <button
                        onClick={() => { setLastEnchantedKey(cardKey); dispatch({ type: 'ENCHANT_GATHER_GEAR', payload: { id: g.id, plusLevel: g.pl } }); }}
                        disabled={!gCanAfford}
                        className="flex-shrink-0 px-3 py-2 rounded-xl text-sm font-black transition-all active:scale-95"
                        style={{ background: gCanAfford ? 'rgba(20,80,40,0.5)' : 'rgba(40,40,40,0.4)', color: gCanAfford ? '#4ade80' : '#6b7280', border: `1px solid ${gCanAfford ? `${rc}60` : 'rgba(80,80,80,0.4)'}`, cursor: gCanAfford ? 'pointer' : 'not-allowed', opacity: gCanAfford ? 1 : 0.6 }}>
                        ✨ Enchant
                      </button>
                    </div>
                    {/* stat preview: current → next */}
                    {gStats.length > 0 && (
                      <div className="flex flex-wrap gap-x-3 gap-y-0.5 pt-1.5 border-t" style={{ borderColor: `${rc}20` }}>
                        {gStats.map(({ key, cur, next }) => (
                          <span key={key} className="text-xs" style={{ color: G.boneDim }}>
                            {key}{' '}
                            <span style={{ color: '#94a3b8' }}>{cur}</span>
                            <span style={{ color: 'rgba(140,160,185,0.4)', margin: '0 3px' }}>→</span>
                            <span style={{ color: '#c084fc', fontWeight: 700 }}>{next}</span>
                          </span>
                        ))}
                      </div>
                    )}
                    {/* Inline result overlay */}
                    {showResult && (
                      <div
                        onClick={() => dispatch({ type: 'DISMISS_ENCHANT_MODAL' })}
                        style={{
                          position: 'absolute', inset: 0, zIndex: 10,
                          background: modal.success ? 'rgba(4,30,14,0.93)' : 'rgba(30,4,4,0.93)',
                          borderRadius: 'inherit',
                          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
                          gap: 6, cursor: 'pointer',
                          border: `1px solid ${modal.success ? 'rgba(74,222,128,0.5)' : 'rgba(239,68,68,0.45)'}`,
                          boxShadow: modal.success ? 'inset 0 0 24px rgba(74,222,128,0.08)' : 'inset 0 0 24px rgba(239,68,68,0.08)',
                          animation: 'fadeInScale 0.18s ease-out',
                        }}>
                        <div style={{ fontSize: 28 }}>{modal.success ? '✨' : '💔'}</div>
                        <div style={{ fontWeight: 900, fontSize: 15, color: modal.success ? '#4ade80' : '#f87171' }}>
                          {modal.success ? 'Enchant Success!' : 'Enchant Failed'}
                        </div>
                        {modal.success && modal.newPlusLevel != null && (
                          <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 13, color: '#4ade80', fontWeight: 700 }}>
                            <span style={{ color: G.boneDim }}>+{modal.fromPl}</span>
                            <span style={{ color: 'rgba(140,160,185,0.5)' }}>→</span>
                            <span style={{ background: 'rgba(60,20,120,0.6)', color: '#c084fc', fontWeight: 900, fontSize: 12, padding: '1px 6px', borderRadius: 4, border: '1px solid rgba(120,60,200,0.6)' }}>+{modal.newPlusLevel}</span>
                          </div>
                        )}
                        {!modal.success && (
                          <div style={{ fontSize: 11, color: '#f87171', opacity: 0.8 }}>5 copies consumed</div>
                        )}
                        <div style={{ fontSize: 11, color: '#fbbf24', opacity: 0.75 }}>💰 {modal.goldSpent.toLocaleString()}g</div>
                        <div style={{ fontSize: 10, color: G.boneDim, marginTop: 2 }}>tap to dismiss</div>
                      </div>
                    )}
                  </div>
                );
              })}
            </>
          )}
        </div>
      )}

      {/* ── Enchant Log ── */}
      {enchantLog.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="text-xs font-black uppercase tracking-widest px-1 mt-1" style={{ color: '#a8c0d0' }}>📜 Enchant Log</div>
          <div className="rounded-xl border overflow-hidden" style={{ background: 'rgba(10,14,26,0.7)', borderColor: 'rgba(50,65,85,0.45)' }}>
            <div className="flex flex-col divide-y divide-slate-700/30" style={{ maxHeight: '280px', overflowY: 'auto' }}>
              {enchantLog.slice(0, 40).map((entry, i) => {
                const d = new Date(entry.ts);
                const timeStr = `${d.getHours().toString().padStart(2,'0')}:${d.getMinutes().toString().padStart(2,'0')}:${d.getSeconds().toString().padStart(2,'0')}`;
                return (
                  <div key={i} className="flex items-center gap-2 px-3 py-1.5"
                    style={{ borderColor: 'rgba(50,65,85,0.3)', background: entry.success ? 'rgba(20,50,20,0.18)' : 'rgba(50,10,10,0.18)' }}>
                    <span className="text-base flex-shrink-0">{entry.itemEmoji}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-black truncate" style={{ color: entry.success ? '#4ade80' : '#f87171' }}>
                          {entry.success ? '✨' : '💔'}
                        </span>
                        <span className="text-xs font-bold truncate" style={{ color: '#d4b896' }}>{entry.itemName}</span>
                        {entry.success && entry.newPlusLevel != null && (
                          <>
                            <span style={{ color: G.boneDim, fontSize: '12px' }}>→</span>
                            <span className="text-xs font-black px-1 rounded" style={{ background: 'rgba(60,20,120,0.55)', color: '#c084fc', border: '1px solid rgba(120,60,200,0.5)' }}>
                              +{entry.newPlusLevel}
                            </span>
                          </>
                        )}
                      </div>
                      <div className="text-xs" style={{ color: G.boneDim }}>
                        💰 {entry.goldSpent.toLocaleString()}g · {timeStr}
                      </div>
                    </div>
                    <span className="text-xs flex-shrink-0 font-black" style={{ color: entry.kind === 'crafted' ? '#94a3b8' : '#86efac' }}>
                      {entry.kind === 'crafted' ? '⚔️' : '⛏️'}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
