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
import { setCraftingNavTarget, popCraftingNavTarget, type CraftingNavTarget } from '@/lib/craftingNavStore';

function recipeZone(materialIds: string[]): number {
  return Math.max(0, ...materialIds.map(id => MATERIAL_BY_ID[id]?.zone ?? 0));
}

// ── GearCraftingPane ─────────────────────────────────────────────────────────

function GearCraftingPane({ slot, typeDefs, initialTypeId }: {
  slot: CraftedGearSlot;
  typeDefs: Array<{ id: string; name: string; emoji: string; description: string }>;
  initialTypeId?: string;
}) {
  const { state, dispatch: _dispatch, saveGame } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 0);
  }, [_dispatch, saveGame]);
  const [typeId, setTypeId] = useState(
    initialTypeId && typeDefs.some(t => t.id === initialTypeId) ? initialTypeId : typeDefs[0].id
  );
  const [tier, setTier] = useState(1);

  const fm = state.fieldMaterials ?? {};
  const mr = state.meadowResources ?? { forest: 0, mountain: 0, quarry: 0, fishing: 0 };
  const maxZone = state.maxZoneReached ?? 0;
  const equipped = (state.craftedEquipment ?? {})[slot];
  const def = getGearDef(slot, typeId, tier);
  const tierLocked = tierZone(tier) > maxZone;
  // Tier gate: tier N (>1) requires 10 crafts of tier N-1 of this exact typeId
  const tierCounts = state.craftedTierCounts ?? {};
  const prevTierCount = tier > 1 ? (tierCounts[`${slot}:${typeId}:${tier - 1}`] ?? 0) : 10;
  const tierGateLocked = tier > 1 && prevTierCount < 10;
  const isEquipped = equipped?.typeId === typeId && equipped?.tier === tier && (equipped?.plusLevel ?? 0) === 0;
  const canCraft = !tierLocked && !tierGateLocked && (def ? def.recipe.every(ing => getMatHave(ing.materialId, fm, mr) >= ing.qty) : false);
  const equippedTypeDef = typeDefs.find(t => t.id === (equipped?.typeId ?? ''));
  const craftedBag = state.craftedBag ?? [];
  // Count only +0 copies (freshly crafted) in the craft pane
  const bagQty = craftedBag.find(b => b.slot === slot && b.typeId === typeId && b.tier === tier && (b.plusLevel ?? 0) === 0)?.qty ?? 0;
  const prevTypeDef = typeDefs.find(t => t.id === typeId);
  // Skill info for this slot
  const _gearSkillLvl   = ((state.player.craftingSkills ?? {}) as Record<string, number>)[slot] ?? 1;
  const _gearFailPct    = craftFailChance(_gearSkillLvl) * 100;
  const _gearUpgradePct = craftUpgradeChance(_gearSkillLvl) * 100;
  const _slotLabel = (slot as string).charAt(0).toUpperCase() + (slot as string).slice(1);

  return (
    <div className="flex flex-col gap-4">
      {/* Equipped indicator */}
      {equipped && (
        <div className="flex items-center gap-3 px-4 py-3 rounded-xl"
          style={{ background: 'rgba(74,222,128,0.08)', border: '1px solid rgba(74,222,128,0.3)' }}>
          <span className="text-2xl">{equippedTypeDef?.emoji ?? '⚔️'}</span>
          <div className="flex-1 min-w-0">
            <div className="text-sm font-black" style={{ color: '#4ade80' }}>✓ Equipped in this slot</div>
            <div className="text-sm font-semibold truncate" style={{ color: G.bone }}>
              {equippedTypeDef?.name ?? ''} {TIER_LABEL_ROM[equipped.tier - 1]}
              {(equipped?.plusLevel ?? 0) > 0 && (
                <span style={{ color: '#a78bfa', fontWeight: 900 }}> +{equipped.plusLevel}</span>
              )}
            </div>
          </div>
          <div className="text-xs font-semibold flex-shrink-0" style={{ color: G.boneDim }}>
            Manage in Inventorium
          </div>
        </div>
      )}

      {/* Type grid: 4 columns */}
      <div>
        <div className="text-xs font-black uppercase tracking-widest mb-2" style={{ color: G.bone }}>Choose Type</div>
        <div className="grid grid-cols-4 gap-1.5">
          {typeDefs.map(t => {
            const isEq = equipped?.typeId === t.id;
            const isSel = typeId === t.id;
            return (
              <button key={t.id}
                onClick={() => { setTypeId(t.id); setTier(1); }}
                className="px-1 py-2 rounded-xl text-center transition-all active:scale-95"
                title={t.description}
                style={{
                  background: isSel ? 'rgba(74,100,128,0.35)' : isEq ? 'rgba(122,184,160,0.12)' : G.ash,
                  border: isSel ? G.rowBdrHot : isEq ? `1px solid rgba(122,184,160,0.4)` : G.rowBdr,
                  cursor: 'pointer',
                }}>
                <div className="text-lg leading-none">{t.emoji}</div>
                <div className="text-[12px] font-bold mt-1 leading-tight" style={{ color: isSel ? G.bright : isEq ? G.pos : G.bone }}>
                  {t.name.split(' ').slice(0, 2).join(' ').substring(0, 9)}
                </div>
                {isEq && <div className="text-[12px] font-black mt-0.5" style={{ color: G.pos }}>{TIER_LABEL_ROM[(equipped?.tier ?? 1) - 1]}</div>}
              </button>
            );
          })}
        </div>
      </div>

      {/* Tier grid: 5 columns — lock tiers requiring zones not yet reached */}
      <div>
        <div className="text-xs font-black uppercase tracking-widest mb-2" style={{ color: G.bone }}>Choose Tier</div>
        <div className="grid grid-cols-5 gap-1.5">
          {TIER_LABEL_ROM.map((lbl, i) => {
            const t = i + 1;
            const isSel = tier === t;
            const isEq = equipped?.typeId === typeId && equipped?.tier === t;
            const zoneLocked = tierZone(t) > maxZone;
            const gateLocked = t > 1 && (tierCounts[`${slot}:${typeId}:${t - 1}`] ?? 0) < 10;
            const isLocked = zoneLocked || gateLocked;
            const gateProgress = t > 1 ? (tierCounts[`${slot}:${typeId}:${t - 1}`] ?? 0) : 10;
            const lockTitle = zoneLocked
              ? `Reach ${getZoneName(tierZone(t))} to unlock`
              : gateLocked
              ? `Craft ${10 - gateProgress} more Tier ${t-1} to unlock`
              : undefined;
            return (
              <button key={t}
                onClick={() => !isLocked && setTier(t)}
                className="py-2 rounded-xl text-center transition-all active:scale-95"
                title={lockTitle}
                style={{
                  background: isLocked ? G.ashDim : isEq ? 'rgba(122,184,160,0.18)' : isSel ? 'rgba(74,100,128,0.35)' : G.ash,
                  border: isLocked ? `1px solid rgba(22,30,40,0.25)` : isEq ? `1px solid rgba(122,184,160,0.5)` : isSel ? G.rowBdrHot : G.rowBdr,
                  cursor: isLocked ? 'default' : 'pointer',
                  opacity: isLocked ? (gateLocked ? 0.55 : 0.45) : 1,
                }}>
                {isLocked
                  ? <div className="text-xs leading-none flex flex-col items-center gap-0.5">
                      <span>{zoneLocked ? '🔒' : '🔐'}</span>
                      {gateLocked && !zoneLocked && <span style={{ color: G.boneDim, fontSize: 9 }}>{gateProgress}/10</span>}
                    </div>
                  : <div className="text-sm font-black" style={{ color: isEq ? G.pos : isSel ? G.bright : G.bone }}>{lbl}</div>
                }
              </button>
            );
          })}
        </div>
      </div>

      {/* Recipe card — zone locked */}
      {tierLocked && (
        <div className="rounded-2xl border p-5 flex flex-col items-center gap-2 text-center"
          style={{ background: 'rgba(10,14,26,0.8)', borderColor: 'rgba(50,65,85,0.45)' }}>
          <span className="text-3xl">🔒</span>
          <div className="text-sm font-black" style={{ color: G.boneDim }}>Recipe Locked</div>
          <div className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
            Tier {tier} gear requires materials from{' '}
            <span style={{ color: G.boneDim, fontWeight: 700 }}>{getZoneName(tierZone(tier))}</span>.
            <br />Reach that zone to unlock this recipe.
          </div>
        </div>
      )}
      {/* Recipe card — tier gate locked (zone is fine but haven't crafted enough of prev tier) */}
      {!tierLocked && tierGateLocked && def && (
        <div className="rounded-2xl border p-5 flex flex-col items-center gap-2 text-center"
          style={{ background: 'rgba(10,14,26,0.8)', borderColor: 'rgba(80,55,20,0.5)' }}>
          <span className="text-3xl">🔐</span>
          <div className="text-sm font-black" style={{ color: '#c8a060' }}>Tier Gate</div>
          <div className="text-xs leading-relaxed" style={{ color: G.boneDim }}>
            Craft{' '}
            <span style={{ color: '#c8a060', fontWeight: 700 }}>{10 - prevTierCount} more</span>{' '}
            {prevTypeDef?.name ?? typeId} Tier {tier - 1} to unlock Tier {tier}.
          </div>
          <div className="flex items-center gap-1.5 mt-1">
            <div className="h-2 rounded-full overflow-hidden" style={{ background: 'rgba(60,40,10,0.5)', width: 120 }}>
              <div className="h-full rounded-full transition-all" style={{ width: `${(prevTierCount / 10) * 100}%`, background: 'linear-gradient(90deg,#a07030,#e0a040)' }} />
            </div>
            <span className="text-xs font-bold" style={{ color: '#c8a060' }}>{prevTierCount}/10</span>
          </div>
        </div>
      )}

      {/* Recipe card — unlocked */}
      {!tierLocked && !tierGateLocked && def && (
        <div className="rounded-2xl border p-4" style={{ background: 'rgba(13,17,23,0.95)', borderColor: 'rgba(251,146,60,0.2)' }}>
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <div className="text-base font-black leading-tight" style={{ color: '#fb923c' }}>{def.name}</div>
              <div className="text-sm mt-1 leading-snug font-medium" style={{ color: G.bone }}>
                {typeDefs.find(t => t.id === typeId)?.description}
              </div>
            </div>
            <span className="text-3xl flex-shrink-0">{def.emoji}</span>
          </div>

          <div className="flex flex-wrap gap-1.5 mb-4">
            {Object.entries(def.stats).filter(([, v]) => v && (v as number) !== 0).map(([k, v]) => (
              <span key={k} className="text-xs font-bold px-2.5 py-1 rounded-full"
                style={{ background: 'rgba(74,100,128,0.18)', color: G.bright, border: G.rowBdr }}>
                {STAT_LABEL[k] ?? k} {fmtStatValue(k, v as number)}
              </span>
            ))}
            {isEquipped && (
              <span className="text-xs font-bold px-2.5 py-1 rounded-full"
                style={{ background: 'rgba(122,184,160,0.15)', color: G.pos, border: `1px solid rgba(122,184,160,0.3)` }}>✓ Equipped</span>
            )}
            {bagQty > 0 && (
              <span className="text-xs font-bold px-2.5 py-1 rounded-full"
                style={{ background: G.ash, color: G.bone, border: G.rowBdr }}>
                🎒 {bagQty} in bag
              </span>
            )}
          </div>

          <div className="flex flex-col gap-2 mb-4">
            <div className="text-xs font-black uppercase tracking-widest" style={{ color: G.bone }}>
              Recipe
            </div>
            {def.recipe.map(ing => (
              <MatIngredientRow key={ing.materialId} materialId={ing.materialId} qty={ing.qty} fm={fm} mr={mr} />
            ))}
          </div>

          <button
            disabled={!canCraft}
            onClick={() => dispatch({ type: 'CRAFT_COMBAT_GEAR', payload: { slot, typeId, tier } })}
            className="w-full rounded-xl py-3 text-base font-black uppercase tracking-widest transition-all active:scale-95"
            style={canCraft ? {
              background: 'linear-gradient(135deg, rgba(74,98,120,0.85), rgba(55,75,100,0.9))', color: G.bright,
              boxShadow: `0 0 16px rgba(74,100,128,0.35)`, cursor: 'pointer', border: G.rowBdrHot,
            } : {
              background: G.ashDim, color: G.boneDim,
              cursor: 'not-allowed', border: G.rowBdr,
            }}>
            {canCraft
              ? `🔨 Craft — Add to Bag${bagQty > 0 ? ` (${bagQty} owned)` : ''}`
              : '🔨 Collect More Materials'}
          </button>

          {/* Equip / Unequip inline — no need to switch to Inventorium */}
          {(bagQty > 0 || isEquipped) && (
            <div className="flex gap-2 mt-2">
              {isEquipped ? (
                <button
                  onClick={() => dispatch({ type: 'UNEQUIP_CRAFTED_ITEM', payload: { slot } })}
                  className="flex-1 rounded-xl py-2.5 text-sm font-black uppercase tracking-widest transition-all active:scale-95"
                  style={{
                    background: 'rgba(122,184,160,0.1)', color: G.pos,
                    border: `1px solid rgba(122,184,160,0.35)`, cursor: 'pointer',
                  }}>
                  ✓ Equipped — Unequip
                </button>
              ) : (
                <button
                  onClick={() => dispatch({ type: 'EQUIP_CRAFTED_ITEM', payload: { slot, typeId, tier } })}
                  className="flex-1 rounded-xl py-2.5 text-sm font-black uppercase tracking-widest transition-all active:scale-95"
                  style={{
                    background: G.ash, color: G.bright,
                    cursor: 'pointer', border: G.rowBdrHot,
                  }}>
                  ⚡ Equip Now{equipped ? ' (replaces current)' : ''}
                </button>
              )}
            </div>
          )}

          <div className="flex items-center justify-between mt-2 text-[12px] gap-2">
            <span style={{ color: G.boneDim }}>
              {_slotLabel} Lv.{_gearSkillLvl} · {_gearFailPct.toFixed(3).replace(/\.?0+$/, '')}% fail · {_gearUpgradePct.toFixed(3).replace(/\.?0+$/, '')}% bonus tier
            </span>
            <span style={{ color: G.boneDim }}>Manage all gear in Inventorium</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ── XP Potion + Gather Potion panels ────────────────────────────────────────

function XpPotionPanel({ dispatch, fm, mr }: { dispatch: (a: any) => void; fm: Record<string, number>; mr: { forest: number; mountain: number; quarry: number; fishing: number } }) {
  const { state } = useGame();
  const now = Date.now();
  const isActive = !!(state.combatXpPotionExpiry && state.combatXpPotionExpiry > now);
  const remaining = isActive ? state.combatXpPotionExpiry! - now : 0;
  const maxZone = state.maxZoneReached ?? 0;

  const unlocked = XP_POTION_DEFS.filter(p => recipeZone(p.recipe.map(i => i.materialId)) <= maxZone);
  const locked   = XP_POTION_DEFS.filter(p => recipeZone(p.recipe.map(i => i.materialId)) >  maxZone);

  return (
    <div>
      <div className="text-sm font-black uppercase tracking-widest mb-3" style={{ color: G.accent }}>⭐ XP Elixirs</div>
      {isActive && (
        <div className="mb-3 px-4 py-3 rounded-xl flex items-center gap-3"
          style={{ background: G.rowBg, border: G.rowBdrHot }}>
          <span className="text-2xl">⭐</span>
          <div className="text-sm font-semibold" style={{ color: G.bone }}>
            <span className="font-black" style={{ color: '#93c5fd' }}>×{state.combatXpPotionMult?.toFixed(3).replace(/\.?0+$/, '')} XP</span>
            {' '}active — {fmtPotionCountdown(remaining)} remaining
          </div>
        </div>
      )}
      <div className="flex flex-col gap-3">
        {unlocked.map(pot => {
          const have = fm[pot.key] ?? 0;
          const canCraft = pot.recipe.every(ing => getMatHave(ing.materialId, fm, mr) >= ing.qty);
          return (
            <div key={pot.key} className="rounded-2xl flex flex-col gap-3 p-4"
              style={{ background: G.rowBg, border: G.rowBdr }}>
              <div className="flex items-center gap-3">
                <span className="text-2xl flex-shrink-0">{pot.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-black" style={{ color: G.bright }}>{pot.name}</div>
                  <div className="text-sm font-semibold mt-0.5" style={{ color: G.bone }}>
                    ×{pot.xpMult} XP · {Math.round(pot.durationMs / 60000)} min · <span style={{ color: have > 0 ? G.pos : G.boneDim }}>{have} in stock</span>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button disabled={!canCraft} onClick={() => dispatch({ type: 'CRAFT_XP_POTION', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={canCraft ? { background: G.ash, color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Craft
                  </button>
                  <button disabled={have <= 0 || isActive} onClick={() => dispatch({ type: 'USE_XP_POTION', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={have > 0 && !isActive ? { background: 'rgba(74,100,128,0.35)', color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Use
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {pot.recipe.map(ing => (
                  <PotIngChip key={ing.materialId} materialId={ing.materialId} qty={ing.qty} fm={fm} mr={mr} />
                ))}
              </div>
            </div>
          );
        })}
        {/* Locked recipes — show name + zone hint only */}
        {locked.map(pot => {
          const zoneNeeded = recipeZone(pot.recipe.map(i => i.materialId));
          return (
            <div key={pot.key} className="rounded-xl px-4 py-3 flex items-center gap-3"
              style={{ background: G.ashDim, border: G.rowBdr }}>
              <span className="text-xl flex-shrink-0 opacity-40">{pot.emoji}</span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-black" style={{ color: G.boneDim }}>{pot.name}</div>
                <div className="text-xs mt-0.5" style={{ color: G.boneDim }}>
                  🔒 Reach <span style={{ color: G.accent }}>{getZoneName(zoneNeeded)}</span> to unlock
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function GatherPotionPanel({ dispatch, fm, mr }: { dispatch: (a: any) => void; fm: Record<string, number>; mr: { forest: number; mountain: number; quarry: number; fishing: number } }) {
  const { state } = useGame();
  const isActive = (state.gatherPotionTicksLeft ?? 0) > 0;
  const maxZone = state.maxZoneReached ?? 0;

  const unlocked = GATHER_POTION_DEFS.filter(p => recipeZone(p.recipe.map(i => i.materialId)) <= maxZone);
  const locked   = GATHER_POTION_DEFS.filter(p => recipeZone(p.recipe.map(i => i.materialId)) >  maxZone);

  return (
    <div>
      <div className="text-sm font-black uppercase tracking-widest mb-3" style={{ color: G.accent }}>🌿 Gathering Tonics</div>
      {isActive && (
        <div className="mb-3 px-4 py-3 rounded-xl flex items-center gap-3"
          style={{ background: G.rowBg, border: G.rowBdrHot }}>
          <span className="text-2xl">🌿</span>
          <div className="text-sm font-semibold" style={{ color: G.bone }}>
            <span className="font-black" style={{ color: G.bright }}>×{state.gatherPotionMult?.toFixed(3).replace(/\.?0+$/, '')} Gather XP</span>
            {' '}— <span style={{ color: G.pos }}>{state.gatherPotionTicksLeft?.toLocaleString()}</span> gathers left
          </div>
        </div>
      )}
      <div className="flex flex-col gap-3">
        {unlocked.map(pot => {
          const have = fm[pot.key] ?? 0;
          const canCraft = pot.recipe.every(ing => getMatHave(ing.materialId, fm, mr) >= ing.qty);
          return (
            <div key={pot.key} className="rounded-2xl flex flex-col gap-3 p-4"
              style={{ background: G.rowBg, border: G.rowBdr }}>
              <div className="flex items-center gap-3">
                <span className="text-2xl flex-shrink-0">{pot.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-black" style={{ color: G.bright }}>{pot.name}</div>
                  <div className="text-sm font-semibold mt-0.5" style={{ color: G.bone }}>
                    ×{pot.xpMult} Gather XP · {pot.ticks.toLocaleString()} gathers · <span style={{ color: have > 0 ? G.pos : G.boneDim }}>{have} in stock</span>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button disabled={!canCraft} onClick={() => dispatch({ type: 'CRAFT_GATHER_POTION', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={canCraft ? { background: G.ash, color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Craft
                  </button>
                  <button disabled={have <= 0 || isActive} onClick={() => dispatch({ type: 'USE_GATHER_POTION', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={have > 0 && !isActive ? { background: 'rgba(74,100,128,0.35)', color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Use
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {pot.recipe.map(ing => (
                  <PotIngChip key={ing.materialId} materialId={ing.materialId} qty={ing.qty} fm={fm} mr={mr} />
                ))}
              </div>
            </div>
          );
        })}
        {locked.map(pot => {
          const zoneNeeded = recipeZone(pot.recipe.map(i => i.materialId));
          return (
            <div key={pot.key} className="rounded-xl px-4 py-3 flex items-center gap-3"
              style={{ background: G.ashDim, border: G.rowBdr }}>
              <span className="text-xl flex-shrink-0 opacity-40">{pot.emoji}</span>
              <div className="flex-1 min-w-0">
                <div className="text-sm font-black" style={{ color: G.boneDim }}>{pot.name}</div>
                <div className="text-xs mt-0.5" style={{ color: G.boneDim }}>
                  🔒 Reach <span style={{ color: G.accent }}>{getZoneName(zoneNeeded)}</span> to unlock
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Combat Rage Potion Panel ─────────────────────────────────────────────────
function CombatRagePotionPanel({ dispatch, fm, mr }: { dispatch: (a: any) => void; fm: Record<string, number>; mr: { forest: number; mountain: number; quarry: number; fishing: number } }) {
  const { state } = useGame();
  const now = Date.now();
  const isActive = !!(state.combatRagePotionExpiry && state.combatRagePotionExpiry > now);
  const remaining = isActive ? state.combatRagePotionExpiry! - now : 0;

  return (
    <div>
      <div className="text-sm font-black uppercase tracking-widest mb-3" style={{ color: G.accent }}>⚔️ Combat Rage Potions</div>
      <div className="text-xs mb-2 leading-snug" style={{ color: G.boneDim }}>
        Multiply your total ATK for a limited time. Does not stack with itself — use the strongest tier you have.
      </div>
      {isActive && (
        <div className="mb-3 px-4 py-3 rounded-xl flex items-center gap-3"
          style={{ background: 'rgba(248,113,113,0.1)', border: '1px solid rgba(248,113,113,0.35)' }}>
          <span className="text-2xl">🔥</span>
          <div className="text-sm font-semibold" style={{ color: G.bone }}>
            <span className="font-black" style={{ color: '#fca5a5' }}>×{state.combatRagePotionMult?.toFixed(3).replace(/\.?0+$/, '')} ATK</span>
            {' '}active — {fmtPotionCountdown(remaining)} remaining
          </div>
        </div>
      )}
      <div className="flex flex-col gap-3">
        {COMBAT_RAGE_POTION_DEFS.map(pot => {
          const have = fm[pot.key] ?? 0;
          const canCraft = pot.recipe.every(ing => getMatHave(ing.materialId, fm, mr) >= ing.qty);
          return (
            <div key={pot.key} className="rounded-2xl flex flex-col gap-3 p-4"
              style={{ background: G.rowBg, border: G.rowBdr }}>
              <div className="flex items-center gap-3">
                <span className="text-2xl flex-shrink-0">{pot.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-black" style={{ color: G.bright }}>{pot.name}</div>
                  <div className="text-sm font-semibold mt-0.5" style={{ color: G.bone }}>
                    ×{pot.atkMult} ATK · {Math.round(pot.durationMs / 60000)} min · <span style={{ color: have > 0 ? G.pos : G.boneDim }}>{have} in stock</span>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button disabled={!canCraft} onClick={() => dispatch({ type: 'CRAFT_COMBAT_RAGE', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={canCraft ? { background: G.ash, color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Craft
                  </button>
                  <button disabled={have <= 0 || isActive} onClick={() => dispatch({ type: 'USE_COMBAT_RAGE', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={have > 0 && !isActive ? { background: 'rgba(74,100,128,0.35)', color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Use
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {pot.recipe.map(ing => (
                  <PotIngChip key={ing.materialId} materialId={ing.materialId} qty={ing.qty} fm={fm} mr={mr} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Combat Blitz Potion Panel ─────────────────────────────────────────────────
function CombatBlitzPotionPanel({ dispatch, fm, mr }: { dispatch: (a: any) => void; fm: Record<string, number>; mr: { forest: number; mountain: number; quarry: number; fishing: number } }) {
  const { state } = useGame();
  const now = Date.now();
  const isActive = !!(state.combatBlitzPotionExpiry && state.combatBlitzPotionExpiry > now);
  const remaining = isActive ? state.combatBlitzPotionExpiry! - now : 0;

  return (
    <div>
      <div className="text-sm font-black uppercase tracking-widest mb-3" style={{ color: G.accent }}>💥 Combat Blitz Potions</div>
      <div className="text-xs mb-2 leading-snug" style={{ color: G.boneDim }}>
        Fire extra strikes every auto-attack tick. Each extra hit is a full damage roll — crits count!
      </div>
      {isActive && (
        <div className="mb-3 px-4 py-3 rounded-xl flex items-center gap-3"
          style={{ background: 'rgba(251,146,60,0.1)', border: '1px solid rgba(251,146,60,0.35)' }}>
          <span className="text-2xl">💨</span>
          <div className="text-sm font-semibold" style={{ color: G.bone }}>
            <span className="font-black" style={{ color: '#fdba74' }}>+{state.combatBlitzPotionHits} extra hit{(state.combatBlitzPotionHits ?? 0) > 1 ? 's' : ''}/tick</span>
            {' '}active — {fmtPotionCountdown(remaining)} remaining
          </div>
        </div>
      )}
      <div className="flex flex-col gap-3">
        {COMBAT_BLITZ_POTION_DEFS.map(pot => {
          const have = fm[pot.key] ?? 0;
          const canCraft = pot.recipe.every(ing => getMatHave(ing.materialId, fm, mr) >= ing.qty);
          return (
            <div key={pot.key} className="rounded-2xl flex flex-col gap-3 p-4"
              style={{ background: G.rowBg, border: G.rowBdr }}>
              <div className="flex items-center gap-3">
                <span className="text-2xl flex-shrink-0">{pot.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-black" style={{ color: G.bright }}>{pot.name}</div>
                  <div className="text-sm font-semibold mt-0.5" style={{ color: G.bone }}>
                    +{pot.extraHits} hit{pot.extraHits > 1 ? 's' : ''}/tick · {Math.round(pot.durationMs / 60000)} min · <span style={{ color: have > 0 ? G.pos : G.boneDim }}>{have} in stock</span>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button disabled={!canCraft} onClick={() => dispatch({ type: 'CRAFT_COMBAT_BLITZ', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={canCraft ? { background: G.ash, color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Craft
                  </button>
                  <button disabled={have <= 0 || isActive} onClick={() => dispatch({ type: 'USE_COMBAT_BLITZ', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={have > 0 && !isActive ? { background: 'rgba(74,100,128,0.35)', color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Use
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {pot.recipe.map(ing => (
                  <PotIngChip key={ing.materialId} materialId={ing.materialId} qty={ing.qty} fm={fm} mr={mr} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Gather Rage Tonic Panel ───────────────────────────────────────────────────
function GatherRagePotionPanel({ dispatch, fm, mr }: { dispatch: (a: any) => void; fm: Record<string, number>; mr: { forest: number; mountain: number; quarry: number; fishing: number } }) {
  const { state } = useGame();
  const isActive = (state.gatherRagePotionTicksLeft ?? 0) > 0;

  return (
    <div>
      <div className="text-sm font-black uppercase tracking-widest mb-3" style={{ color: G.accent }}>🌱 Yield Tonics</div>
      <div className="text-xs mb-2 leading-snug" style={{ color: G.boneDim }}>
        Multiply how many items drop per gather action. Affects primary resource quantity.
      </div>
      {isActive && (
        <div className="mb-3 px-4 py-3 rounded-xl flex items-center gap-3"
          style={{ background: 'rgba(74,222,128,0.1)', border: '1px solid rgba(74,222,128,0.35)' }}>
          <span className="text-2xl">🌱</span>
          <div className="text-sm font-semibold" style={{ color: G.bone }}>
            <span className="font-black" style={{ color: '#86efac' }}>×{state.gatherRagePotionMult?.toFixed(3).replace(/\.?0+$/, '')} item yield</span>
            {' '}— <span style={{ color: '#4ade80' }}>{state.gatherRagePotionTicksLeft?.toLocaleString()}</span> gathers left
          </div>
        </div>
      )}
      <div className="flex flex-col gap-3">
        {GATHER_RAGE_POTION_DEFS.map(pot => {
          const have = fm[pot.key] ?? 0;
          const canCraft = pot.recipe.every(ing => getMatHave(ing.materialId, fm, mr) >= ing.qty);
          return (
            <div key={pot.key} className="rounded-2xl flex flex-col gap-3 p-4"
              style={{ background: G.rowBg, border: G.rowBdr }}>
              <div className="flex items-center gap-3">
                <span className="text-2xl flex-shrink-0">{pot.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-black" style={{ color: G.bright }}>{pot.name}</div>
                  <div className="text-sm font-semibold mt-0.5" style={{ color: G.bone }}>
                    ×{pot.yieldMult} yield · {pot.ticks.toLocaleString()} gathers · <span style={{ color: have > 0 ? G.pos : G.boneDim }}>{have} in stock</span>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button disabled={!canCraft} onClick={() => dispatch({ type: 'CRAFT_GATHER_RAGE', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={canCraft ? { background: G.ash, color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Craft
                  </button>
                  <button disabled={have <= 0 || isActive} onClick={() => dispatch({ type: 'USE_GATHER_RAGE', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={have > 0 && !isActive ? { background: 'rgba(74,100,128,0.35)', color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Use
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {pot.recipe.map(ing => (
                  <PotIngChip key={ing.materialId} materialId={ing.materialId} qty={ing.qty} fm={fm} mr={mr} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Gather Blitz Tonic Panel ──────────────────────────────────────────────────
function GatherBlitzPotionPanel({ dispatch, fm, mr }: { dispatch: (a: any) => void; fm: Record<string, number>; mr: { forest: number; mountain: number; quarry: number; fishing: number } }) {
  const { state } = useGame();
  const isActive = (state.gatherBlitzPotionTicksLeft ?? 0) > 0;

  return (
    <div>
      <div className="text-sm font-black uppercase tracking-widest mb-3" style={{ color: G.accent }}>⚗️ Blitz Tonics</div>
      <div className="text-xs mb-2 leading-snug" style={{ color: G.boneDim }}>
        Add extra rare-drop rolls per gather tick. Each roll can yield epic or legendary materials independently.
      </div>
      {isActive && (
        <div className="mb-3 px-4 py-3 rounded-xl flex items-center gap-3"
          style={{ background: 'rgba(167,139,250,0.1)', border: '1px solid rgba(167,139,250,0.35)' }}>
          <span className="text-2xl">⚗️</span>
          <div className="text-sm font-semibold" style={{ color: G.bone }}>
            <span className="font-black" style={{ color: '#c4b5fd' }}>+{state.gatherBlitzPotionRolls} rare roll{(state.gatherBlitzPotionRolls ?? 0) > 1 ? 's' : ''}/gather</span>
            {' '}— <span style={{ color: '#a78bfa' }}>{state.gatherBlitzPotionTicksLeft?.toLocaleString()}</span> gathers left
          </div>
        </div>
      )}
      <div className="flex flex-col gap-3">
        {GATHER_BLITZ_POTION_DEFS.map(pot => {
          const have = fm[pot.key] ?? 0;
          const canCraft = pot.recipe.every(ing => getMatHave(ing.materialId, fm, mr) >= ing.qty);
          return (
            <div key={pot.key} className="rounded-2xl flex flex-col gap-3 p-4"
              style={{ background: G.rowBg, border: G.rowBdr }}>
              <div className="flex items-center gap-3">
                <span className="text-2xl flex-shrink-0">{pot.emoji}</span>
                <div className="flex-1 min-w-0">
                  <div className="text-sm font-black" style={{ color: G.bright }}>{pot.name}</div>
                  <div className="text-sm font-semibold mt-0.5" style={{ color: G.bone }}>
                    +{pot.extraRolls} rare roll{pot.extraRolls > 1 ? 's' : ''}/gather · {pot.ticks.toLocaleString()} gathers · <span style={{ color: have > 0 ? G.pos : G.boneDim }}>{have} in stock</span>
                  </div>
                </div>
                <div className="flex gap-2 flex-shrink-0">
                  <button disabled={!canCraft} onClick={() => dispatch({ type: 'CRAFT_GATHER_BLITZ', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={canCraft ? { background: G.ash, color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Craft
                  </button>
                  <button disabled={have <= 0 || isActive} onClick={() => dispatch({ type: 'USE_GATHER_BLITZ', payload: { key: pot.key } })}
                    className="text-sm font-black px-3 py-1.5 rounded-lg transition-all active:scale-95"
                    style={have > 0 && !isActive ? { background: 'rgba(74,100,128,0.35)', color: G.bright, cursor: 'pointer', border: G.rowBdrHot }
                      : { background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr }}>
                    Use
                  </button>
                </div>
              </div>
              <div className="flex flex-wrap gap-2">
                {pot.recipe.map(ing => (
                  <PotIngChip key={ing.materialId} materialId={ing.materialId} qty={ing.qty} fm={fm} mr={mr} />
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ── Gear sub-section with tabs ───────────────────────────────────────────────

const GEAR_TABS = [
  { id: 'weapons',   label: '⚔️',  title: 'Weapons',   typeDefs: WEAPON_TYPES,   slot: 'weapon'   as const },
  { id: 'armor',     label: '🛡️',  title: 'Armor',     typeDefs: ARMOR_TYPES,    slot: 'armor'    as const },
  { id: 'rings',     label: '💍',  title: 'Rings',     typeDefs: RING_TYPES,     slot: 'ring'     as const },
  { id: 'necklaces', label: '📿',  title: 'Necklaces', typeDefs: NECKLACE_TYPES, slot: 'necklace' as const },
  { id: 'talismans', label: '🔮',  title: 'Talismans', typeDefs: TALISMAN_TYPES, slot: 'talisman' as const },
];

function GearSubSection() {
  const [gearTab, setGearTab] = useState<string>('weapons');
  const active = GEAR_TABS.find(t => t.id === gearTab) ?? GEAR_TABS[0];
  return (
    <div>
      {/* Section header */}
      <div className="flex items-center gap-2 mb-3 pb-2 border-b" style={{ borderColor: 'rgba(55,70,90,0.45)' }}>
        <span className="text-lg">⚒️</span>
        <span className="text-sm font-black uppercase tracking-widest" style={{ color: G.accent }}>Gear Crafting</span>
        <span className="text-xs font-semibold ml-auto" style={{ color: G.bone }}>Craft & equip immediately</span>
      </div>
      {/* Gear type tab bar */}
      <div className="flex gap-1.5 mb-4 overflow-x-auto pb-1">
        {GEAR_TABS.map(t => (
          <button key={t.id}
            onClick={() => setGearTab(t.id)}
            className="flex-shrink-0 px-3 py-2 rounded-xl text-sm font-black transition-all active:scale-95"
            style={gearTab === t.id ? {
              background: 'rgba(74,100,128,0.35)', color: G.bright, border: G.rowBdrHot,
            } : {
              background: G.ash, color: G.bone, border: G.rowBdr, cursor: 'pointer',
            }}>
            {t.label} {t.title}
          </button>
        ))}
      </div>
      {/* Pane */}
      <GearCraftingPane key={active.id} slot={active.slot} typeDefs={active.typeDefs} />
    </div>
  );
}

const CRAFTING_SECTIONS = [
  { id: 'alchemy',   emoji: '🧪', label: 'Alchemy'   },
  { id: 'weapons',   emoji: '⚔️', label: 'Weapons'   },
  { id: 'armor',     emoji: '🛡️', label: 'Armor'     },
  { id: 'rings',     emoji: '💍', label: 'Rings'     },
  { id: 'necklaces', emoji: '📿', label: 'Necklaces' },
  { id: 'talismans', emoji: '🔮', label: 'Talismans' },
] as const;
type CraftingSection = typeof CRAFTING_SECTIONS[number]['id'];

// Gear sections map to existing GEAR_TABS entries
const GEAR_SECTION_MAP: Record<string, (typeof GEAR_TABS)[number]> = Object.fromEntries(
  GEAR_TABS.map(t => [t.id, t])
);

// Maps a gear slot to the CraftingSection id used in CraftingTab
const SLOT_TO_CRAFTING_SECTION: Record<string, CraftingSection> = {
  weapon: 'weapons', armor: 'armor', ring: 'rings', necklace: 'necklaces', talisman: 'talismans',
};

export function CraftingTab() {
  const { state, dispatch: _dispatch, saveGame } = useGame();
  const dispatch = useCallback((a: Parameters<typeof _dispatch>[0]) => {
    _dispatch(a);
    if (PURCHASE_ACTIONS.has(a.type)) setTimeout(saveGame, 0);
  }, [_dispatch, saveGame]);

  // Pop any pending nav target set by clicking a Tier Gate Progress row
  const [navTarget] = useState<CraftingNavTarget | null>(() => popCraftingNavTarget());

  const [section, setSection] = useState<CraftingSection>(
    navTarget ? (SLOT_TO_CRAFTING_SECTION[navTarget.slot] ?? 'alchemy') : 'alchemy'
  );
  const [selectedTier, setSelectedTier] = useState(5);
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const fm = state.fieldMaterials ?? {};
  const mr = state.meadowResources ?? { forest: 0, mountain: 0, quarry: 0, fishing: 0 };
  const discovered = state.discoveredMaterials ?? [];
  const recipe = MEADOW_POTION_RECIPES.find(r => r.tier === selectedTier) ?? MEADOW_POTION_RECIPES[0];
  const potionExpiry = state.meadowPotionExpiry ?? 0;
  const potionActive = potionExpiry > now;

  const ingredientStatus = recipe.ingredients.map(ing => {
    const isDiscovered = discovered.includes(ing.key);
    const have = getMatHave(ing.key, fm, mr);
    const enough = have >= ing.qty;
    return { ...ing, isDiscovered, have, enough };
  });
  const canCraft = ingredientStatus.every(i => i.enough);

  // Per-section crafting skill info (used in header)
  const SECTION_SKILL_KEY: Record<CraftingSection, CraftSkill> = {
    alchemy: 'alchemy', weapons: 'weapon', armor: 'armor',
    rings: 'ring', necklaces: 'necklace', talismans: 'talisman',
  };
  const _skillKey  = SECTION_SKILL_KEY[section];
  const _skills    = state.player.craftingSkills   ?? { alchemy:1, weapon:1, armor:1, ring:1, necklace:1, talisman:1 };
  const _skillXps  = state.player.craftingSkillXps ?? { alchemy:0, weapon:0, armor:0, ring:0, necklace:0, talisman:0 };
  const cLvl     = _skills[_skillKey]   ?? 1;
  const cXp      = _skillXps[_skillKey] ?? 0;
  const xpNeeded = cLvl * 50;
  const xpPct    = Math.min(100, (cXp / xpNeeded) * 100);
  const failPct    = craftFailChance(cLvl) * 100;
  const upgradePct = craftUpgradeChance(cLvl) * 100;

  return (
    <div className="flex flex-col min-h-full gap-0" style={{ background: G.sectionBg }}>

      {/* ── Command header ── */}
      <div className="flex-shrink-0" style={{ background: 'rgba(6,8,14,0.99)', borderBottom: '1px solid rgba(74,98,120,0.5)' }}>
        <div className="flex items-center gap-3 px-3 py-1.5 flex-wrap">
          <span className="text-sm font-black" style={{ color: G.accent }}>⚒ Crafting</span>
          <span className="text-sm" style={{ color: G.boneDim }}>{CRAFTING_SECTIONS.find(s => s.id === section)?.emoji ?? '⚗'} {CRAFTING_SECTIONS.find(s => s.id === section)?.label ?? ''}{' '}
            <span className="font-bold" style={{ color: G.accent }}>Lv.{cLvl}</span>
          </span>
          <span className="text-sm" style={{ color: G.boneDim }}>{failPct.toFixed(1)}% fail · {upgradePct.toFixed(2)}% bonus</span>
          <span className="ml-auto text-sm tabular-nums" style={{ color: G.boneDim }}>{Math.floor(cXp)}/{xpNeeded} XP</span>
        </div>
        <div className="h-0.5" style={{ background: 'rgba(255,255,255,0.04)' }}>
          <div className="h-full transition-all duration-500" style={{ width: `${xpPct}%`, background: 'linear-gradient(90deg, #c2410c, #fb923c)' }} />
        </div>
      </div>

      {/* ── Section nav ── */}
      <div className="flex-shrink-0" style={{ background: 'rgba(6,8,14,0.99)', borderBottom: '1px solid rgba(55,70,90,0.5)' }}>
        <div className="flex gap-1 px-3 py-2 overflow-x-auto" style={{ scrollbarWidth: 'none' }}>
          {CRAFTING_SECTIONS.map(s => {
            const active = section === s.id;
            return (
              <button
                key={s.id}
                onClick={() => setSection(s.id)}
                className="flex-shrink-0 flex items-center gap-1.5 px-3 py-1 rounded text-sm font-bold transition-all active:scale-95"
                style={active ? {
                  background: 'rgba(74,100,128,0.35)', color: G.bright, border: G.rowBdrHot,
                } : {
                  background: G.ash, color: G.boneDim, border: G.rowBdr, cursor: 'pointer',
                }}
              >
                <span style={{ fontSize: '0.9rem', lineHeight: 1 }}>{s.emoji}</span>
                <span>{s.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* ── Section content ── */}
      <div className="flex-1 overflow-y-auto p-4 flex flex-col gap-5">

        {/* ── ALCHEMY ── */}
        {section === 'alchemy' && (
          <>
            {/* Active Meadow Potion banner */}
            {potionActive && (
              <div className="rounded-xl border px-4 py-3 flex items-center gap-3"
                style={{ background: 'rgba(129,140,248,0.08)', borderColor: 'rgba(129,140,248,0.35)' }}>
                <span className="text-2xl">🧪</span>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-black uppercase tracking-wide" style={{ color: '#a78bfa' }}>Meadow Potion Active</div>
                  <div className="text-xs mt-0.5" style={{ color: G.bone }}>
                    Expires in <span className="font-bold tabular-nums" style={{ color: '#818cf8' }}>{fmtPotionCountdown(potionExpiry - now)}</span>
                    <span className="ml-2 opacity-60">· x2 drops during events</span>
                  </div>
                </div>
              </div>
            )}

            {/* XP Elixirs */}
            <XpPotionPanel dispatch={dispatch} fm={fm} mr={mr} />

            {/* Gathering Tonics */}
            <GatherPotionPanel dispatch={dispatch} fm={fm} mr={mr} />

            {/* Combat Rage Potions */}
            <CombatRagePotionPanel dispatch={dispatch} fm={fm} mr={mr} />

            {/* Combat Blitz Potions */}
            <CombatBlitzPotionPanel dispatch={dispatch} fm={fm} mr={mr} />

            {/* Gather Yield Tonics */}
            <GatherRagePotionPanel dispatch={dispatch} fm={fm} mr={mr} />

            {/* Gather Blitz Tonics */}
            <GatherBlitzPotionPanel dispatch={dispatch} fm={fm} mr={mr} />

            {/* Meadow Potions */}
            <div>
              <div className="text-[12px] font-bold uppercase tracking-widest mb-2" style={{ color: G.accent }}>🌿 Meadow Potions</div>

              <div className="mb-3">
                <label className="block text-[12px] font-bold uppercase tracking-widest mb-1.5" style={{ color: G.boneDim }}>
                  Select Potion
                </label>
                <select
                  value={selectedTier}
                  onChange={e => setSelectedTier(Number(e.target.value))}
                  className="w-full rounded-lg px-3 py-2 text-sm font-semibold appearance-none cursor-pointer focus:outline-none"
                  style={{ background: G.rowBg, color: G.bone, border: G.rowBdr }}
                >
                  {MEADOW_POTION_RECIPES.map(r => (
                    <option key={r.tier} value={r.tier}>
                      🧪 {r.label} — {r.durationLabel} Meadow Access
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl p-4 flex flex-col gap-4"
                style={{ background: G.rowBg, border: G.rowBdr }}>

                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="text-sm font-black" style={{ color: G.bright }}>{recipe.label}</div>
                    <div className="text-[13px] mt-0.5 leading-snug" style={{ color: G.boneDim }}>
                      Grants <span style={{ color: G.pos, fontWeight: 700 }}>{recipe.durationLabel}</span> of Meadow access.
                      {' '}×2 T1 base resource drops (Lumber / Ore / Stone / Fish) during 2-hour events while active.
                    </div>
                  </div>
                  <span className="text-2xl flex-shrink-0">🌿</span>
                </div>

                <div className="flex flex-col gap-2">
                  <div className="text-[12px] font-bold uppercase tracking-widest" style={{ color: G.boneDim }}>Ingredients</div>
                  {ingredientStatus.map(ing => (
                    <div key={ing.key}
                      className="flex items-center gap-3 rounded-lg px-3 py-2.5"
                      style={{
                        background: ing.enough ? 'rgba(122,184,160,0.07)' : 'rgba(184,122,122,0.07)',
                        border: `1px solid ${ing.enough ? 'rgba(122,184,160,0.25)' : 'rgba(184,122,122,0.25)'}`,
                      }}>
                      <span className="text-xl flex-shrink-0">{ing.emoji}</span>
                      <div className="flex-1 min-w-0">
                        <div className="text-xs font-bold leading-tight" style={{ color: G.bone }}>{ing.label}</div>
                        <div className="text-[12px] mt-0.5 tabular-nums" style={{ color: ing.enough ? G.pos : G.neg }}>
                          {ing.enough ? '✓' : '✗'} {fmtN(ing.have)} / {ing.qty} needed
                        </div>
                      </div>
                      <span className="text-[12px] font-bold flex-shrink-0" style={{ color: ing.enough ? G.pos : G.neg }}>×{ing.qty}</span>
                    </div>
                  ))}
                </div>

                <button
                  disabled={!canCraft}
                  onClick={() => dispatch({ type: 'CRAFT_MEADOW_POTION', payload: { tier: recipe.tier } })}
                  className="w-full rounded-xl py-3 text-sm font-black uppercase tracking-widest transition-all duration-150 active:scale-95"
                  style={canCraft ? {
                    background: 'linear-gradient(135deg, rgba(74,98,120,0.85), rgba(55,75,100,0.9))', color: G.bright,
                    boxShadow: `0 0 14px rgba(74,100,128,0.3)`, cursor: 'pointer', border: G.rowBdrHot,
                  } : {
                    background: G.ashDim, color: G.boneDim, cursor: 'not-allowed', border: G.rowBdr,
                  }}>
                  {canCraft ? '⚗ Craft → Inventory' : '⚗ Missing Ingredients'}
                </button>

                <p className="text-[12px] text-center leading-relaxed" style={{ color: G.boneDim }}>
                  {canCraft
                    ? 'Crafted potions are stored in your Inventorium — use or sell from there'
                    : `T${recipe.tier} ingredients drop from T${recipe.tier} enemies — Goblin Blood from Goblins · Demon Blood from Demon Realm · Oculus from Eclipse Golem (Zone 10, 1%)`}
                </p>
              </div>
            </div>
          </>
        )}

        {/* ── GEAR SECTIONS ── */}
        {section !== 'alchemy' && (() => {
          const gearDef = GEAR_SECTION_MAP[section];
          if (!gearDef) return null;
          const initialTypeId = navTarget?.slot === gearDef.slot ? navTarget.typeId : undefined;
          return (
            <GearCraftingPane key={gearDef.id} slot={gearDef.slot} typeDefs={gearDef.typeDefs} initialTypeId={initialTypeId} />
          );
        })()}

      </div>
    </div>
  );
}
