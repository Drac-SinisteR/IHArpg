import React, { createContext, useContext, useReducer, useCallback, useRef, useEffect, useState } from 'react';
import { wSetTimeout, wClearTimer } from '@/lib/workerTimer';
import type { GameState, GameAction, PlayerStats, WeaponTier, ArmorTier, AccessoryTier, DropLogEntry, CraftedBagItem, GatheringBagItem, CraftLogEntry, CraftSkill, CraftingSkills, GatheringGearSlot } from './types';
import { spawnEnemy, spawnEnemyByName, spawnPitEnemy, WEAPONS, ARMORS, ACCESSORIES, POTION_COST, ZONES, RARITY_TIERS, getPotionTier, POTION_TIERS, getPotionCount, ENEMY_REWARD_BONUS, getZoneName, PORTAL_COSTS, ZONE_NODE_TYPES, FIELD_NODE_TIERS, GATHER_NODE_INFO, FIELD_NODE_DROPS, rollFieldNodeTier, rollFieldDrop, FIELD_DROP_BY_KEY, RARE_DROP_XP_BONUS, ZONE_TOWER_UPGRADES, GOBLIN_BASE_LEVELS, GOBLIN_BLOOD_BY_TIER, GOBLIN_BLOOD_BY_KEY, DEMON_BASE_LEVELS, DEMON_BLOOD_BY_TIER, DEMON_BLOOD_BY_KEY, ECLIPSE_GOLEM_BASE_LEVELS, OCULUS_BY_TIER, OCULUS_BY_KEY, MEADOW_POTION_RECIPES, MEADOW_POTION_ITEM_BY_KEY } from './data';
import { getZoneDropTable, MATERIAL_BY_ID, getGearDef, XP_POTION_BY_KEY, GATHER_POTION_BY_KEY, COMBAT_RAGE_POTION_BY_KEY, COMBAT_BLITZ_POTION_BY_KEY, GATHER_RAGE_POTION_BY_KEY, GATHER_BLITZ_POTION_BY_KEY, parseGearItemKey, craftFailChance, craftUpgradeChance, gearGoldValue } from './craftingData';
import { GATHERING_GEAR, GATHERING_GEAR_BY_ID, computeGatheringBonuses, gatherGearItemKey, parseGatherGearKey, rollRandomGatheringGear } from './gatheringGearData';
import { isMeadowWindowActive } from '@/lib/meadowWindowUtils';
import { calculateDamage, calculateXpGain, calculateGoldGain, applyLevelUp, xpToNextLevel, getTotalAttack, getTotalDefense } from './engine';
import { getNewlyEarnedTitles, getBondHours, TITLES } from './titles';
import { isEventActive, EVENT_XP_MULTIPLIER, EVENT_GOLD_MULTIPLIER } from '@/lib/eventUtils';

// Maps base resource item keys to their meadowResources field names.
// rough_lumber/iron_chunk/common_stone/river_fish are stored in state.meadowResources,
// NOT in state.fieldMaterials — route upgrade cost checks/deductions accordingly.
const BASE_RES_TO_MEADOW: Record<string, 'forest'|'mountain'|'quarry'|'fishing'> = {
  rough_lumber: 'forest', iron_chunk: 'mountain', common_stone: 'quarry', river_fish: 'fishing',
};
type MeadowRes = { forest: number; mountain: number; quarry: number; fishing: number };
/**
 * Deduct crafting ingredients from the correct pool.
 * Base resources (rough_lumber etc.) live in meadowResources; everything else in fieldMaterials.
 * Returns false if any ingredient is insufficient — call before mutating state.
 */
function deductIngredients(
  recipe: Array<{ materialId: string; qty: number }>,
  fm: Record<string, number>,
  mr: MeadowRes,
): boolean {
  for (const ing of recipe) {
    const mk = BASE_RES_TO_MEADOW[ing.materialId];
    const have = mk ? (fm[ing.materialId] ?? 0) + mr[mk] : (fm[ing.materialId] ?? 0);
    if (have < ing.qty) return false;
  }
  for (const ing of recipe) {
    const mk = BASE_RES_TO_MEADOW[ing.materialId];
    if (mk) {
      const fromFm = Math.min(fm[ing.materialId] ?? 0, ing.qty);
      fm[ing.materialId] = (fm[ing.materialId] ?? 0) - fromFm;
      mr[mk] -= (ing.qty - fromFm);
    } else {
      fm[ing.materialId] = (fm[ing.materialId] ?? 0) - ing.qty;
    }
  }
  return true;
}
import type { TitleBonus } from './titles';
import { notifyLocalSaved, notifyCloudSaved, notifyCloudSaveStart, notifyCloudSaveFailed } from '@/lib/cloudSaveSignal';

// ── Cloud-load settle flag ────────────────────────────────────────────────────
// Set to true once the initial GET /api/save fetch has resolved (success or
// failure). All outbound POST /api/save calls are suppressed until this flag
// is set so a fresh-device login can't race the cloud-load fetch and overwrite
// an existing high-level save with the initial level-1 state.
let cloudLoadSettled = false;
export function markCloudLoadSettled(): void { cloudLoadSettled = true; }
import { usePlayerBoost, type PlayerBoostState } from '@/hooks/usePlayerBoost';
import { useOmegaBoost, type OmegaBoostState, EMPTY_OMEGA_BOOST } from '@/hooks/useOmegaBoost';
import { useGatherEvent, EMPTY_GATHER_EVENT, type GatherEventState } from '@/hooks/useGatherEvent';

// ── Craft-skill helpers ──────────────────────────────────────────────────────
const DEFAULT_CRAFT_SKILLS: CraftingSkills = { alchemy:1, weapon:1, armor:1, ring:1, necklace:1, talisman:1 };
const DEFAULT_CRAFT_XPS:    CraftingSkills = { alchemy:0, weapon:0, armor:0, ring:0, necklace:0, talisman:0 };

function applyCraftSkillXp(
  player: PlayerStats,
  skill: CraftSkill,
  xpGain: number,
): { player: PlayerStats; leveled: boolean; newLevel: number } {
  const skills = { ...(player.craftingSkills ?? DEFAULT_CRAFT_SKILLS) };
  const xps    = { ...(player.craftingSkillXps ?? DEFAULT_CRAFT_XPS) };
  let lvl = skills[skill] ?? 1;
  let xp  = (xps[skill] ?? 0) + xpGain;
  let leveled = false;
  let xpNeeded = lvl * 50;
  while (xp >= xpNeeded) {
    xp      -= xpNeeded;
    lvl++;
    xpNeeded = lvl * 50;
    leveled  = true;
  }
  skills[skill] = lvl;
  xps[skill]    = xp;
  return { player: { ...player, craftingSkills: skills, craftingSkillXps: xps }, leveled, newLevel: lvl };
}

function capSkillLabel(skill: CraftSkill): string {
  return skill.charAt(0).toUpperCase() + skill.slice(1);
}

// Per-user localStorage keys — updated before any read/write so each
// Clerk account is fully isolated on the same device.
let SAVE_KEY      = 'dungeon-quest-save';
let HERO_IMAGE_KEY = 'dq-hero-image';

function setSaveKeysForUser(userId: string) {
  SAVE_KEY       = `dungeon-quest-save-${userId}`;
  HERO_IMAGE_KEY = `dq-hero-image-${userId}`;
}

function createInitialPlayer(): PlayerStats {
  return {
    name: 'Hero',
    level: 1,
    xp: 0,
    xpToNext: xpToNextLevel(1),
    hp: 250,
    maxHp: 250,
    baseAttack: 5,
    baseDefense: 2,
    agility: 3,
    dodge: 0.03,
    critChance: 0.05,
    critDamage: 1.5,
    multiHitPct: 0,
    gold: 0,
    potions: 1,
    midPotions: 0,
    largePotions: 0,
    superPotions: 0,
    equipment: { weaponTier: 0, armorTier: 0, accessoryTier: 0 },
    totalKills: 0,
    craftingXp: 0,
    craftingLevel: 1,
    craftingSkills:   { ...DEFAULT_CRAFT_SKILLS },
    craftingSkillXps: { ...DEFAULT_CRAFT_XPS },
    enchanterLevel: 1,
    enchanterXp: 0,
  };
}

const ATK_BONUS_DURATION = 60_000;

function createInitialState(): GameState {
  const player = createInitialPlayer();
  const zone = { zoneId: 0, killsInZone: 0 };
  const enemy = spawnEnemy(0, 0);
  return {
    player,
    enemy,
    zone,
    phase: 'idle',
    combatLog: [
      { id: 0, text: 'You enter the Enchanted Forest...', type: 'system' },
      { id: 1, text: `A wild ${enemy.name} (Lv.${enemy.level}) appears!`, type: 'system' },
    ],
    floatingNumbers: [],
    logIdCounter: 2,
    floatIdCounter: 0,
    justLeveledUp: false,
    newLevel: 1,
    enemyKillCounts: {},
    rarityKillCounts: {},
    tierKillCounts: [],
    gatherActionCounts: { forest: 0, mountain: 0, quarry: 0, fishing: 0 },
    deathLog: [],
    dropLog: [],
    maxZoneReached: 0,
    recordKillsInZone: 0,
    recordKillsZoneId: 0,
    zoneBossKillCount: {},
    lockedZoneId: null,
    targetEnemyName: null,
    atkBonusExpiry: Date.now() + ATK_BONUS_DURATION,
    playerJustCritted: false,
    totalDeaths: 0,
    souls: 0,
    pitUsesToday: 0,
    pitLastResetDate: '',
    pitBestWave: 0,
    pitMode: false,
    pitWave: 0,
    pitSoulsThisRun: 0,
    pitMaxDamage: 0,
    pitRunHistory: [],
    masteryShields: {},
    masteryMarksAvailable: 0,
    masteryMarkPools: {},
    masteryMarkAllocations: {},
    masteryShieldCount: 0,
    pitCrystals: 0,
    zerkExpiry: null,
    rageLevel: 1,
    rageExpiry: null,
    ironskinLevel: 1,
    ironskinExpiry: null,
    burstLevel: 1,
    burstExpiry: null,
    overflowExpiry: null,
    exhaustionExpiry: null,
    overflowLevel: 1,
    overflowXp: 0,
    overflowTotalActivations: 0,
    selectedPotionTier: 0,
    pitCrystalBuysToday: 0,
    pitCrystalResetDate: '',
    zerkBuysToday: 0,
    zerkResetDate: '',
    totalTimePlayed: 0,
    earnedTitles: [],
    equippedTitleId: null,
    displayTitleId: null,
    titleBondingSeconds: {},
    bondedTitles: [],
    titleGoldMult: 0,
    titleXpMult: 0,
    titleGatherXpBonus: 0,
    titleGatherYieldBonus: 0,
    zoneBossKilled: {},
    skyFortressLevel: 0,
    skyFortressMaterials: 0,
    meadowNodeLevel:  { forest: 1, mountain: 1, quarry: 1, fishing: 1 },
    meadowNodeXp:     { forest: 0, mountain: 0, quarry: 0, fishing: 0 },
    meadowResources:  { forest: 0, mountain: 0, quarry: 0, fishing: 0 },
    meadowActiveNode: null,
    meadowGatherStart: null,
    meadowGatherCount: 0,
    portalsBuilt: {},
    fieldMaterials: {},
    fieldNodes: [],
    discoveredMaterials: [],
    zoneUpgrades: {},
    rareDropToast: null,
    gems: 0,
    gemBonuses: {},
    craftedEquipment: {},
    craftedBag: [],
    craftLog: [],
    craftedTierCounts: {},
    enchantResultToast: null,
    enchantModal: null,
    enchantLog: [],
    savedAt: 0,
    combatXpPotionExpiry: null,
    combatXpPotionMult: 1,
    gatherPotionMult: 1,
    gatherPotionTicksLeft: 0,
    combatRagePotionExpiry: null,
    combatRagePotionMult: 1,
    combatBlitzPotionExpiry: null,
    combatBlitzPotionHits: 0,
    gatherRagePotionMult: 1,
    gatherRagePotionTicksLeft: 0,
    gatherBlitzPotionRolls: 0,
    gatherBlitzPotionTicksLeft: 0,
    gatheringBag: [],
    gatheringEquipment: {},
  };
}

const TRANSIENT_PHASES = new Set(['player-attacking', 'enemy-attacking', 'enemy-dead']);

/**
 * migrateSave — applies all field defaults, format migrations, and transient-state
 * resets to any GameState object (whether from localStorage or the server).
 * Mutates and returns the passed-in object; always call on a freshly parsed/spread copy.
 */
function migrateSave(saved: GameState): GameState {
  if (!saved.player.equipment.accessoryTier) saved.player.equipment.accessoryTier = 0;
  if (saved.maxZoneReached == null) saved.maxZoneReached = saved.zone.zoneId;
  if (saved.recordKillsInZone == null) saved.recordKillsInZone = 0;
  if (saved.recordKillsZoneId == null) saved.recordKillsZoneId = saved.maxZoneReached ?? 0;
  if (!saved.zoneBossKillCount) saved.zoneBossKillCount = {};
  if (saved.lockedZoneId === undefined) saved.lockedZoneId = null;
  if (saved.targetEnemyName === undefined) saved.targetEnemyName = null;
  if (!saved.enemyKillCounts) saved.enemyKillCounts = {};
  if (!saved.rarityKillCounts) saved.rarityKillCounts = {};
  if (!saved.tierKillCounts) saved.tierKillCounts = [];
  if (!saved.gatherActionCounts) saved.gatherActionCounts = { forest: 0, mountain: 0, quarry: 0, fishing: 0 };
  if (!saved.deathLog) saved.deathLog = [];
  if (!saved.dropLog)  saved.dropLog  = [];
  // Reset transient combat phase + restore dead enemy HP
  if (TRANSIENT_PHASES.has(saved.phase)) {
    saved.phase = 'idle';
    if (saved.enemy && saved.enemy.hp <= 0) saved.enemy = { ...saved.enemy, hp: saved.enemy.maxHp };
  }
  if (saved.player.agility    == null) saved.player.agility    = 3;
  if (saved.player.dodge      == null) saved.player.dodge      = 0.03;
  if (saved.player.critChance  == null) saved.player.critChance  = 0.05;
  if (saved.player.critDamage  == null) saved.player.critDamage  = 1.5;
  if (saved.player.multiHitPct == null) saved.player.multiHitPct = 0;
  if (saved.playerJustCritted  == null) saved.playerJustCritted = false;
  if (saved.totalDeaths    == null) saved.totalDeaths    = saved.deathLog?.length ?? 0;
  if (saved.souls          == null) saved.souls          = 0;
  // One-time grant: ensure Exemplar starts with at least 5000 souls
  if (saved.player?.name === 'Exemplar' && saved.souls < 5000) saved.souls = 5000;
  if (saved.pitUsesToday   == null) saved.pitUsesToday   = 0;
  if (!saved.pitLastResetDate)      saved.pitLastResetDate = '';
  if (saved.pitBestWave    == null) saved.pitBestWave    = 0;
  if (saved.pitMode        == null) saved.pitMode        = false;
  if (saved.pitWave        == null) saved.pitWave        = 0;
  if (saved.pitSoulsThisRun == null) saved.pitSoulsThisRun = 0;
  if (saved.pitMaxDamage  == null) saved.pitMaxDamage  = 0;
  if (!saved.pitRunHistory)        saved.pitRunHistory  = [];
  if (!saved.masteryShields)       saved.masteryShields = {};
  if (saved.masteryMarksAvailable == null) saved.masteryMarksAvailable = 0;
  if (!saved.masteryMarkPools) saved.masteryMarkPools = {};
  // Migrate: if masteryMarkAllocations is the old global shape {xp,gold,hp,shield}, reset to per-enemy {}
  if (saved.masteryMarkAllocations && !Array.isArray(saved.masteryMarkAllocations)) {
    const first = Object.values(saved.masteryMarkAllocations)[0];
    if (typeof first === 'number') saved.masteryMarkAllocations = {}; // old global shape
  }
  if (!saved.masteryMarkAllocations) saved.masteryMarkAllocations = {};
  // Recompute pools from kill counts so existing hunters get marks they already earned
  {
    const kills: Record<string, number> = saved.enemyKillCounts ?? {};
    const allocs: Record<string, { xp: number; gold: number; hp: number; shield: number }> = saved.masteryMarkAllocations;
    for (const [name, k] of Object.entries(kills)) {
      const earned = Math.floor((k as number) / 50_000);
      if (earned <= 0) continue;
      const a = allocs[name] ?? { xp: 0, gold: 0, hp: 0, shield: 0 };
      const spent = (a.xp ?? 0) + (a.gold ?? 0) + (a.hp ?? 0) + (a.shield ?? 0);
      const available = Math.max(0, earned - spent);
      saved.masteryMarkPools[name] = available;
    }
  }
  if (saved.masteryShieldCount == null) saved.masteryShieldCount = 0;
  if (saved.pitCrystals == null)   saved.pitCrystals    = 0;
  if (saved.zerkExpiry === undefined) saved.zerkExpiry  = null;
  if (saved.rageLevel  == null)       saved.rageLevel   = 1;
  // Preserve active skill expiries; null out ones that have already elapsed.
  { const _now = Date.now();
    saved.rageExpiry       = (saved.rageExpiry       && saved.rageExpiry       > _now) ? saved.rageExpiry       : null;
    saved.ironskinExpiry   = (saved.ironskinExpiry   && saved.ironskinExpiry   > _now) ? saved.ironskinExpiry   : null;
    saved.burstExpiry      = (saved.burstExpiry      && saved.burstExpiry      > _now) ? saved.burstExpiry      : null;
    saved.overflowExpiry   = (saved.overflowExpiry   && saved.overflowExpiry   > _now) ? saved.overflowExpiry   : null;
    saved.exhaustionExpiry = (saved.exhaustionExpiry && saved.exhaustionExpiry > _now) ? saved.exhaustionExpiry : null;
  }
  if (saved.ironskinLevel == null)    saved.ironskinLevel = 1;
  if (saved.burstLevel == null)       saved.burstLevel = 1;
  if (saved.overflowLevel == null)            saved.overflowLevel = 1;
  if (saved.overflowXp == null)               saved.overflowXp = 0;
  if (saved.overflowTotalActivations == null) saved.overflowTotalActivations = 0;
  if (saved.selectedPotionTier == null) saved.selectedPotionTier = 0;
  if (saved.autoPotionEnabled   == null) saved.autoPotionEnabled   = false;
  if (saved.autoPotionOrder     == null) saved.autoPotionOrder     = 'highest';
  if (saved.autoPotionThreshold == null) saved.autoPotionThreshold = 60;
  if (saved.totalTimePlayed == null) saved.totalTimePlayed = 0;
  if (!saved.earnedTitles)              saved.earnedTitles = [];
  if (saved.equippedTitleId === undefined) saved.equippedTitleId = null;
  if (saved.displayTitleId  === undefined) saved.displayTitleId  = null;
  if (!saved.titleBondingSeconds)       saved.titleBondingSeconds = {};
  if (!saved.bondedTitles)              saved.bondedTitles = [];
  if (saved.titleGoldMult      == null) saved.titleGoldMult      = 0;
  if (saved.titleXpMult        == null) saved.titleXpMult        = 0;
  if (saved.titleGatherXpBonus    == null) saved.titleGatherXpBonus    = 0;
  if (saved.titleGatherYieldBonus == null) saved.titleGatherYieldBonus = 0;
  if (!saved.zoneBossKilled)            saved.zoneBossKilled = {};
  if (saved.pitCrystalBuysToday == null) saved.pitCrystalBuysToday = 0;
  if (!saved.pitCrystalResetDate)        saved.pitCrystalResetDate = '';
  if (saved.zerkBuysToday == null)       saved.zerkBuysToday = 0;
  if (!saved.zerkResetDate)              saved.zerkResetDate = '';
  if (saved.skyFortressLevel == null)    saved.skyFortressLevel = 0;
  if (saved.skyFortressMaterials == null) saved.skyFortressMaterials = 0;
  if (!saved.meadowNodeLevel)    saved.meadowNodeLevel    = { forest: 1, mountain: 1, quarry: 1, fishing: 1 };
  if (!saved.meadowNodeXp)       saved.meadowNodeXp       = { forest: 0, mountain: 0, quarry: 0, fishing: 0 };
  if (!saved.meadowResources)    saved.meadowResources    = { forest: 0, mountain: 0, quarry: 0, fishing: 0 };
  if (saved.meadowActiveNode === undefined) saved.meadowActiveNode = null;
  if (saved.meadowGatherStart === undefined) saved.meadowGatherStart = null;
  if (saved.meadowGatherCount == null) saved.meadowGatherCount = 0;
  if (!saved.fieldMaterials) saved.fieldMaterials = {};
  if (!saved.discoveredMaterials) saved.discoveredMaterials = [];
  // Migration: T1 base resources were previously double-written to both fieldMaterials and
  // meadowResources. Drain any accumulated fieldMaterials amounts into meadowResources
  // and zero them out so the sidebar/market/inventorium no longer double-count.
  {
    const BASE_RES_KEYS: Record<string, 'forest'|'mountain'|'quarry'|'fishing'> = {
      rough_lumber: 'forest', iron_chunk: 'mountain', common_stone: 'quarry', river_fish: 'fishing',
    };
    if (!saved.meadowResources) saved.meadowResources = { forest: 0, mountain: 0, quarry: 0, fishing: 0 };
    for (const [fmKey, meadowKey] of Object.entries(BASE_RES_KEYS)) {
      const fmAmt = (saved.fieldMaterials[fmKey] as number) ?? 0;
      if (fmAmt > 0) {
        saved.meadowResources[meadowKey] = (saved.meadowResources[meadowKey] ?? 0) + fmAmt;
        saved.fieldMaterials[fmKey] = 0;
      }
    }
  }
  // Reconcile: any item that exists in fieldMaterials (qty > 0) is considered discovered.
  for (const [key, qty] of Object.entries(saved.fieldMaterials)) {
    if ((qty as number) > 0 && !saved.discoveredMaterials.includes(key)) {
      saved.discoveredMaterials.push(key);
    }
  }
  if (saved.meadowPotionExpiry === undefined) saved.meadowPotionExpiry = null;
  if (saved.player.craftingXp    == null) saved.player.craftingXp    = 0;
  if (saved.player.craftingLevel == null) saved.player.craftingLevel = 1;
  // Migrate to per-skill crafting levels (keep old craftingLevel as alchemy seed)
  if (!saved.player.craftingSkills) {
    const oldLvl = saved.player.craftingLevel ?? 1;
    const oldXp  = saved.player.craftingXp    ?? 0;
    saved.player.craftingSkills   = { alchemy: oldLvl, weapon: 1, armor: 1, ring: 1, necklace: 1, talisman: 1 };
    saved.player.craftingSkillXps = { alchemy: oldXp,  weapon: 0, armor: 0, ring: 0, necklace: 0, talisman: 0 };
  }
  if (!saved.player.craftingSkillXps) {
    saved.player.craftingSkillXps = { ...DEFAULT_CRAFT_XPS };
  }
  // Never persist any toast or transient UI state across sessions
  saved.rareDropToast      = null;
  // NOTE: giftToast is deliberately NOT reset here — offline gift delivery
  // stamps it into the server save so the player sees it on next login.
  saved.gemDropToast       = false;
  saved.craftFailToast     = null;
  saved.enchantResultToast = null;
  saved.enchantModal       = null;
  saved.gatherLevelUpToast = null;
  saved.lastCombatDrop     = null;
  if (saved.gems       == null) saved.gems       = 0;
  if (saved.boundGems  == null) saved.boundGems  = 0;
  if (!saved.gemBonuses)        saved.gemBonuses = {};
  if (!saved.craftedEquipment)             saved.craftedEquipment = {};
  if (!saved.craftedBag)                   saved.craftedBag = [];
  if (!saved.craftLog)                     saved.craftLog = [];
  if (!saved.craftedTierCounts)            saved.craftedTierCounts = {};
  if (!saved.enchantLog) saved.enchantLog = [];
  if (saved.player.enchanterLevel == null) saved.player.enchanterLevel = 1;
  if (saved.player.enchanterXp    == null) saved.player.enchanterXp    = 0;
  // Migrate: add plusLevel: 0 to existing bag items that lack it
  saved.craftedBag = saved.craftedBag.map((b: any) => b.plusLevel != null ? b : { ...b, plusLevel: 0 });
  // Migrate: add plusLevel: 0 to equipped items that lack it
  for (const slot of Object.keys(saved.craftedEquipment)) {
    const eq = (saved.craftedEquipment as any)[slot];
    if (eq && eq.plusLevel == null) (saved.craftedEquipment as any)[slot] = { ...eq, plusLevel: 0 };
  }
  if (saved.savedAt == null)               saved.savedAt = 0;
  if (saved.combatXpPotionExpiry === undefined) saved.combatXpPotionExpiry = null;
  if (saved.combatXpPotionMult   == null)  saved.combatXpPotionMult  = 1;
  if (saved.gatherPotionMult     == null)  saved.gatherPotionMult    = 1;
  if (saved.gatherPotionTicksLeft == null) saved.gatherPotionTicksLeft = 0;
  if (saved.combatRagePotionMult  == null) saved.combatRagePotionMult  = 1;
  if (saved.combatBlitzPotionHits == null) saved.combatBlitzPotionHits = 0;
  if (saved.gatherRagePotionMult  == null) saved.gatherRagePotionMult  = 1;
  if (saved.gatherRagePotionTicksLeft == null) saved.gatherRagePotionTicksLeft = 0;
  if (saved.gatherBlitzPotionRolls == null) saved.gatherBlitzPotionRolls = 0;
  if (saved.gatherBlitzPotionTicksLeft == null) saved.gatherBlitzPotionTicksLeft = 0;
  if (!saved.gatheringBag) saved.gatheringBag = [];
  // Migrate: add plusLevel:0 to old GatheringBagItem entries that lack it
  saved.gatheringBag = (saved.gatheringBag as any[]).map((b: any) =>
    b.plusLevel != null ? b : { ...b, plusLevel: 0 }
  );
  if (!saved.gatheringEquipment) saved.gatheringEquipment = {};
  if (!saved.gearSets || saved.gearSets.length < 4)
    saved.gearSets = [
      ...(saved.gearSets ?? []),
      ...Array(4 - Math.min(4, (saved.gearSets ?? []).length)).fill(null),
    ];
  // Migrate: old gatheringEquipment stored plain id strings; new format stores { id, plusLevel }
  {
    const oldEq = saved.gatheringEquipment as Record<string, any>;
    for (const slot of Object.keys(oldEq)) {
      if (typeof oldEq[slot] === 'string') {
        oldEq[slot] = { id: oldEq[slot], plusLevel: 0 };
      }
    }
  }
  // Never persist time-limited combat potion expiries across sessions
  saved.combatXpPotionExpiry    = null;
  saved.combatRagePotionExpiry  = null;
  saved.combatBlitzPotionExpiry = null;
  if (saved.foundationStones     == null) saved.foundationStones     = 0;
  if (saved.foundationStonesBought == null) saved.foundationStonesBought = 0;
  if (!saved.portalsBuilt) saved.portalsBuilt = {};
  if (!saved.zoneUpgrades) saved.zoneUpgrades = {};
  // Migrate from old single fieldNode → fieldNodes array
  if (!saved.fieldNodes) {
    saved.fieldNodes = (saved as any).fieldNode && Date.now() < (saved as any).fieldNode.expiresAt
      ? [{ ...(saved as any).fieldNode, id: 'migrated-' + Date.now().toString(36), active: false }]
      : [];
  } else {
    saved.fieldNodes = saved.fieldNodes.filter((n: any) => Date.now() < n.expiresAt);
  }
  (saved as any).fieldNode = undefined;
  // One-time migration: retroactively apply the extra ×2 for titles bonded before the ×3 change
  if (!saved.titleBonusTripled) {
    for (const titleId of (saved.bondedTitles ?? [])) {
      const title = TITLES.find(t => t.id === titleId);
      if (!title) continue;
      const b = title.bonus;
      if (b.attack)     saved.player.baseAttack  = (saved.player.baseAttack  ?? 0) + b.attack * 2;
      if (b.defense)    saved.player.baseDefense = (saved.player.baseDefense ?? 0) + b.defense * 2;
      if (b.maxHp)      { saved.player.maxHp += b.maxHp * 2; saved.player.hp = Math.min(saved.player.maxHp, saved.player.hp + b.maxHp * 2); }
      if (b.critChance) saved.player.critChance  = Math.min(0.95, (saved.player.critChance ?? 0.05) + b.critChance * 2);
      if (b.critDamage) saved.player.critDamage  = (saved.player.critDamage ?? 1.5) + b.critDamage * 2;
      if (b.dodge)      saved.player.dodge       = Math.min(0.80, (saved.player.dodge ?? 0.03) + b.dodge * 2);
      if (b.agility)    saved.player.agility     = (saved.player.agility ?? 3) + b.agility * 2;
      if (b.goldMult)      saved.titleGoldMult      = (saved.titleGoldMult      ?? 0) + b.goldMult      * 2;
      if (b.xpMult)        saved.titleXpMult        = (saved.titleXpMult        ?? 0) + b.xpMult        * 2;
      if (b.gatherXpBonus) saved.titleGatherXpBonus = (saved.titleGatherXpBonus ?? 0) + b.gatherXpBonus * 2;
    }
    saved.titleBonusTripled = true;
  }
  return saved;
}

function loadSave(): GameState | null {
  try {
    const raw = localStorage.getItem(SAVE_KEY);
    if (!raw) return null;
    const saved = JSON.parse(raw) as GameState;
    // Migrate heroImage out of player object into its own localStorage key (localStorage-only step)
    const legacyPlayer = saved.player as typeof saved.player & { heroImage?: string };
    if (legacyPlayer.heroImage) {
      localStorage.setItem(HERO_IMAGE_KEY, legacyPlayer.heroImage);
      delete legacyPlayer.heroImage;
    }
    return migrateSave(saved);
  } catch {
    return null;
  }
}

function saveState(state: GameState) {
  try {
    const ts = Date.now();
    localStorage.setItem(SAVE_KEY, JSON.stringify({ ...state, savedAt: ts }));
    notifyLocalSaved(ts);
  } catch {}
}

let _giftDispatch: ((a: GameAction) => void) | null = null;

async function pushSaveToServer(state: GameState): Promise<boolean> {
  // Suppress all outbound saves until the initial cloud-load fetch has settled.
  // This prevents a fresh-device login from overwriting an existing server save
  // with the initial level-1 state before we've had a chance to fetch it.
  if (!cloudLoadSettled) {
    console.log('[SAVE GUARD] Cloud save suppressed — waiting for initial cloud load to settle.');
    return false;
  }
  notifyCloudSaveStart();
  try {
    const res = await fetch('/api/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      keepalive: true,
      body: JSON.stringify({ username: state.player.name, saveData: state }),
    });
    if (res.ok) {
      notifyCloudSaved();
      // If the server applied gifts (e.g. level/gold grants), load the updated save
      const body = await res.json().catch(() => null);
      if (body?.updatedSave && _giftDispatch) {
        // Server applied gifts — force-load so the local savedAt check cannot
        // silently discard the newly granted items/levels.
        _giftDispatch({ type: 'LOAD_SERVER_SAVE_FORCED', payload: body.updatedSave });
        // Show the player what they received (dispatched after the load so the
        // toast survives the state replacement).
        if (Array.isArray(body.giftsApplied) && body.giftsApplied.length > 0) {
          _giftDispatch({
            type: 'SHOW_GIFT_TOAST',
            payload: { items: body.giftsApplied.map((g: { item_key: string; qty: number }) => ({ key: g.item_key, qty: g.qty })) },
          });
        }
      }
      return true;
    }
    // Server refused to overwrite a higher-level save — load the server's version instead
    if (res.status === 409) {
      const body = await res.json().catch(() => null);
      if (body?.error === 'overwrite_blocked') {
        console.warn(
          `[SAVE GUARD] Server blocked overwrite (server level: ${body.serverLevel}). ` +
          'Fetching and loading the server save instead.',
        );
        fetch('/api/save', { credentials: 'include' })
          .then(r => (r.ok ? r.json() : null))
          .then((data: { saveData: GameState } | null) => {
            if (data?.saveData && _giftDispatch) {
              // Force-load the server save to escape the 409 loop.
              // The 409 fires because the server has a higher-level save than
              // the local state — LOAD_SERVER_SAVE_FORCED is correct here to
              // snap the client up to the server's authoritative level so the
              // next auto-save passes the overwrite guard.
              _giftDispatch({ type: 'LOAD_SERVER_SAVE_FORCED', payload: data.saveData });
            }
          })
          .catch(() => {});
      }
    }
    notifyCloudSaveFailed();
    return false;
  } catch {
    notifyCloudSaveFailed();
    return false;
  }
}

async function pushSnapshotToServer(state: GameState): Promise<void> {
  try {
    await fetch('/api/save/snapshot', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      keepalive: true,
      body: JSON.stringify({
        username: state.player.name,
        playerLevel: state.player.level,
        zoneId: state.zone.zoneId,
        saveData: state,
      }),
    });
  } catch {}
}

async function deleteServerSave(): Promise<void> {
  try {
    await fetch('/api/save', { method: 'DELETE', credentials: 'include' });
  } catch {}
}

function addLog(state: GameState, text: string, type: GameState['combatLog'][number]['type']): GameState {
  const id = state.logIdCounter;
  const entries = [{ id, text, type }, ...state.combatLog].slice(0, 40);
  return { ...state, combatLog: entries, logIdCounter: id + 1 };
}

function addFloat(state: GameState, value: number, isPlayer: boolean, isCrit: boolean): GameState {
  const id = state.floatIdCounter;
  const x = 30 + Math.random() * 40;
  const nums = [...state.floatingNumbers, { id, value, isPlayer, isCrit, x }].slice(-8);
  return { ...state, floatingNumbers: nums, floatIdCounter: id + 1 };
}

function addCraftLog(state: GameState, entry: Omit<CraftLogEntry, 'id' | 'ts'>): GameState {
  const newEntry: CraftLogEntry = { id: Date.now() + Math.random(), ts: Date.now(), ...entry };
  return { ...state, craftLog: [...(state.craftLog ?? []), newEntry].slice(-300) };
}

function addDrop(state: GameState, emoji: string, label: string, qty: number, source: string, rarity: string, color: string, outcome?: 'normal' | 'crit' | 'omega'): GameState {
  const entry: DropLogEntry = { id: Date.now() + Math.random(), ts: Date.now(), emoji, label, qty, source, rarity, color, ...(outcome && outcome !== 'normal' ? { outcome } : {}) };
  return { ...state, dropLog: [...(state.dropLog ?? []), entry].slice(-300) };
}

function fmtTitleBonus(b: TitleBonus): string {
  const parts: string[] = [];
  if (b.attack)     parts.push(`+${b.attack * 3} ATK`);
  if (b.defense)    parts.push(`+${b.defense * 3} DEF`);
  if (b.maxHp)      parts.push(`+${b.maxHp * 3} HP`);
  if (b.critChance) parts.push(`+${(b.critChance * 3 * 100).toFixed(3).replace(/\.?0+$/, '')}% Crit`);
  if (b.critDamage) parts.push(`+${(b.critDamage * 3 * 100).toFixed(3).replace(/\.?0+$/, '')}% Crit DMG`);
  if (b.dodge)      parts.push(`+${(b.dodge * 3 * 100).toFixed(3).replace(/\.?0+$/, '')}% Dodge`);
  if (b.goldMult)   parts.push(`+${(b.goldMult * 3 * 100).toFixed(3).replace(/\.?0+$/, '')}% Gold`);
  if (b.xpMult)     parts.push(`+${(b.xpMult * 3 * 100).toFixed(3).replace(/\.?0+$/, '')}% XP`);
  if (b.agility)            parts.push(`+${b.agility * 3} Agility`);
  if (b.gatherXpBonus)      parts.push(`+${b.gatherXpBonus * 3} Gather XP/tick`);
  if (b.gatherYieldBonus)   parts.push(`+${b.gatherYieldBonus} Base Resources/tick`);
  return parts.join(', ');
}

/** Mark new titles as earned (no stat bonuses yet — must bond first). */
function grantNewTitles(state: GameState): GameState {
  const alreadyKnown = new Set([...(state.earnedTitles ?? []), ...(state.bondedTitles ?? [])]);
  const newTitles = getNewlyEarnedTitles(state, [...alreadyKnown]);
  if (newTitles.length === 0) return state;

  let s: GameState = state;
  const earnedTitles = [...(state.earnedTitles ?? [])];

  for (const title of newTitles) {
    earnedTitles.push(title.id);
    const bondH = getBondHours(title.bonus);
    s = addLog(s, `🏆 Title Unlocked: "${title.name}"! Equip it for ${bondH}h to bond its power permanently.`, 'level-up');
  }

  return { ...s, earnedTitles };
}

/** Apply a title's bonuses permanently to stats (called when bonding completes). */
function bondTitle(state: GameState, titleId: string): GameState {
  const title = TITLES.find(t => t.id === titleId);
  if (!title) return state;

  const b = title.bonus;
  let p = { ...state.player };
  let titleGoldMult      = state.titleGoldMult      ?? 0;
  let titleXpMult        = state.titleXpMult        ?? 0;
  let titleGatherXpBonus = state.titleGatherXpBonus ?? 0;

  if (b.attack)        p.baseAttack  = (p.baseAttack  ?? 0) + b.attack * 3;
  if (b.defense)       p.baseDefense = (p.baseDefense ?? 0) + b.defense * 3;
  if (b.maxHp)         { p.maxHp += b.maxHp * 3; p.hp = Math.min(p.maxHp, p.hp + b.maxHp * 3); }
  if (b.critChance)    p.critChance  = Math.min(0.95, (p.critChance ?? 0.05) + b.critChance * 3);
  if (b.critDamage)    p.critDamage  = (p.critDamage ?? 1.5) + b.critDamage * 3;
  if (b.dodge)         p.dodge       = Math.min(0.80, (p.dodge ?? 0.03) + b.dodge * 3);
  if (b.agility)       p.agility     = (p.agility ?? 3) + b.agility * 3;
  if (b.goldMult)      titleGoldMult      += b.goldMult      * 3;
  if (b.xpMult)        titleXpMult        += b.xpMult        * 3;
  if (b.gatherXpBonus)    titleGatherXpBonus    += b.gatherXpBonus    * 3;
  // gatherYieldBonus is flat — each bonded title adds exactly +1, never tripled
  let titleGatherYieldBonus = state.titleGatherYieldBonus ?? 0;
  if (b.gatherYieldBonus) titleGatherYieldBonus += b.gatherYieldBonus;

  const earnedTitles = (state.earnedTitles ?? []).filter(id => id !== titleId);
  const bondedTitles = [...(state.bondedTitles ?? []), titleId];
  const equippedTitleId = state.equippedTitleId === titleId ? null : state.equippedTitleId;

  let s = addLog(state, `⚡ Title BONDED: "${title.name}"! ${fmtTitleBonus(b)} permanently applied!`, 'level-up');
  return { ...s, player: p, titleGoldMult, titleXpMult, titleGatherXpBonus, titleGatherYieldBonus, earnedTitles, bondedTitles, equippedTitleId };
}

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case 'PLAYER_ATTACK': {
      const { damage, newEnemyHp, isCrit, isDeflect, shieldAbsorbed, shieldRemaining } = action.payload;
      let enemy = { ...state.enemy };
      let player = { ...state.player };
      let s: GameState = { ...state };

      // ── Hardened: deflect ───────────────────────────────────────────────
      if (isDeflect) {
        s = addLog(s, `⚔️ ${enemy.name}'s Hardened Shell deflects your attack!`, 'system');
        s = addFloat(s, 0, false, false);
        return { ...s, enemy, playerJustCritted: false, phase: 'player-attacking' };
      }

      // ── Fortified Shield: update remaining shield ───────────────────────
      if (shieldRemaining !== undefined) {
        if (shieldAbsorbed && shieldAbsorbed > 0) {
          enemy = { ...enemy, shield: shieldRemaining };
          if (shieldRemaining <= 0) {
            s = addLog(s, `🛡️ ${enemy.name}'s Fortified Shield shatters!`, 'system');
          } else {
            s = addLog(s, `🛡️ Shield absorbs ${shieldAbsorbed}! (${shieldRemaining} remaining)`, 'system');
          }
        }
      }

      // ── Apply damage ────────────────────────────────────────────────────
      enemy = { ...enemy, hp: newEnemyHp };
      if (damage > 0) {
        s = addLog(s, `You strike ${enemy.name} for ${damage} damage!${isCrit ? ' [CRITICAL!]' : ''}`, 'player-hit');
        s = addFloat(s, damage, false, isCrit);
      }

      // ── Enrage: trigger at ≤50% HP ──────────────────────────────────────
      if (enemy.canEnrage && !enemy.enraged && newEnemyHp > 0 && newEnemyHp <= enemy.maxHp / 2) {
        enemy = { ...enemy, attack: Math.round(enemy.attack * 1.5), enraged: true };
        s = addLog(s, `🔥 ${enemy.name} ENRAGES! Its attack surges!`, 'system');
      }

      // ── Counterattack: bonus hit back ───────────────────────────────────
      if (enemy.counterChance && newEnemyHp > 0 && Math.random() < enemy.counterChance) {
        const counterDmg = Math.max(1, Math.round(enemy.attack * 0.6));
        player = { ...player, hp: Math.max(0, player.hp - counterDmg) };
        s = addLog(s, `⚡ ${enemy.name} COUNTERATTACKS for ${counterDmg} damage!`, 'enemy-hit');
        s = addFloat(s, counterDmg, true, false);
      }

      return { ...s, enemy, player, playerJustCritted: isCrit, phase: 'player-attacking' };
    }
    case 'ENEMY_ATTACK': {
      const { damage, newPlayerHp, isCrit, isDodge, isArmorPierce } = action.payload;
      if (isDodge) {
        return addLog({ ...state, phase: 'enemy-attacking' }, `You dodge ${state.enemy.name}'s attack!`, 'dodge');
      }
      const pitMaxDamage = state.pitMode ? Math.max(state.pitMaxDamage, damage) : state.pitMaxDamage;
      let s: GameState = { ...state, player: { ...state.player, hp: newPlayerHp }, pitMaxDamage };
      const pierceNote = isArmorPierce ? ' [ARMOR PIERCE]' : '';
      s = addLog(s, `${state.enemy.name} hits you for ${damage} damage!${isCrit ? ' [CRITICAL!]' : ''}${pierceNote}`, 'enemy-hit');
      s = addFloat(s, damage, true, isCrit);
      return { ...s, phase: 'enemy-attacking' };
    }
    case 'ENEMY_DIED': {
      // Apply per-enemy mastery mark XP/gold multipliers + zone tower upgrades
      const enemyAlloc = state.masteryMarkAllocations?.[state.enemy.name];
      const xpMult     = 1 + 0.01 * (enemyAlloc?.xp   ?? 0);
      const goldMult   = 1 + 0.01 * (enemyAlloc?.gold ?? 0);
      const _zoneUpg   = (state.zoneUpgrades ?? {})[state.zone.zoneId] ?? {};
      const insightLv  = _zoneUpg['insight']   ?? 0;
      const plunderLv  = _zoneUpg['plunder']   ?? 0;
      const dropPctLv  = _zoneUpg['drop_pct']  ?? 0;
      const dropPctMult = 1 + 0.002 * dropPctLv;          // +0.2% per level to all drop amounts
      const xpGain     = action.payload.xpGain   * xpMult   * (1 + 0.01 * insightLv)  * dropPctMult;
      const goldGain   = action.payload.goldGain * goldMult * (1 + 0.01 * plunderLv) * dropPctMult;
      let p = { ...state.player };
      p.xp += xpGain;
      p.gold += goldGain;
      p.totalKills += 1;

      // Post-battle heal: 1–30% of max HP
      const healPct = 0.01 + Math.random() * 0.29;
      const healAmt = Math.max(1, p.maxHp * healPct);
      const actualHeal = Math.min(healAmt, p.maxHp - p.hp);
      if (actualHeal > 0) p.hp = Math.min(p.maxHp, p.hp + healAmt);

      const prevCounts = state.enemyKillCounts ?? {};
      const oldKills = prevCounts[state.enemy.name] ?? 0;
      const newKills = oldKills + 1;
      const enemyKillCounts = { ...prevCounts, [state.enemy.name]: newKills };

      const gemDropMult = 1 + 0.01 * Math.floor((state.gemBonuses?.drop_chance ?? 0) / 10);
      const potionDrop = Math.random() < Math.min(1, (1 / 120) * gemDropMult) && Math.random() < 0.5;
      if (potionDrop) p.potions += 1;

      let s: GameState = addLog(state, `${state.enemy.name} is defeated! +${xpGain.toFixed(3).replace(/\.?0+$/, '')} XP, +${goldGain.toFixed(3).replace(/\.?0+$/, '')} gold.`, 'enemy-death');
      if (actualHeal > 0) s = addLog(s, `💚 You recover ${actualHeal.toFixed(3).replace(/\.?0+$/, '')} HP after battle!`, 'heal');
      if (potionDrop) { s = addLog(s, `🧪 A potion dropped!`, 'heal'); s = addDrop(s, '🧪', 'Potion', 1, state.enemy.name, 'common', '#6ee7b7'); }

      // Mastery marks: grant 1 per-enemy mark per 50,000 kills — spend on that enemy only
      const marksGranted = Math.floor(newKills / 50_000) - Math.floor(oldKills / 50_000);
      const masteryShields = state.masteryShields ?? {};
      const prevPools = state.masteryMarkPools ?? {};
      const masteryMarkPools = marksGranted > 0
        ? { ...prevPools, [state.enemy.name]: (prevPools[state.enemy.name] ?? 0) + marksGranted }
        : prevPools;
      if (marksGranted > 0) {
        const nowAvail = masteryMarkPools[state.enemy.name];
        s = addLog(s, `⚜ MASTERY MARK earned! (${Math.floor(newKills / 50_000)}× ${state.enemy.name}) — ${nowAvail} mark${nowAvail !== 1 ? 's' : ''} to spend on this enemy in Status tab`, 'level-up');
      }

      const prevRarity = state.rarityKillCounts ?? {};
      let rarityKillCounts = prevRarity;
      if (state.enemy.rarityTier !== undefined) {
        const tier = state.enemy.rarityTier;
        const byEnemy = prevRarity[state.enemy.name] ?? {};
        rarityKillCounts = {
          ...prevRarity,
          [state.enemy.name]: { ...byEnemy, [tier]: (byEnemy[tier] ?? 0) + 1 },
        };
      }
      const levelResult = applyLevelUp(p);
      p = levelResult.player;
      let justLeveledUp = false;
      let newLevel = state.player.level;
      if (levelResult.leveled) {
        justLeveledUp = true;
        newLevel = levelResult.newLevel;
        s = addLog(s, `LEVEL UP! You reached level ${newLevel}! Stats increased!`, 'level-up');
      }
      // Skystone Fragments: 1% drop from any normal enemy in Zone 11+
      let skyFortressMaterials = state.skyFortressMaterials ?? 0;
      if (state.zone.zoneId >= 11 && !state.enemy.isBoss && Math.random() < 0.0025) {
        skyFortressMaterials += 1;
        s = addLog(s, `🪨 Skystone Fragment found! (${skyFortressMaterials} total)`, 'system');
        s = addDrop(s, '🪨', 'Skystone Fragment', 1, state.enemy.name, 'uncommon', '#818cf8');
      }

      // Material drop: non-normal rarity enemies have a 10% chance to drop 1–5 of a random resource
      let meadowResources = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };
      const dropRateLv = _zoneUpg['drop_rate'] ?? 0;
      if (state.enemy.rarityTier !== undefined && !state.enemy.isBoss && Math.random() < (0.0125 + 0.0013 * dropRateLv)) {
        const resList = ['forest', 'mountain', 'quarry', 'fishing'] as const;
        const resEmojis = { forest: '🌲', mountain: '⛰️', quarry: '🪨', fishing: '🐟' } as const;
        const resLabels = { forest: 'Lumber', mountain: 'Ore', quarry: 'Stone', fishing: 'Fish' } as const;
        const picked = resList[Math.floor(Math.random() * resList.length)];
        const amount = Math.max(1, Math.round((1 + Math.floor(Math.random() * 5)) * dropPctMult));
        meadowResources = { ...meadowResources, [picked]: meadowResources[picked] + amount };
        const tierName = RARITY_TIERS[state.enemy.rarityTier].name;
        s = addLog(s, `${resEmojis[picked]} ${tierName} enemy dropped ${amount} ${resLabels[picked]}!`, 'system');
        s = addDrop(s, resEmojis[picked], resLabels[picked], amount, state.enemy.name, 'common', '#94a3b8');
      }

      // Soul drop: non-common (rarityTier defined) enemies have a 20% chance to drop 1–4 souls on kill
      let souls = state.souls ?? 0;
      if (state.enemy.rarityTier !== undefined && Math.random() < 0.20) {
        const soulAmt = 1 + Math.floor(Math.random() * 4); // 1–4
        souls += soulAmt;
        const tierName = RARITY_TIERS[state.enemy.rarityTier].name;
        s = addLog(s, `💀 ${tierName} enemy dropped ${soulAmt} soul${soulAmt !== 1 ? 's' : ''}!`, 'system');
        s = addDrop(s, '💀', `Soul${soulAmt !== 1 ? 's' : ''}`, soulAmt, state.enemy.name, 'uncommon', '#a78bfa');
      }

      // Guardians of the Meadows: always drop 1–4 resources of their gathering type on kill
      {
        const _guardianTypes: Array<[string, 'forest' | 'mountain' | 'quarry' | 'fishing']> = [
          ['Forest', 'forest'], ['Grove', 'forest'],
          ['Stone', 'mountain'], ['Mountain', 'mountain'], ['Peak', 'mountain'],
          ['Pebble', 'quarry'], ['Quarry', 'quarry'], ['Boulder', 'quarry'],
          ['River', 'fishing'], ['Fishing', 'fishing'], ['Current', 'fishing'],
        ];
        const _gRes = _guardianTypes.find(([k]) => state.enemy.name.includes(k))?.[1];
        if (_gRes && state.zone.zoneId === 12 && !state.enemy.isBoss) {
          const _resEmojis = { forest: '🌲', mountain: '⛰️', quarry: '🪨', fishing: '🐟' } as const;
          const _resLabels = { forest: 'Lumber', mountain: 'Ore', quarry: 'Stone', fishing: 'Fish' } as const;
          const _amt = Math.max(1, Math.round((1 + Math.floor(Math.random() * 4)) * dropPctMult));
          meadowResources = { ...meadowResources, [_gRes]: meadowResources[_gRes] + _amt };
          s = addLog(s, `${_resEmojis[_gRes]} Guardian dropped ${_amt} ${_resLabels[_gRes]}!`, 'system');
          s = addDrop(s, _resEmojis[_gRes], _resLabels[_gRes], _amt, state.enemy.name, 'common', '#4ade80');
        }
      }

      // Field node: spawns per enemy kill, up to 8 simultaneous nodes
      const existingNodes = (state.fieldNodes ?? []).filter(n => Date.now() < n.expiresAt);
      let fieldNodes = [...existingNodes];
      const nodeLureLv  = (_zoneUpg['node_lure']  ?? 0);
      const nodeSpawnLv  = (_zoneUpg['node_spawn']  ?? 0);
      const nodeSizeLv   = (_zoneUpg['node_size']   ?? 0);
      const nodeRarityLv = (_zoneUpg['node_rarity'] ?? 0);
      // Node Attunement: +0.1%/level base, rate ×1.25 every 100 levels
      const _nsFullTiers = Math.floor(nodeSpawnLv / 100);
      const _nsRemainder = nodeSpawnLv % 100;
      const nodeSpawnBonus = (_nsFullTiers > 0 ? 0.4 * (Math.pow(1.25, _nsFullTiers) - 1) : 0)
                           + 0.001 * Math.pow(1.25, _nsFullTiers) * _nsRemainder;
      // Node Rarity: +0.15%/level base, rate ×1.20 every 100 levels
      const _nrFullTiers = Math.floor(nodeRarityLv / 100);
      const _nrRemainder = nodeRarityLv % 100;
      const nodeRarityBonus = (_nrFullTiers > 0 ? 0.75 * (Math.pow(1.2, _nrFullTiers) - 1) : 0)
                            + 0.0015 * Math.pow(1.2, _nrFullTiers) * _nrRemainder;
      // Node Fortification: +1 attempt/level base, rate ×1.20 every 100 levels
      const _nfFullTiers = Math.floor(nodeSizeLv / 100);
      const _nfRemainder = nodeSizeLv % 100;
      const nodeFortBonus = Math.round(
        (_nfFullTiers > 0 ? 500 * (Math.pow(1.2, _nfFullTiers) - 1) : 0)
        + Math.pow(1.2, _nfFullTiers) * _nfRemainder
      );
      const { nodeFindMult: _gearNodeFindMult, tierBonus: _gearTierBonus } = computeGatheringBonuses(state.gatheringEquipment ?? {});
      if (!state.pitMode && !state.enemy.isBoss) {
        const zoneTypes = ZONE_NODE_TYPES[state.zone.zoneId] ?? [{ type: 'quarry', weight: 1 }];
        const isMeadowZone = state.zone.zoneId === 12;
        // Zone 12 (Meadow): guaranteed 100% spawn for every node type on each kill.
        // Other zones: single weighted-random-chance spawn using ZONE_NODE_TYPES weights.
        const pickWeightedType = (): string => {
          const total = zoneTypes.reduce((s, e) => s + e.weight, 0);
          let r = Math.random() * total;
          for (const e of zoneTypes) { r -= e.weight; if (r <= 0) return e.type; }
          return zoneTypes[zoneTypes.length - 1].type;
        };
        const typesToSpawn: string[] = isMeadowZone
          ? zoneTypes.map(e => e.type).filter(t => !fieldNodes.some(n => n.type === t)) // one of each not already present
          : (fieldNodes.length < 8 && Math.random() < (0.0025 + 0.001 * nodeLureLv + nodeSpawnBonus) * _gearNodeFindMult)
            ? [pickWeightedType()]
            : [];
        for (const type of typesToSpawn) {
          if (fieldNodes.length >= 8) break;
          const gatherLevel = (state.meadowNodeLevel ?? { forest: 1, mountain: 1, quarry: 1, fishing: 1 })[type as 'forest' | 'mountain' | 'quarry' | 'fishing'] ?? 1;
          const tier = rollFieldNodeTier(gatherLevel, nodeRarityBonus + _gearTierBonus);
          const tierDef = FIELD_NODE_TIERS[tier - 1];
          const baseAttempts = tierDef.min + Math.floor(Math.random() * (tierDef.max - tierDef.min + 1));
          const levelBonus = Math.floor(gatherLevel / 10);
          const attempts = Math.round((baseAttempts + gatherLevel + levelBonus) * 1.2) + nodeFortBonus;
          const nodeId = Date.now().toString(36) + Math.random().toString(36).slice(2);
          fieldNodes.push({ id: nodeId, type: type as 'forest' | 'mountain' | 'quarry' | 'fishing', tier, attemptsLeft: attempts, gathered: 0, expiresAt: Date.now() + 10 * 60 * 1000, active: false });
          const nInfo = GATHER_NODE_INFO[type as 'forest' | 'mountain' | 'quarry' | 'fishing'];
          s = addLog(s, `${nInfo.emoji} A ${tierDef.label} ${nInfo.label} node emerged! [${fieldNodes.length}/8 nodes active]`, 'system');
        }
      }

      // Goblin Blood / Demon Blood drops
      let fieldMaterials = { ...(state.fieldMaterials ?? {}) };
      let discoveredMaterials = [...(state.discoveredMaterials ?? [])];
      if (action.payload.goblinBloodKey) {
        const key = action.payload.goblinBloodKey;
        fieldMaterials[key] = (fieldMaterials[key] ?? 0) + 1;
        if (!discoveredMaterials.includes(key)) discoveredMaterials.push(key);
        const bloodItem = GOBLIN_BLOOD_BY_KEY[key];
        if (bloodItem) { s = addLog(s, `🩸 ${bloodItem.label} dropped from ${state.enemy.name}!`, 'system'); s = addDrop(s, bloodItem.emoji, bloodItem.label, 1, state.enemy.name, bloodItem.rarity, bloodItem.color); }
      }
      if (action.payload.demonBloodKey) {
        const key = action.payload.demonBloodKey;
        fieldMaterials[key] = (fieldMaterials[key] ?? 0) + 1;
        if (!discoveredMaterials.includes(key)) discoveredMaterials.push(key);
        const bloodItem = DEMON_BLOOD_BY_KEY[key];
        if (bloodItem) { s = addLog(s, `🩸 ${bloodItem.label} dropped from ${state.enemy.name}!`, 'system'); s = addDrop(s, bloodItem.emoji, bloodItem.label, 1, state.enemy.name, bloodItem.rarity, bloodItem.color); }
      }
      if (action.payload.oculusKey) {
        const key = action.payload.oculusKey;
        fieldMaterials[key] = (fieldMaterials[key] ?? 0) + 1;
        if (!discoveredMaterials.includes(key)) discoveredMaterials.push(key);
        const oculusItem = OCULUS_BY_KEY[key];
        if (oculusItem) { s = addLog(s, `👁️ ${oculusItem.label} dropped from ${state.enemy.name}!`, 'system'); s = addDrop(s, oculusItem.emoji, oculusItem.label, 1, state.enemy.name, oculusItem.rarity, oculusItem.color); }
      }

      // Zone crafting material drops (all non-pit zones)
      if (!state.pitMode) {
        const dropTable = getZoneDropTable(state.zone.zoneId);
        let dropsThisKill = 0;
        const maxDrops = state.enemy.isBoss ? 2 : 1;
        for (const entry of dropTable) {
          if (dropsThisKill >= maxDrops) break;
          if (Math.random() < entry.chance) {
            const matId = entry.materialId;
            const dropQty = Math.max(1, Math.round(dropPctMult));
            fieldMaterials[matId] = (fieldMaterials[matId] ?? 0) + dropQty;
            if (!discoveredMaterials.includes(matId)) discoveredMaterials.push(matId);
            dropsThisKill++;
            const mat = MATERIAL_BY_ID[matId];
            if (mat) {
              const rarityColors: Record<string, string> = {
                common: '#94a3b8', uncommon: '#4ade80', rare: '#60a5fa', epic: '#a78bfa', legendary: '#f59e0b',
              };
              s = addDrop(s, mat.emoji, mat.name, dropQty, state.enemy.name, mat.rarity, rarityColors[mat.rarity] ?? '#94a3b8');
              if (mat.rarity === 'epic' || mat.rarity === 'legendary') {
                s = addLog(s, `${mat.emoji} ${mat.name} dropped from ${state.enemy.name}! [${mat.rarity}]`, 'system');
              }
            }
          }
        }
      }

      // Bound Gem drop: rare chance per enemy kill; 12-hour cooldown between drops
      let boundGems = state.boundGems ?? 0;
      let gemDropToast = false;
      const lastGemDropTime = state.lastGemDropTime ?? 0;
      const gemCooldownMs = 12 * 60 * 60 * 1000;
      if (Date.now() - lastGemDropTime > gemCooldownMs && Math.random() < 0.0001) {
        boundGems += 1;
        gemDropToast = true;
        s = addLog(s, `🔮 A Bound Gem dropped!`, 'system');
        s = addDrop(s, '🔮', 'Bound Gem', 1, state.enemy.name, 'legendary', '#a78bfa');
        s = { ...s, lastGemDropTime: Date.now() };
      }

      // Track the last combat mat that dropped for the combat-area drop card
      let lastCombatDrop = state.lastCombatDrop ?? null;
      {
        // find the last matId that was actually added this kill
        const allMatIds = Object.keys(fieldMaterials);
        // pick the last one added (highest index in dropTable iteration = dropsThisKill last entry)
        // We re-derive by checking which ids changed
        for (const entry of getZoneDropTable(state.zone.zoneId)) {
          const prev = (state.fieldMaterials ?? {})[entry.materialId] ?? 0;
          const next = fieldMaterials[entry.materialId] ?? 0;
          if (next > prev) lastCombatDrop = { matId: entry.materialId, ts: Date.now() };
        }
      }
      const tierKillCounts = (() => {
        const arr = [...(state.tierKillCounts ?? [])];
        if (state.enemy.rarityTier !== undefined) {
          const t = state.enemy.rarityTier;
          while (arr.length <= t) arr.push(0);
          arr[t] += 1;
        }
        return arr;
      })();
      return grantNewTitles({ ...s, player: p, phase: 'enemy-dead', justLeveledUp, newLevel, levelUpPopupOpen: justLeveledUp ? true : state.levelUpPopupOpen, enemyKillCounts, rarityKillCounts, tierKillCounts, masteryShields, masteryMarkPools, skyFortressMaterials, meadowResources, fieldNodes, fieldMaterials, discoveredMaterials, boundGems, gemDropToast, lastCombatDrop, souls });
    }
    case 'SPAWN_NEXT_ENEMY': {
      const { enemy, advanceZone } = action.payload;
      let zone = { ...state.zone };
      const prevZoneId = state.zone.zoneId;
      const zoneBossKilled = advanceZone
        ? { ...state.zoneBossKilled, [prevZoneId]: true }
        : state.zoneBossKilled;
      const { lockedLoop } = action.payload;
      const zoneBossKillCount = (advanceZone || lockedLoop)
        ? { ...state.zoneBossKillCount, [prevZoneId]: ((state.zoneBossKillCount ?? {})[prevZoneId] ?? 0) + 1 }
        : (state.zoneBossKillCount ?? {});
      if (advanceZone) {
        zone = { zoneId: zone.zoneId + 1, killsInZone: 0 };
      } else if (lockedLoop) {
        zone = { ...zone, killsInZone: 0 };
      } else {
        zone = { ...zone, killsInZone: zone.killsInZone + 1 };
      }
      const maxZoneReached = Math.max(state.maxZoneReached, zone.zoneId);
      const completedKills = state.zone.killsInZone + 1;
      const newRecordOnClear = (advanceZone || lockedLoop) && completedKills > state.recordKillsInZone;
      const recordKillsInZone = newRecordOnClear ? completedKills : state.recordKillsInZone;
      const recordKillsZoneId = newRecordOnClear ? prevZoneId : state.recordKillsZoneId;
      const hpMarks = (state.masteryMarkAllocations?.[enemy.name]?.hp ?? 0);
      const afterMarks = hpMarks > 0
        ? { ...enemy, maxHp: Math.max(1, Math.floor(enemy.maxHp * (1 - 0.01 * hpMarks))), hp: Math.max(1, Math.floor(enemy.maxHp * (1 - 0.01 * hpMarks))) }
        : enemy;
      const fortifyLv = (state.zoneUpgrades ?? {})[zone.zoneId]?.['fortify'] ?? 0;
      const spawnedEnemy = fortifyLv > 0
        ? { ...afterMarks, maxHp: Math.max(1, Math.floor(afterMarks.maxHp * (1 - 0.005 * fortifyLv))), hp: Math.max(1, Math.floor(afterMarks.maxHp * (1 - 0.005 * fortifyLv))) }
        : afterMarks;

      // Overflow chain-kill: carry excess overkill damage across enemies
      let finalEnemy = { ...spawnedEnemy };
      const overflowOverkill = action.payload.overflowOverkill ?? 0;
      const overflowChainMsgs: string[] = [];
      if (overflowOverkill > 0 && state.overflowExpiry && Date.now() < state.overflowExpiry && !spawnedEnemy.isBoss) {
        let remaining = overflowOverkill;
        let chainCount = 0;
        const MAX_CHAIN = 10;
        while (remaining > 0 && remaining >= finalEnemy.hp && chainCount < MAX_CHAIN) {
          overflowChainMsgs.push(`💥 OVERFLOW chain! ${finalEnemy.name} wiped by carry-over! (${remaining} dmg → ${Math.max(0, remaining - finalEnemy.hp)} left)`);
          remaining -= finalEnemy.hp;
          chainCount++;
          const nextRaw = spawnEnemy(zone.zoneId, zone.killsInZone + chainCount, state.enemyKillCounts, zone.zoneId === 12 && isMeadowWindowActive() ? 5 : undefined);
          finalEnemy = { ...nextRaw };
        }
        if (remaining > 0 && remaining < finalEnemy.hp) {
          finalEnemy = { ...finalEnemy, hp: finalEnemy.hp - remaining };
          overflowChainMsgs.push(`💥 OVERFLOW bleed: ${remaining} dmg absorbed → ${finalEnemy.name} weakened to ${finalEnemy.hp} HP!`);
        }
      }

      let s: GameState = { ...state, enemy: finalEnemy, zone, phase: 'idle', justLeveledUp: false, maxZoneReached, recordKillsInZone, recordKillsZoneId, playerJustCritted: false, zoneBossKilled, zoneBossKillCount };
      for (const msg of overflowChainMsgs) s = addLog(s, msg, 'system');
      if (advanceZone) s = addLog(s, `You advance to ${getZoneName(zone.zoneId)}!`, 'zone');
      if (lockedLoop) {
        const runCount = zoneBossKillCount[prevZoneId] ?? 1;
        s = addLog(s, `🔒 Zone locked — ${getZoneName(prevZoneId)} cleared! (Run #${runCount}) Resetting...`, 'zone');
      }
      if (finalEnemy.rarityTier !== undefined) {
        const tier = RARITY_TIERS[finalEnemy.rarityTier];
        s = addLog(s, `⚠ ${tier.emoji} ${tier.name.toUpperCase()} ${finalEnemy.name} appears! (×${tier.rewardMult} rewards)`, 'system');
      } else if (overflowChainMsgs.length > 0) {
        s = addLog(s, `💥 ${overflowChainMsgs.length} overflow kill${overflowChainMsgs.length > 1 ? 's' : ''}! ${finalEnemy.name} (Lv.${finalEnemy.level}) faces your wrath!`, 'system');
      } else {
        s = addLog(s, `A ${finalEnemy.name} (Lv.${finalEnemy.level}) appears!`, 'system');
      }
      return grantNewTitles(s);
    }
    case 'MASTERY_SHIELD_BLOCK': {
      const { enemyName } = action.payload;
      const shields = state.masteryShields ?? {};
      const remaining = Math.max(0, (shields[enemyName] ?? 0) - 1);
      const masteryShields = { ...shields, [enemyName]: remaining };
      let s = addLog(state, `⚜ MASTERY SHIELD! Your mastery of ${enemyName} absorbs the killing blow! (${remaining} shield${remaining !== 1 ? 's' : ''} remaining)`, 'system');
      s = { ...s, player: { ...s.player, hp: 1 }, masteryShields, phase: 'enemy-attacking' };
      return s;
    }
    case 'ALLOCATE_MASTERY_MARK': {
      const { enemyName, category } = action.payload;
      const pools = state.masteryMarkPools ?? {};
      if ((pools[enemyName] ?? 0) <= 0) return state;
      const prevAlloc = state.masteryMarkAllocations ?? {};
      const ea = prevAlloc[enemyName] ?? { xp: 0, gold: 0, hp: 0, shield: 0 };
      const newPools = { ...pools, [enemyName]: (pools[enemyName] ?? 0) - 1 };
      if (category === 'hp') {
        const totalHpMarks = Object.values(prevAlloc).reduce((sum, a) => sum + (a?.hp ?? 0), 0);
        if (totalHpMarks >= 60) return state;
        const newAlloc = { ...prevAlloc, [enemyName]: { ...ea, hp: ea.hp + 1 } };
        const newMarks = ea.hp + 1;
        let s = addLog(state, `⚜ Mark → HP Reduction vs ${enemyName}: ${newMarks}% less HP when ${enemyName} spawns`, 'system');
        return { ...s, masteryMarkPools: newPools, masteryMarkAllocations: newAlloc };
      }
      if (category === 'shield') {
        const newAlloc = { ...prevAlloc, [enemyName]: { ...ea, shield: ea.shield + 1 } };
        const masteryShields = { ...(state.masteryShields ?? {}), [enemyName]: ((state.masteryShields ?? {})[enemyName] ?? 0) + 1 };
        const n = masteryShields[enemyName];
        let s = addLog(state, `⚜ Mark → Death Shield vs ${enemyName}: ${n} shield${n !== 1 ? 's' : ''} active`, 'system');
        return { ...s, masteryMarkPools: newPools, masteryMarkAllocations: newAlloc, masteryShields };
      }
      const newAlloc = { ...prevAlloc, [enemyName]: { ...ea, [category]: ea[category as 'xp' | 'gold'] + 1 } };
      const val = newAlloc[enemyName][category as 'xp' | 'gold'];
      let s = addLog(state, `⚜ Mark → ${category === 'xp' ? 'XP Boost' : 'Gold Boost'} vs ${enemyName}: +${val}% ${category === 'xp' ? 'XP' : 'Gold'} from now on`, 'system');
      return { ...s, masteryMarkPools: newPools, masteryMarkAllocations: newAlloc };
    }
    case 'PLAYER_DIED': {
      const entry = {
        enemyName: state.enemy.name,
        damage: action.payload.damage,
        zoneName: getZoneName(state.zone.zoneId),
        timestamp: Date.now(),
        rarityTier: state.enemy.rarityTier,
      };
      const deathLog = [...(state.deathLog ?? []), entry].slice(-100);
      const prevRecord = state.recordKillsInZone ?? 0;
      const newKills = state.zone.killsInZone;
      const newRecordOnDeath = newKills > prevRecord;
      const recordKillsInZone = newRecordOnDeath ? newKills : prevRecord;
      const recordKillsZoneId = newRecordOnDeath
        ? state.zone.zoneId
        : (state.recordKillsZoneId ?? state.zone.zoneId);
      let s: GameState = addLog(state, `You have been slain by ${state.enemy.name} for ${action.payload.damage} damage... but your legend lives on.`, 'player-death');
      return grantNewTitles({ ...s, phase: 'player-dead', player: { ...state.player, hp: 0 }, deathLog, recordKillsInZone, recordKillsZoneId, totalDeaths: (state.totalDeaths ?? 0) + 1 });
    }
    case 'RESPAWN': {
      const { enemy } = action.payload;
      const p = { ...state.player, hp: state.player.maxHp };
      const respawnZoneId = state.lockedZoneId ?? 0;
      let s: GameState = { ...state, player: p, enemy, phase: 'idle', justLeveledUp: false, zone: { zoneId: respawnZoneId, killsInZone: 0 }, atkBonusExpiry: Date.now() + ATK_BONUS_DURATION };
      if (state.lockedZoneId != null) {
        s = addLog(s, `You rise from the dead — bound to ${getZoneName(respawnZoneId)}. The zone holds you still...`, 'system');
      } else {
        s = addLog(s, 'You rise again in the starting zone. The battle continues...', 'system');
      }
      s = addLog(s, `A ${enemy.name} (Lv.${enemy.level}) awaits!`, 'system');
      return s;
    }
    case 'SET_POTION_TIER':
      return { ...state, selectedPotionTier: action.payload.tier };
    case 'USE_POTION': {
      const pl = state.player;
      if (pl.hp >= pl.maxHp) return state;
      const sel = state.selectedPotionTier ?? 0;
      // Use selected tier if available, else fall back to best available
      const selectedHas = sel > 0 ? getPotionCount(pl, sel) > 0 : false;
      const bestTier = selectedHas ? POTION_TIERS[sel - 1] :
        (pl.superPotions ?? 0) > 0 ? POTION_TIERS[3] :
        (pl.largePotions ?? 0) > 0 ? POTION_TIERS[2] :
        (pl.midPotions   ?? 0) > 0 ? POTION_TIERS[1] :
        pl.potions > 0             ? POTION_TIERS[0] : null;
      if (!bestTier) return state;
      const heal = Math.min(bestTier.restore, pl.maxHp - pl.hp);
      const p = {
        ...pl,
        hp: pl.hp + heal,
        potions:      bestTier.tier === 1 ? pl.potions - 1      : pl.potions,
        midPotions:   bestTier.tier === 2 ? (pl.midPotions ?? 0) - 1   : (pl.midPotions ?? 0),
        largePotions: bestTier.tier === 3 ? (pl.largePotions ?? 0) - 1 : (pl.largePotions ?? 0),
        superPotions: bestTier.tier === 4 ? (pl.superPotions ?? 0) - 1 : (pl.superPotions ?? 0),
      };
      return addLog({ ...state, player: p }, `You drink a ${bestTier.label} and recover ${heal} HP!`, 'heal');
    }
    case 'SET_AUTO_POTION':
      return { ...state, autoPotionEnabled: action.payload.enabled };
    case 'SET_AUTO_POTION_ORDER':
      return { ...state, autoPotionOrder: action.payload.order };
    case 'SET_AUTO_POTION_THRESHOLD':
      return { ...state, autoPotionThreshold: action.payload.threshold };
    case 'USE_POTION_AUTO': {
      const pl = state.player;
      if (!state.autoPotionEnabled) return state;
      if (pl.hp <= 0) return state;
      const threshold = state.autoPotionThreshold ?? 60;
      if (pl.hp >= pl.maxHp * (threshold / 100)) return state;
      const order = state.autoPotionOrder ?? 'highest';
      const bestAuto = order === 'highest'
        ? ((pl.superPotions ?? 0) > 0 ? POTION_TIERS[3]
          : (pl.largePotions ?? 0) > 0 ? POTION_TIERS[2]
          : (pl.midPotions   ?? 0) > 0 ? POTION_TIERS[1]
          : pl.potions > 0             ? POTION_TIERS[0] : null)
        : (pl.potions > 0             ? POTION_TIERS[0]
          : (pl.midPotions   ?? 0) > 0 ? POTION_TIERS[1]
          : (pl.largePotions ?? 0) > 0 ? POTION_TIERS[2]
          : (pl.superPotions ?? 0) > 0 ? POTION_TIERS[3] : null);
      if (!bestAuto) return state;
      const healAmt = Math.min(bestAuto.restore, pl.maxHp - pl.hp);
      const pa = {
        ...pl,
        hp: pl.hp + healAmt,
        potions:      bestAuto.tier === 1 ? pl.potions - 1                : pl.potions,
        midPotions:   bestAuto.tier === 2 ? (pl.midPotions ?? 0) - 1      : (pl.midPotions ?? 0),
        largePotions: bestAuto.tier === 3 ? (pl.largePotions ?? 0) - 1    : (pl.largePotions ?? 0),
        superPotions: bestAuto.tier === 4 ? (pl.superPotions ?? 0) - 1    : (pl.superPotions ?? 0),
      };
      return addLog({ ...state, player: pa }, `[AUTO] Drank ${bestAuto.label} — +${healAmt} HP`, 'heal');
    }
    case 'BUY_WEAPON': {
      const { tier, cost, matCost } = action.payload;
      const res = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };
      const goldNeeded = WEAPONS[tier].goldCost ?? cost;
      if (state.player.gold < goldNeeded) return state;
      if (matCost && (res.forest < matCost || res.mountain < matCost || res.quarry < matCost || res.fishing < matCost)) return state;
      const newRes = matCost ? { forest: res.forest - matCost, mountain: res.mountain - matCost, quarry: res.quarry - matCost, fishing: res.fishing - matCost } : state.meadowResources;
      const p = { ...state.player, gold: state.player.gold - goldNeeded, equipment: { ...state.player.equipment, weaponTier: tier as WeaponTier } };
      return grantNewTitles(addLog({ ...state, player: p, meadowResources: newRes ?? state.meadowResources }, `Equipped ${WEAPONS[tier].name}!`, 'system'));
    }
    case 'BUY_ARMOR': {
      const { tier, cost, matCost } = action.payload;
      const res = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };
      const goldNeeded = ARMORS[tier].goldCost ?? cost;
      if (state.player.gold < goldNeeded) return state;
      if (matCost && (res.forest < matCost || res.mountain < matCost || res.quarry < matCost || res.fishing < matCost)) return state;
      const newRes = matCost ? { forest: res.forest - matCost, mountain: res.mountain - matCost, quarry: res.quarry - matCost, fishing: res.fishing - matCost } : state.meadowResources;
      const p = { ...state.player, gold: state.player.gold - goldNeeded, equipment: { ...state.player.equipment, armorTier: tier as ArmorTier } };
      return grantNewTitles(addLog({ ...state, player: p, meadowResources: newRes ?? state.meadowResources }, `Equipped ${ARMORS[tier].name}!`, 'system'));
    }
    case 'BUY_ACCESSORY': {
      const { tier, cost, matCost } = action.payload;
      const res = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };
      const goldNeeded = ACCESSORIES[tier].goldCost ?? cost;
      if (state.player.gold < goldNeeded) return state;
      if (matCost && (res.forest < matCost || res.mountain < matCost || res.quarry < matCost || res.fishing < matCost)) return state;
      const newRes = matCost ? { forest: res.forest - matCost, mountain: res.mountain - matCost, quarry: res.quarry - matCost, fishing: res.fishing - matCost } : state.meadowResources;
      const accessory = ACCESSORIES[tier];
      const prev = ACCESSORIES[state.player.equipment.accessoryTier];
      const hpDiff = accessory.hpBonus - prev.hpBonus;
      const p = {
        ...state.player,
        gold: state.player.gold - goldNeeded,
        maxHp: state.player.maxHp + hpDiff,
        hp: Math.min(state.player.maxHp + hpDiff, state.player.hp + hpDiff),
        equipment: { ...state.player.equipment, accessoryTier: tier as AccessoryTier },
      };
      return grantNewTitles(addLog({ ...state, player: p, meadowResources: newRes ?? state.meadowResources }, `Equipped ${accessory.name}! +${accessory.hpBonus} Max HP.`, 'system'));
    }
    case 'CRAFT_COMBAT_GEAR': {
      const { slot, typeId, tier } = action.payload;
      // Tier gate: must have crafted 10 of tier N-1 before unlocking tier N
      if (tier > 1) {
        const prevKey = `${slot}:${typeId}:${tier - 1}`;
        if (((state.craftedTierCounts ?? {})[prevKey] ?? 0) < 10) return state;
      }
      const def = getGearDef(slot as any, typeId, tier);
      if (!def) return state;
      const fm = { ...(state.fieldMaterials ?? {}) };
      const mr: MeadowRes = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };
      // Consume ingredients — base resources (rough_lumber etc.) come from meadowResources
      if (!deductIngredients(def.recipe, fm, mr)) return state;
      // Determine skill for this slot and roll fail/upgrade
      const gearSkill  = slot as CraftSkill;
      const skillLvl   = (state.player.craftingSkills ?? DEFAULT_CRAFT_SKILLS)[gearSkill] ?? 1;
      const skillLvlBefore = skillLvl;
      const failed      = Math.random() < craftFailChance(skillLvl);
      // Track craft count for tier gate (count the crafted tier, not any bonus upgrade)
      const tierCountKey = `${slot}:${typeId}:${tier}`;
      const craftedTierCounts = { ...(state.craftedTierCounts ?? {}), [tierCountKey]: ((state.craftedTierCounts ?? {})[tierCountKey] ?? 0) + 1 };
      if (failed) {
        const gearSuccessXp = 5;
        const gearFailXp = Math.max(1, gearSuccessXp * 0.25);
        const { player: fp, leveled: fl, newLevel: fn } = applyCraftSkillXp(state.player, gearSkill, gearFailXp);
        const craftFailToast = { itemName: def.name, itemEmoji: def.emoji, skillName: capSkillLabel(gearSkill), xpGained: gearFailXp, ts: Date.now() };
        const s0 = addCraftLog({ ...state, player: fp, fieldMaterials: fm, meadowResources: mr, craftFailToast, craftedTierCounts }, {
          result: 'fail', skill: gearSkill, craftType: 'gear',
          itemName: def.name, itemEmoji: def.emoji, tier, actualTier: tier,
          xpGained: gearFailXp, skillLevelBefore: skillLvlBefore, skillLevelAfter: fn,
        });
        return grantNewTitles(addLog(s0,
          `💥 Craft failed! Materials lost. +${gearFailXp} ${capSkillLabel(gearSkill)} XP${fl ? ` ⬆ ${capSkillLabel(gearSkill)} Lv.${fn}!` : ''}`, 'system'));
      }
      // Check tier upgrade bonus
      const MAX_GEAR_TIER = 20;
      const gotUpgrade = tier < MAX_GEAR_TIER && Math.random() < craftUpgradeChance(skillLvl);
      const actualTier = gotUpgrade ? tier + 1 : tier;
      const actualDef  = gotUpgrade ? (getGearDef(slot as any, typeId, actualTier) ?? def) : def;
      // Add to bag (new items always start at plusLevel: 0)
      const bag: CraftedBagItem[] = [...(state.craftedBag ?? [])];
      const existingIdx = bag.findIndex(b => b.slot === slot && b.typeId === typeId && b.tier === actualTier && (b.plusLevel ?? 0) === 0);
      if (existingIdx >= 0) {
        bag[existingIdx] = { ...bag[existingIdx], qty: bag[existingIdx].qty + 1 };
      } else {
        bag.push({ slot, typeId, tier: actualTier, qty: 1, plusLevel: 0 });
      }
      const totalOwned = bag.find(b => b.slot === slot && b.typeId === typeId && b.tier === actualTier && (b.plusLevel ?? 0) === 0)?.qty ?? 1;
      const { player: p, leveled, newLevel } = applyCraftSkillXp(state.player, gearSkill, 5);
      const discoveredMats = [...(state.discoveredMaterials ?? [])];
      const upgradeNote = gotUpgrade ? ` ✨ Bonus tier — got Tier ${actualTier}!` : '';
      const s1 = addCraftLog({ ...state, player: p, craftedBag: bag, fieldMaterials: fm, meadowResources: mr, discoveredMaterials: discoveredMats, craftedTierCounts }, {
        result: gotUpgrade ? 'upgrade' : 'success', skill: gearSkill, craftType: 'gear',
        itemName: actualDef.name, itemEmoji: actualDef.emoji, tier, actualTier,
        xpGained: 5, skillLevelBefore: skillLvlBefore, skillLevelAfter: newLevel,
      });
      return grantNewTitles(addLog(s1,
        `🔨 Crafted ${actualDef.name}${upgradeNote} — bag (${totalOwned} owned).${leveled ? ` ⬆ ${capSkillLabel(gearSkill)} Lv.${newLevel}!` : ''}`, 'system'));
    }
    case 'EQUIP_CRAFTED_ITEM': {
      const { slot, typeId, tier, plusLevel: pl = 0 } = action.payload;
      const def = getGearDef(slot as any, typeId, tier);
      if (!def) return state;
      const plusMult = 1 + pl * 0.05;
      let p = { ...state.player };
      const oldEquipSlot = ((state.craftedEquipment ?? {}) as Record<string, { typeId: string; tier: number; plusLevel?: number } | undefined>)[slot];
      const oldPlusMult = 1 + (oldEquipSlot?.plusLevel ?? 0) * 0.05;
      const oldHpBonus = oldEquipSlot
        ? (getGearDef(slot as any, oldEquipSlot.typeId, oldEquipSlot.tier)?.stats.hp ?? 0) * oldPlusMult
        : 0;
      const newHpBonus = (def.stats.hp ?? 0) * plusMult;
      const hpDelta = newHpBonus - oldHpBonus;
      if (hpDelta !== 0) {
        p.maxHp = Math.max(p.hp, p.maxHp + hpDelta);
        if (hpDelta > 0) p.hp = Math.min(p.maxHp, p.hp + hpDelta * 0.5);
        else p.hp = Math.min(p.hp, p.maxHp);
      }
      // Slots are shared — kick out any gathering piece occupying this slot.
      // crafted "weapon" shares with gathering "tool"; all others share by name.
      const _ecGatherSlot = slot === 'weapon' ? 'tool' : slot;
      const _ecGE = (state.gatheringEquipment ?? {}) as Record<string, { id: string; plusLevel: number } | undefined>;
      const _ecGCur = _ecGE[_ecGatherSlot];
      let gatheringBag = state.gatheringBag ?? [];
      let gatheringEquipment: typeof state.gatheringEquipment = state.gatheringEquipment ?? {};
      if (_ecGCur) {
        const _ecBag = [...gatheringBag];
        const _ecBI = _ecBag.findIndex(b => b.id === _ecGCur.id && b.plusLevel === _ecGCur.plusLevel);
        if (_ecBI >= 0) _ecBag[_ecBI] = { ..._ecBag[_ecBI], qty: _ecBag[_ecBI].qty + 1 };
        else _ecBag.push({ id: _ecGCur.id, qty: 1, plusLevel: _ecGCur.plusLevel });
        const _ecNewGE = { ..._ecGE } as Record<string, { id: string; plusLevel: number } | undefined>;
        delete _ecNewGE[_ecGatherSlot];
        gatheringBag = _ecBag;
        gatheringEquipment = _ecNewGE;
      }
      const craftedEquipment = { ...(state.craftedEquipment ?? {}), [slot]: { typeId, tier, plusLevel: pl } };
      const plusStr = pl > 0 ? ` +${pl}` : '';
      return grantNewTitles(addLog({ ...state, player: p, craftedEquipment, gatheringBag, gatheringEquipment }, `✅ Equipped ${def.name}${plusStr}!`, 'system'));
    }
    case 'UNEQUIP_CRAFTED_ITEM': {
      const { slot } = action.payload;
      const currentEquip = ((state.craftedEquipment ?? {}) as Record<string, { typeId: string; tier: number; plusLevel?: number } | undefined>)[slot];
      if (!currentEquip) return state;
      const def = getGearDef(slot as any, currentEquip.typeId, currentEquip.tier);
      const oldPlusMult = 1 + (currentEquip.plusLevel ?? 0) * 0.05;
      let p = { ...state.player };
      const oldHpBonus = (def?.stats.hp ?? 0) * oldPlusMult;
      if (oldHpBonus > 0) {
        p.maxHp = Math.max(p.maxHp - oldHpBonus, 1);
        p.hp = Math.min(p.hp, p.maxHp);
      }
      const craftedEquipment = { ...(state.craftedEquipment ?? {}) } as Record<string, { typeId: string; tier: number; plusLevel?: number } | undefined>;
      delete craftedEquipment[slot];
      const eqPlusStr = (currentEquip.plusLevel ?? 0) > 0 ? ` +${currentEquip.plusLevel}` : '';
      return addLog({ ...state, player: p, craftedEquipment }, `🎒 Unequipped ${def?.name ?? slot}${eqPlusStr} — back in your bag`, 'system');
    }
    case 'CRAFT_XP_POTION': {
      const { key } = action.payload;
      const pot = XP_POTION_BY_KEY[key];
      if (!pot) return state;
      const fm = { ...(state.fieldMaterials ?? {}) };
      const mr_xp: MeadowRes = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };
      if (!deductIngredients(pot.recipe, fm, mr_xp)) return state;
      fm[key] = (fm[key] ?? 0) + 1;
      const xpPotSkillBefore = (state.player.craftingSkills ?? DEFAULT_CRAFT_SKILLS).alchemy ?? 1;
      const { player: pl, leveled: lv, newLevel: nl } = applyCraftSkillXp(state.player, 'alchemy', 10);
      const sxp = addCraftLog({ ...state, player: pl, fieldMaterials: fm, meadowResources: mr_xp }, {
        result: 'success', skill: 'alchemy', craftType: 'xp_potion',
        itemName: pot.name, itemEmoji: pot.emoji,
        xpGained: 10, skillLevelBefore: xpPotSkillBefore, skillLevelAfter: nl,
      });
      return addLog(sxp, `🧪 Crafted ${pot.name}!${lv ? ` ⬆ Alchemy Lv.${nl}!` : ''}`, 'system');
    }
    case 'USE_XP_POTION': {
      const { key } = action.payload;
      const pot = XP_POTION_BY_KEY[key];
      if (!pot) return state;
      // Block if this type is already active
      if (state.combatXpPotionExpiry && state.combatXpPotionExpiry > Date.now()) return state;
      const fm = { ...(state.fieldMaterials ?? {}) };
      if ((fm[key] ?? 0) <= 0) return state;
      fm[key] = (fm[key] ?? 0) - 1;
      const expiry = Date.now() + pot.durationMs;
      return addLog({ ...state, fieldMaterials: fm, combatXpPotionExpiry: expiry, combatXpPotionMult: pot.xpMult },
        `${pot.emoji} ${pot.name} active! ×${pot.xpMult} XP for ${Math.round(pot.durationMs / 60000)} min.`, 'system');
    }
    case 'CLEAR_COMBAT_XP_POTION': {
      return { ...state, combatXpPotionExpiry: null, combatXpPotionMult: 1 };
    }
    case 'CRAFT_GATHER_POTION': {
      const { key } = action.payload;
      const pot = GATHER_POTION_BY_KEY[key];
      if (!pot) return state;
      const fm = { ...(state.fieldMaterials ?? {}) };
      const mr_gp: MeadowRes = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };
      if (!deductIngredients(pot.recipe, fm, mr_gp)) return state;
      fm[key] = (fm[key] ?? 0) + 1;
      const gathPotSkillBefore = (state.player.craftingSkills ?? DEFAULT_CRAFT_SKILLS).alchemy ?? 1;
      const { player: pl, leveled: lv, newLevel: nl } = applyCraftSkillXp(state.player, 'alchemy', 10);
      const sgp = addCraftLog({ ...state, player: pl, fieldMaterials: fm, meadowResources: mr_gp }, {
        result: 'success', skill: 'alchemy', craftType: 'gather_potion',
        itemName: pot.name, itemEmoji: pot.emoji,
        xpGained: 10, skillLevelBefore: gathPotSkillBefore, skillLevelAfter: nl,
      });
      return addLog(sgp, `🌿 Crafted ${pot.name}!${lv ? ` ⬆ Alchemy Lv.${nl}!` : ''}`, 'system');
    }
    case 'USE_GATHER_POTION': {
      const { key } = action.payload;
      const pot = GATHER_POTION_BY_KEY[key];
      if (!pot) return state;
      // Block if this type is already active
      if ((state.gatherPotionTicksLeft ?? 0) > 0) return state;
      const fm = { ...(state.fieldMaterials ?? {}) };
      if ((fm[key] ?? 0) <= 0) return state;
      fm[key] = (fm[key] ?? 0) - 1;
      return addLog({ ...state, fieldMaterials: fm, gatherPotionMult: pot.xpMult, gatherPotionTicksLeft: pot.ticks },
        `${pot.emoji} ${pot.name} active! ×${pot.xpMult} gathering XP for ${pot.ticks} gathers.`, 'system');
    }
    case 'CRAFT_COMBAT_RAGE': {
      const pot = COMBAT_RAGE_POTION_BY_KEY[action.payload.key];
      if (!pot) return state;
      const fm = { ...(state.fieldMaterials ?? {}) };
      const mr_cr: MeadowRes = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };
      if (!deductIngredients(pot.recipe, fm, mr_cr)) return state;
      fm[pot.key] = (fm[pot.key] ?? 0) + 1;
      const skillBefore = (state.player.craftingSkills ?? DEFAULT_CRAFT_SKILLS).alchemy ?? 1;
      const { player: pl, leveled: lv, newLevel: nl } = applyCraftSkillXp(state.player, 'alchemy', 10);
      const sc = addCraftLog({ ...state, player: pl, fieldMaterials: fm, meadowResources: mr_cr }, { result: 'success', skill: 'alchemy', craftType: 'combat_rage', itemName: pot.name, itemEmoji: pot.emoji, xpGained: 10, skillLevelBefore: skillBefore, skillLevelAfter: nl });
      return addLog(sc, `${pot.emoji} Crafted ${pot.name}!${lv ? ` ⬆ Alchemy Lv.${nl}!` : ''}`, 'system');
    }
    case 'USE_COMBAT_RAGE': {
      const pot = COMBAT_RAGE_POTION_BY_KEY[action.payload.key];
      if (!pot) return state;
      if (state.combatRagePotionExpiry && state.combatRagePotionExpiry > Date.now()) return state;
      const fm = { ...(state.fieldMaterials ?? {}) };
      if ((fm[pot.key] ?? 0) <= 0) return state;
      fm[pot.key] = (fm[pot.key] ?? 0) - 1;
      const expiry = Date.now() + pot.durationMs;
      return addLog({ ...state, fieldMaterials: fm, combatRagePotionExpiry: expiry, combatRagePotionMult: pot.atkMult },
        `${pot.emoji} ${pot.name} active! ×${pot.atkMult} ATK for ${Math.round(pot.durationMs / 60000)} min.`, 'system');
    }
    case 'CRAFT_COMBAT_BLITZ': {
      const pot = COMBAT_BLITZ_POTION_BY_KEY[action.payload.key];
      if (!pot) return state;
      const fm = { ...(state.fieldMaterials ?? {}) };
      const mr_cb: MeadowRes = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };
      if (!deductIngredients(pot.recipe, fm, mr_cb)) return state;
      fm[pot.key] = (fm[pot.key] ?? 0) + 1;
      const skillBefore2 = (state.player.craftingSkills ?? DEFAULT_CRAFT_SKILLS).alchemy ?? 1;
      const { player: pl2, leveled: lv2, newLevel: nl2 } = applyCraftSkillXp(state.player, 'alchemy', 10);
      const sc2 = addCraftLog({ ...state, player: pl2, fieldMaterials: fm, meadowResources: mr_cb }, { result: 'success', skill: 'alchemy', craftType: 'combat_blitz', itemName: pot.name, itemEmoji: pot.emoji, xpGained: 10, skillLevelBefore: skillBefore2, skillLevelAfter: nl2 });
      return addLog(sc2, `${pot.emoji} Crafted ${pot.name}!${lv2 ? ` ⬆ Alchemy Lv.${nl2}!` : ''}`, 'system');
    }
    case 'USE_COMBAT_BLITZ': {
      const pot = COMBAT_BLITZ_POTION_BY_KEY[action.payload.key];
      if (!pot) return state;
      if (state.combatBlitzPotionExpiry && state.combatBlitzPotionExpiry > Date.now()) return state;
      const fm = { ...(state.fieldMaterials ?? {}) };
      if ((fm[pot.key] ?? 0) <= 0) return state;
      fm[pot.key] = (fm[pot.key] ?? 0) - 1;
      const expiry = Date.now() + pot.durationMs;
      return addLog({ ...state, fieldMaterials: fm, combatBlitzPotionExpiry: expiry, combatBlitzPotionHits: pot.extraHits },
        `${pot.emoji} ${pot.name} active! +${pot.extraHits} extra hit${pot.extraHits > 1 ? 's' : ''} per attack for ${Math.round(pot.durationMs / 60000)} min.`, 'system');
    }
    case 'CRAFT_GATHER_RAGE': {
      const pot = GATHER_RAGE_POTION_BY_KEY[action.payload.key];
      if (!pot) return state;
      const fm = { ...(state.fieldMaterials ?? {}) };
      const mr_gr: MeadowRes = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };
      if (!deductIngredients(pot.recipe, fm, mr_gr)) return state;
      fm[pot.key] = (fm[pot.key] ?? 0) + 1;
      const skillBefore3 = (state.player.craftingSkills ?? DEFAULT_CRAFT_SKILLS).alchemy ?? 1;
      const { player: pl3, leveled: lv3, newLevel: nl3 } = applyCraftSkillXp(state.player, 'alchemy', 10);
      const sc3 = addCraftLog({ ...state, player: pl3, fieldMaterials: fm, meadowResources: mr_gr }, { result: 'success', skill: 'alchemy', craftType: 'gather_rage', itemName: pot.name, itemEmoji: pot.emoji, xpGained: 10, skillLevelBefore: skillBefore3, skillLevelAfter: nl3 });
      return addLog(sc3, `${pot.emoji} Crafted ${pot.name}!${lv3 ? ` ⬆ Alchemy Lv.${nl3}!` : ''}`, 'system');
    }
    case 'USE_GATHER_RAGE': {
      const pot = GATHER_RAGE_POTION_BY_KEY[action.payload.key];
      if (!pot) return state;
      if ((state.gatherRagePotionTicksLeft ?? 0) > 0) return state;
      const fm = { ...(state.fieldMaterials ?? {}) };
      if ((fm[pot.key] ?? 0) <= 0) return state;
      fm[pot.key] = (fm[pot.key] ?? 0) - 1;
      return addLog({ ...state, fieldMaterials: fm, gatherRagePotionMult: pot.yieldMult, gatherRagePotionTicksLeft: pot.ticks },
        `${pot.emoji} ${pot.name} active! ×${pot.yieldMult} item yield for ${pot.ticks} gathers.`, 'system');
    }
    case 'CRAFT_GATHER_BLITZ': {
      const pot = GATHER_BLITZ_POTION_BY_KEY[action.payload.key];
      if (!pot) return state;
      const fm = { ...(state.fieldMaterials ?? {}) };
      const mr_gb: MeadowRes = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };
      if (!deductIngredients(pot.recipe, fm, mr_gb)) return state;
      fm[pot.key] = (fm[pot.key] ?? 0) + 1;
      const skillBefore4 = (state.player.craftingSkills ?? DEFAULT_CRAFT_SKILLS).alchemy ?? 1;
      const { player: pl4, leveled: lv4, newLevel: nl4 } = applyCraftSkillXp(state.player, 'alchemy', 10);
      const sc4 = addCraftLog({ ...state, player: pl4, fieldMaterials: fm, meadowResources: mr_gb }, { result: 'success', skill: 'alchemy', craftType: 'gather_blitz', itemName: pot.name, itemEmoji: pot.emoji, xpGained: 10, skillLevelBefore: skillBefore4, skillLevelAfter: nl4 });
      return addLog(sc4, `${pot.emoji} Crafted ${pot.name}!${lv4 ? ` ⬆ Alchemy Lv.${nl4}!` : ''}`, 'system');
    }
    case 'USE_GATHER_BLITZ': {
      const pot = GATHER_BLITZ_POTION_BY_KEY[action.payload.key];
      if (!pot) return state;
      if ((state.gatherBlitzPotionTicksLeft ?? 0) > 0) return state;
      const fm = { ...(state.fieldMaterials ?? {}) };
      if ((fm[pot.key] ?? 0) <= 0) return state;
      fm[pot.key] = (fm[pot.key] ?? 0) - 1;
      return addLog({ ...state, fieldMaterials: fm, gatherBlitzPotionRolls: pot.extraRolls, gatherBlitzPotionTicksLeft: pot.ticks },
        `${pot.emoji} ${pot.name} active! +${pot.extraRolls} bonus rare roll${pot.extraRolls > 1 ? 's' : ''} per gather for ${pot.ticks} gathers.`, 'system');
    }
    case 'BUY_POTION': {
      const { cost, potionTier } = action.payload;
      if (state.player.gold < cost) return state;
      const pl = state.player;
      const p = {
        ...pl,
        gold: pl.gold - cost,
        potions:      potionTier === 1 ? pl.potions + 1      : pl.potions,
        midPotions:   potionTier === 2 ? (pl.midPotions ?? 0) + 1   : (pl.midPotions ?? 0),
        largePotions: potionTier === 3 ? (pl.largePotions ?? 0) + 1 : (pl.largePotions ?? 0),
        superPotions: potionTier === 4 ? (pl.superPotions ?? 0) + 1 : (pl.superPotions ?? 0),
      };
      const tierDef = POTION_TIERS[(potionTier ?? 1) - 1];
      return addLog({ ...state, player: p }, `Purchased a ${tierDef.label}!`, 'heal');
    }
    case 'UPGRADE_POTIONS': {
      const { fromTier } = action.payload;
      const pl = state.player;
      const tierDef = POTION_TIERS[fromTier - 1];
      const nextTierDef = POTION_TIERS[fromTier];
      if (!nextTierDef) return state;
      const needed = nextTierDef.upgradeFrom;
      const have = getPotionCount(pl, fromTier);
      if (have < needed) return addLog(state, `Need ${needed}× ${tierDef.label} to upgrade. You have ${have}.`, 'system');
      const p = {
        ...pl,
        potions:      fromTier === 1 ? pl.potions - needed                       : pl.potions,
        midPotions:   fromTier === 1 ? (pl.midPotions   ?? 0) + 1
                    : fromTier === 2 ? (pl.midPotions   ?? 0) - needed           : (pl.midPotions   ?? 0),
        largePotions: fromTier === 2 ? (pl.largePotions ?? 0) + 1
                    : fromTier === 3 ? (pl.largePotions ?? 0) - needed           : (pl.largePotions ?? 0),
        superPotions: fromTier === 3 ? (pl.superPotions ?? 0) + 1               : (pl.superPotions ?? 0),
      };
      return addLog({ ...state, player: p }, `✨ Upgraded ${needed}× ${tierDef.label} → 1× ${nextTierDef.label}!`, 'heal');
    }
    case 'BUY_PIT_CRYSTAL': {
      const level = state.player.level;
      const cost = level >= 500 ? 25_000_000 : level >= 100 ? 10_000_000 : 1_000_000;
      const today = new Date().toISOString().split('T')[0];
      const resetDay = today !== state.pitCrystalResetDate;
      const buysToday = resetDay ? 0 : (state.pitCrystalBuysToday ?? 0);
      const heldCrystals = state.pitCrystals ?? 0;
      if (heldCrystals >= 20) return addLog(state, `💎 You already hold the max of 20 Pit Crystals.`, 'system');
      if (buysToday >= 5) return addLog(state, `💎 Daily Pit Crystal purchase limit reached (5/day). Try again tomorrow.`, 'system');
      if (state.player.gold < cost) return state;
      const p = { ...state.player, gold: state.player.gold - cost };
      const pitCrystals = heldCrystals + 1;
      return addLog({ ...state, player: p, pitCrystals, pitCrystalBuysToday: buysToday + 1, pitCrystalResetDate: today }, `💎 Pit Run Crystal acquired! (${pitCrystals} held)`, 'system');
    }
    case 'LOCK_ZONE':
      return { ...state, lockedZoneId: action.payload.zoneId };
    case 'UNLOCK_ZONE':
      return { ...state, lockedZoneId: null };
    case 'LOCK_ADVANCE_ZONE': {
      const { nextEnemy } = action.payload;
      const prevZoneId = state.zone.zoneId;
      const nextZoneId = prevZoneId + 1;
      const zoneBossKilled = { ...state.zoneBossKilled, [prevZoneId]: true };
      const zoneBossKillCount = { ...(state.zoneBossKillCount ?? {}), [prevZoneId]: ((state.zoneBossKillCount ?? {})[prevZoneId] ?? 0) + 1 };
      const zone = { zoneId: nextZoneId, killsInZone: 0 };
      const maxZoneReached = Math.max(state.maxZoneReached, nextZoneId);
      const fortifyLv = (state.zoneUpgrades ?? {})[nextZoneId]?.['fortify'] ?? 0;
      const spawnEn = fortifyLv > 0
        ? { ...nextEnemy, maxHp: Math.max(1, Math.floor(nextEnemy.maxHp * (1 - 0.005 * fortifyLv))), hp: Math.max(1, Math.floor(nextEnemy.maxHp * (1 - 0.005 * fortifyLv))) }
        : nextEnemy;
      let s: GameState = { ...state, lockedZoneId: null, zone, enemy: spawnEn, phase: 'idle', maxZoneReached, zoneBossKilled, zoneBossKillCount, justLeveledUp: false, playerJustCritted: false };
      s = addLog(s, `🔓 Zone unlocked — advancing to ${getZoneName(nextZoneId)}!`, 'zone');
      s = addLog(s, `A ${spawnEn.name} (Lv.${spawnEn.level}) appears!`, 'system');
      return grantNewTitles(s);
    }
    case 'BUY_ZERK_POTION': {
      const level = state.player.level;
      const cost = level >= 500 ? 5_000_000 : level >= 100 ? 2_000_000 : 500_000;
      const today = new Date().toISOString().split('T')[0];
      const resetDay = today !== state.zerkResetDate;
      const buysToday = resetDay ? 0 : (state.zerkBuysToday ?? 0);
      if (buysToday >= 5) return addLog(state, `⚡ Daily Zerk Potion purchase limit reached (5/day). Try again tomorrow.`, 'system');
      if (state.player.gold < cost) return state;
      const p = { ...state.player, gold: state.player.gold - cost };
      const existing = state.zerkExpiry && state.zerkExpiry > Date.now() ? state.zerkExpiry : Date.now();
      const zerkExpiry = existing + 10 * 60 * 1000;
      return addLog({ ...state, player: p, zerkExpiry, zerkBuysToday: buysToday + 1, zerkResetDate: today }, `⚡ BERSERK! Game speed ×4 for 10 minutes!`, 'system');
    }
    case 'CLEAR_ZERK':
      return { ...state, zerkExpiry: null };

    case 'USE_RAGE': {
      if (state.exhaustionExpiry && state.exhaustionExpiry > Date.now()) return state;
      if (state.rageExpiry && state.rageExpiry > Date.now()) return state;
      const lvl = state.rageLevel ?? 1;
      const durationMs = (600 + (lvl - 1) * 10) * 1000;
      const rageExpiry = Date.now() + durationMs;
      const ragePct = (5 + (lvl - 1) * 0.1).toFixed(3).replace(/\.?0+$/, '');
      return addLog({ ...state, rageExpiry }, `🔥 RAGE activated! +${ragePct}% ATK for ${(durationMs / 60000).toFixed(0)} min!`, 'system');
    }
    case 'UPGRADE_RAGE': {
      const lvl = state.rageLevel ?? 1;
      const RAGE_MAX = 10_000;
      if (lvl >= RAGE_MAX) return state;
      const cost = lvl >= 500 ? 32_000_000 + 1_000_000 * (lvl - 500)
                 : lvl >= 200 ? 2_000_000  +   100_000 * (lvl - 200)
                 :                              10_000  * lvl;
      if (state.player.gold < cost) return state;
      const p = { ...state.player, gold: state.player.gold - cost };
      const newLvl = lvl + 1;
      const newPct = (5 + (newLvl - 1) * 0.1).toFixed(3).replace(/\.?0+$/, '');
      const newDur = Math.floor((600 + (newLvl - 1) * 10) / 60);
      return addLog({ ...state, player: p, rageLevel: newLvl }, `🔥 Rage upgraded to Lv.${newLvl}! (+${newPct}% ATK, ${newDur}m duration)`, 'system');
    }
    case 'CLEAR_RAGE':
      return { ...state, rageExpiry: null };

    case 'USE_IRONSKIN': {
      if (state.exhaustionExpiry && state.exhaustionExpiry > Date.now()) return state;
      if (state.ironskinExpiry && state.ironskinExpiry > Date.now()) return state;
      const lvl = state.ironskinLevel ?? 1;
      const durationMs = (600 + (lvl - 1) * 10) * 1000;
      const ironskinExpiry = Date.now() + durationMs;
      const pct = (5 + (lvl - 1) * 0.1).toFixed(3).replace(/\.?0+$/, '');
      return addLog({ ...state, ironskinExpiry }, `🛡 IRONSKIN activated! +${pct}% DEF for ${(durationMs / 60000).toFixed(0)} min!`, 'system');
    }
    case 'UPGRADE_IRONSKIN': {
      const lvl = state.ironskinLevel ?? 1;
      const IRON_MAX = 10_000;
      if (lvl >= IRON_MAX) return state;
      const cost = lvl >= 500 ? 32_000_000 + 1_000_000 * (lvl - 500)
                 : lvl >= 200 ? 2_000_000  +   100_000 * (lvl - 200)
                 :                              10_000  * lvl;
      if (state.player.gold < cost) return state;
      const p = { ...state.player, gold: state.player.gold - cost };
      const newLvl = lvl + 1;
      const newPct = (5 + (newLvl - 1) * 0.1).toFixed(3).replace(/\.?0+$/, '');
      const newDur = Math.floor((600 + (newLvl - 1) * 10) / 60);
      return addLog({ ...state, player: p, ironskinLevel: newLvl }, `🛡 Ironskin upgraded to Lv.${newLvl}! (+${newPct}% DEF, ${newDur}m duration)`, 'system');
    }
    case 'CLEAR_IRONSKIN':
      return { ...state, ironskinExpiry: null };

    case 'USE_BURST': {
      if (state.exhaustionExpiry && state.exhaustionExpiry > Date.now()) return state;
      if (state.burstExpiry && state.burstExpiry > Date.now()) return state;
      const lvl = state.burstLevel ?? 1;
      const durationMs = (600 + (lvl - 1) * 10) * 1000;
      const burstExpiry = Date.now() + durationMs;
      const pct = (5 + (lvl - 1) * 0.1).toFixed(3).replace(/\.?0+$/, '');
      return addLog({ ...state, burstExpiry }, `⚡ BURST activated! +${pct}% Dodge for ${(durationMs / 60000).toFixed(0)} min!`, 'system');
    }
    case 'UPGRADE_BURST': {
      const lvl = state.burstLevel ?? 1;
      const BURST_MAX = 10_000;
      if (lvl >= BURST_MAX) return state;
      const cost = lvl >= 500 ? 32_000_000 + 1_000_000 * (lvl - 500)
                 : lvl >= 200 ? 2_000_000  +   100_000 * (lvl - 200)
                 :                              10_000  * lvl;
      if (state.player.gold < cost) return state;
      const p = { ...state.player, gold: state.player.gold - cost };
      const newLvl = lvl + 1;
      const newPct = (5 + (newLvl - 1) * 0.1).toFixed(3).replace(/\.?0+$/, '');
      const newDur = Math.floor((600 + (newLvl - 1) * 10) / 60);
      return addLog({ ...state, player: p, burstLevel: newLvl }, `⚡ Burst upgraded to Lv.${newLvl}! (+${newPct}% Dodge, ${newDur}m duration)`, 'system');
    }
    case 'CLEAR_BURST':
      return { ...state, burstExpiry: null };

    case 'TRIGGER_OVERFLOW': {
      const overflowDuration  = 10 * 60 * 1000;
      const exhaustDuration   = 40 * 60 * 1000;
      const overflowExpiry    = Date.now() + overflowDuration;
      const exhaustionExpiry  = Date.now() + exhaustDuration;
      // Overflow Skill XP + leveling (1 XP per activation, same arc as gathering)
      const OVERFLOW_MAX_LVL = 1000;
      const curLvl  = state.overflowLevel ?? 1;
      const newXpRaw = (state.overflowXp ?? 0) + 1;
      const xpReq   = Math.floor(41 * Math.pow(2, curLvl - 1));
      const didLevel = curLvl < OVERFLOW_MAX_LVL && newXpRaw >= xpReq;
      const newLvl  = didLevel ? curLvl + 1 : curLvl;
      const newXp   = didLevel ? newXpRaw - xpReq : newXpRaw;
      const activations = (state.overflowTotalActivations ?? 0) + 1;
      let s = addLog(
        { ...state, overflowExpiry, exhaustionExpiry, overflowLevel: newLvl, overflowXp: newXp, overflowTotalActivations: activations },
        '💥 MASSIVE OVERFLOW TRIGGERED! All damage overkill carries over for 10 min!', 'system'
      );
      s = addLog(s, '⚠ Warning: After Overflow ends, skills are EXHAUSTED for 30 min!', 'system');
      if (didLevel) {
        s = addLog(s, `🌀 Overflow Skill reached Lv.${newLvl}! (+${newLvl}% overkill dmg, +${(newLvl * 0.01).toFixed(3).replace(/\.?0+$/, '')}% trigger chance)`, 'system');
      } else {
        // Show XP progress toward next level so players can see the tracking is live
        const nextReq = Math.floor(41 * Math.pow(2, newLvl - 1));
        s = addLog(s, `🌀 Overflow XP +1 · ${newXp}/${nextReq} to Lv.${newLvl + 1}`, 'system');
      }
      return s;
    }
    case 'CLEAR_OVERFLOW':
      return { ...state, overflowExpiry: null };
    case 'CLEAR_EXHAUSTION':
      return { ...state, exhaustionExpiry: null };

    case 'COLLECT_SKY_MATERIAL': {
      const gained = action.payload.amount;
      const total = (state.skyFortressMaterials ?? 0) + gained;
      return addLog({ ...state, skyFortressMaterials: total }, `🪨 Found ${gained} Skystone Fragment${gained !== 1 ? 's' : ''}! (${total} total)`, 'system');
    }
    case 'UPGRADE_SKY_FORTRESS': {
      const level  = state.skyFortressLevel ?? 0;
      const stones = state.foundationStones ?? 0;
      if (level >= 1000) return addLog(state, '🏰 Sky Fortress is already at maximum level (1000)!', 'system');
      const needed = level === 0 ? 25 : Math.floor(50 * Math.pow(2, level - 1));
      if (stones < needed) return addLog(state, `🏰 Need ${needed.toLocaleString()} Foundation Stones to upgrade (have ${stones.toLocaleString()}).`, 'system');
      const lvNames = ['Ruins','Foundation','Outpost','Stronghold','Citadel','Sky Citadel'];
      const newName = level + 1 < lvNames.length ? lvNames[level + 1] : `Level ${level + 1}`;
      return addLog({ ...state, skyFortressLevel: level + 1, foundationStones: stones - needed }, `🏰 Sky Fortress upgraded to ${newName} (Lv ${level + 1})!`, 'system');
    }
    case 'BUY_FOUNDATION_STONE': {
      const { quantity } = action.payload;
      const bought0 = state.foundationStonesBought ?? 0;
      const res = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };
      const resKeys: (keyof typeof res)[] = ['forest', 'mountain', 'quarry', 'fishing'];
      const resNames: Record<string, string> = { forest: 'Lumber', mountain: 'Ore', quarry: 'Stone', fishing: 'Fish' };
      const resIcons: Record<string, string> = { forest: '🌲', mountain: '⛰️', quarry: '🪨', fishing: '🐟' };
      const stoneCost = (b: number) => b < 100 ? 10_000 : b < 500 ? 50_000 : b < 1000 ? 100_000 : b < 2000 ? 250_000 : 500_000;
      let bought = bought0;
      let gained = 0;
      const spent: Partial<Record<string, number>> = {};
      for (let i = 0; i < quantity; i++) {
        const cost   = stoneCost(bought);
        const chosen = resKeys[bought % resKeys.length]; // sequential: lumber→ore→stone→fish→repeat
        if (res[chosen] < cost) break;
        res[chosen] -= cost;
        spent[chosen] = (spent[chosen] ?? 0) + cost;
        bought++;
        gained++;
      }
      if (gained === 0) {
        const nextRes = resKeys[bought0 % resKeys.length];
        return addLog(state, `🧱 Not enough ${resIcons[nextRes]} ${resNames[nextRes]} — need ${stoneCost(bought0).toLocaleString()} to buy the next stone.`, 'system');
      }
      const spentDesc = Object.entries(spent).map(([k, v]) => `${(v as number).toLocaleString()} ${resNames[k]}`).join(', ');
      const totalStones = (state.foundationStones ?? 0) + gained;
      return addLog(
        { ...state, meadowResources: res, foundationStones: totalStones, foundationStonesBought: bought },
        `🧱 Bought ${gained} Foundation Stone${gained > 1 ? 's' : ''}! (${spentDesc}) — You have ${totalStones.toLocaleString()} stones.`,
        'system'
      );
    }
    case 'BUILD_PORTAL': {
      const { zoneId } = action.payload;
      const cost = PORTAL_COSTS.find(p => p.zoneId === zoneId);
      if (!cost) return state;
      if ((state.portalsBuilt ?? {})[zoneId]) return state;
      if ((state.skyFortressLevel ?? 0) < cost.sfLvReq) return addLog(state, `🌀 Need Sky Fortress Lv ${cost.sfLvReq} to forge this gate.`, 'system');
      if ((state.skyFortressMaterials ?? 0) < cost.sfMats) return addLog(state, `🌀 Need ${cost.sfMats.toLocaleString()} Skystone Fragments (have ${(state.skyFortressMaterials ?? 0).toLocaleString()}).`, 'system');
      if (state.player.gold < cost.gold) return addLog(state, `🌀 Need ${cost.gold.toLocaleString()} gold to forge this gate.`, 'system');
      if ((state.souls ?? 0) < cost.souls) return addLog(state, `🌀 Need ${cost.souls.toLocaleString()} souls to forge this gate.`, 'system');
      const fm = state.fieldMaterials ?? {};
      const mrPortal = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };
      for (const [key, qty] of Object.entries(cost.mats)) {
        const mk = BASE_RES_TO_MEADOW[key];
        // Combine both pools for the affordability check
        const have = mk !== undefined ? (fm[key] ?? 0) + (mrPortal[mk] ?? 0) : (fm[key] ?? 0);
        if (have < qty) {
          const drop = FIELD_DROP_BY_KEY[key];
          const label = drop?.label ?? key.replace(/_/g, ' ');
          return addLog(state, `🌀 Need ${qty.toLocaleString()} ${label} (have ${have.toLocaleString()}).`, 'system');
        }
      }
      const portalsBuilt = { ...(state.portalsBuilt ?? {}), [zoneId]: true };
      const newPlayer = { ...state.player, gold: state.player.gold - cost.gold };
      const newFm = { ...fm };
      const newMr = { ...mrPortal };
      for (const [key, qty] of Object.entries(cost.mats)) {
        const mk = BASE_RES_TO_MEADOW[key];
        if (mk !== undefined) {
          // Exhaust fieldMaterials first, then take remainder from meadowResources
          const fromFm = Math.min(qty, newFm[key] ?? 0);
          newFm[key] = Math.max(0, (newFm[key] ?? 0) - fromFm);
          const remaining = qty - fromFm;
          if (remaining > 0) newMr[mk] = Math.max(0, (newMr[mk] ?? 0) - remaining);
        } else {
          newFm[key] = (newFm[key] ?? 0) - qty;
        }
      }
      return addLog(
        { ...state, player: newPlayer, souls: (state.souls ?? 0) - cost.souls, skyFortressMaterials: (state.skyFortressMaterials ?? 0) - cost.sfMats, fieldMaterials: newFm, meadowResources: newMr, portalsBuilt },
        `🌀 Gate to ${getZoneName(zoneId)} forged! Find it in the Atlas.`,
        'system'
      );
    }
    case 'FIELD_NODE_DISMISS': {
      const remainingNodes = (state.fieldNodes ?? []).filter(n => n.id !== action.payload.id);
      return { ...state, fieldNodes: remainingNodes };
    }
    case 'FIELD_NODE_ACTIVATE': {
      const activatedNodes = (state.fieldNodes ?? []).map(n =>
        n.id === action.payload.id
          ? { ...n, active: true, attemptsLeft: n.attemptsLeft * 2 }
          : { ...n, active: false }
      );
      return { ...state, fieldNodes: activatedNodes };
    }
    case 'FIELD_NODE_GATHER': {
      const fn = (state.fieldNodes ?? []).find(n => n.active);
      if (!fn) return state;
      const nInfo = GATHER_NODE_INFO[fn.type];
      const gType = fn.type as 'forest' | 'mountain' | 'quarry' | 'fishing';
      const gatherActionCounts = {
        forest: 0, mountain: 0, quarry: 0, fishing: 0,
        ...(state.gatherActionCounts ?? {}),
        [gType]: ((state.gatherActionCounts ?? {})[gType] ?? 0) + 1,
      };
      const _drops: { emoji: string; label: string; qty: number; source: string; rarity: string; color: string; outcome?: 'normal' | 'crit' | 'omega' }[] = [];
      // Apply Meadow Tower gathering bonuses — global effect on all gathering of this resource type
      const meadowUpg = (state.zoneUpgrades ?? {})[12] ?? {};
      const fBaseLv = (meadowUpg[`${gType}_base`] ?? 0) as number;
      const fTwinLv = (meadowUpg[`${gType}_twin`] ?? 0) as number;
      const fZerkLv = (meadowUpg[`${gType}_zerk`] ?? 0) as number;
      const fVeinLv = (meadowUpg[`${gType}_vein`] ?? 0) as number;
      const curLvYield = Math.max(1, (state.meadowNodeLevel ?? {})[gType] ?? 1);
      const levelYieldBonus = 1 + curLvYield * 0.001; // +0.1% yield per gather level
      let finalAmount = action.payload.amount + (state.titleGatherYieldBonus ?? 0);
      if (fBaseLv > 0 && finalAmount > 0) finalAmount = finalAmount * (1 + 0.05 * fBaseLv);
      // Twin: use component-rolled result if provided, otherwise roll here (fallback)
      const twinFired = action.payload.twinFired ?? (fTwinLv > 0 && finalAmount > 0 && Math.random() < 0.005 * fTwinLv);
      if (twinFired && finalAmount > 0) finalAmount *= 2;
      // Gather Rush (Zerk upgrade): if a rush is already active from a previous trigger, double yield
      if ((state.meadowRushUntil ?? 0) > Date.now() && finalAmount > 0) finalAmount *= 2;
      // Gather Rage tonic — multiply item yield
      const gatherRageTicksLeft = state.gatherRagePotionTicksLeft ?? 0;
      const gatherRageActive = gatherRageTicksLeft > 0;
      if (gatherRageActive && finalAmount > 0) finalAmount = finalAmount * (state.gatherRagePotionMult ?? 1);
      const nextRageTicks = gatherRageActive ? Math.max(0, gatherRageTicksLeft - 1) : 0;
      // Gathering gear yield bonus
      const { yieldMult: _gearYieldMult } = computeGatheringBonuses(state.gatheringEquipment ?? {});
      if (_gearYieldMult > 1 && finalAmount > 0) finalAmount = finalAmount * _gearYieldMult;
      // Meadow Potion bonus applies to all gathering during event window
      if ((state.meadowPotionExpiry ?? 0) > Date.now() && isMeadowWindowActive() && finalAmount > 0) finalAmount *= 2;
      // Gathering level yield bonus (+0.1% per level)
      if (finalAmount > 0) finalAmount = finalAmount * levelYieldBonus;
      const meadowResources = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };
      const baseKey = FIELD_NODE_DROPS[gType][0].key;
      if (action.payload.materialKey === baseKey) meadowResources[gType] += finalAmount;
      const fieldMaterials = { ...(state.fieldMaterials ?? {}) };
      // T1 base resources are tracked exclusively in meadowResources (see BASE_RES_TO_MEADOW).
      // Do NOT also write them to fieldMaterials or the sidebar/market/inventorium will double-count.
      if (finalAmount > 0 && !BASE_RES_TO_MEADOW[action.payload.materialKey])
        fieldMaterials[action.payload.materialKey] = (fieldMaterials[action.payload.materialKey] ?? 0) + finalAmount;
      // Grant XP to gather skill (tier amount per gather)
      const nodeXp    = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowNodeXp    ?? {}) };
      const nodeLevel = { forest: 1, mountain: 1, quarry: 1, fishing: 1, ...(state.meadowNodeLevel ?? {}) };
      const curLv  = nodeLevel[gType];
      const xpReq  = Math.floor(41 * Math.pow(2, curLv - 1));
      const gatherPotTicks = state.gatherPotionTicksLeft ?? 0;
      const gatherPotActive = gatherPotTicks > 0;
      const gatherPotMult = gatherPotActive ? (state.gatherPotionMult ?? 1) : 1;
      const gatherXpMult = (action.payload.xpMult ?? 1) * gatherPotMult;
      const nextPotTicks = gatherPotActive ? Math.max(0, gatherPotTicks - 1) : 0;
      const levelXpBonus = 1 + curLv * 0.001; // +0.1% XP per gathering level
      const titleGatherXp = state.titleGatherXpBonus ?? 0;
      // 25% of final gathered amount + flat title bonus becomes XP — crits and omega scale naturally
      const xpThisTick = finalAmount * 0.25 * gatherXpMult * levelXpBonus + titleGatherXp;
      const newXp  = nodeXp[gType] + xpThisTick;
      if (newXp >= xpReq) { nodeLevel[gType] = curLv + 1; nodeXp[gType] = newXp - xpReq; }
      else { nodeXp[gType] = newXp; }
      // Discovery: record first time a material is found
      const discoveredMaterials = [...(state.discoveredMaterials ?? [])];
      if (finalAmount > 0 && !discoveredMaterials.includes(action.payload.materialKey)) {
        discoveredMaterials.push(action.payload.materialKey);
      }
      // Rare drop detection: T2-T10 items show popup + award bonus gather XP
      const droppedItem = FIELD_DROP_BY_KEY[action.payload.materialKey];
      let rareDropToast: GameState['rareDropToast'] = state.rareDropToast ?? null;
      if (droppedItem && finalAmount > 0) {
        if (droppedItem.rarity !== 'common') {
          const xpBonus = RARE_DROP_XP_BONUS[droppedItem.rarity] ?? 5;
          const bonusXpNew = nodeXp[gType] + xpBonus;
          const bonusXpReq = Math.floor(41 * Math.pow(2, nodeLevel[gType] - 1));
          if (bonusXpNew >= bonusXpReq) { nodeLevel[gType] += 1; nodeXp[gType] = bonusXpNew - bonusXpReq; }
          else { nodeXp[gType] = bonusXpNew; }
          rareDropToast = { key: droppedItem.key, emoji: droppedItem.emoji, label: droppedItem.label, rarity: droppedItem.rarity, color: droppedItem.color, qty: finalAmount, xpBonus };
        }
        _drops.push({ emoji: droppedItem.emoji, label: droppedItem.label, qty: finalAmount, source: fn.type + ' node', rarity: droppedItem.rarity, color: droppedItem.color, outcome: action.payload.outcome });
      }
      // Rich Vein: extra rare drop roll from Meadow Tower upgrade
      if (fVeinLv > 0 && finalAmount > 0 && Math.random() < 0.005 * fVeinLv) {
        const bonusDrop = rollFieldDrop(gType);
        if (bonusDrop.rarity !== 'common') {
          fieldMaterials[bonusDrop.key] = (fieldMaterials[bonusDrop.key] ?? 0) + 1;
          if (!discoveredMaterials.includes(bonusDrop.key)) discoveredMaterials.push(bonusDrop.key);
          _drops.push({ emoji: bonusDrop.emoji, label: bonusDrop.label, qty: 1, source: fn.type + ' node', rarity: bonusDrop.rarity, color: bonusDrop.color });
          if (!rareDropToast) {
            const xpB = RARE_DROP_XP_BONUS[bonusDrop.rarity] ?? 5;
            rareDropToast = { key: bonusDrop.key, emoji: bonusDrop.emoji, label: bonusDrop.label, rarity: bonusDrop.rarity, color: bonusDrop.color, qty: 1, xpBonus: xpB };
            const bxNew = nodeXp[gType] + xpB;
            const bxReq = Math.floor(41 * Math.pow(2, nodeLevel[gType] - 1));
            if (bxNew >= bxReq) { nodeLevel[gType] += 1; nodeXp[gType] = bxNew - bxReq; }
            else { nodeXp[gType] = bxNew; }
          }
        }
      }
      // Gather Blitz tonic — bonus rare-drop rolls per gather tick
      const gatherBlitzTicksLeft = state.gatherBlitzPotionTicksLeft ?? 0;
      const gatherBlitzActive = gatherBlitzTicksLeft > 0;
      const blitzRolls = gatherBlitzActive ? (state.gatherBlitzPotionRolls ?? 0) : 0;
      for (let _gbr = 0; _gbr < blitzRolls; _gbr++) {
        const blitzDrop = rollFieldDrop(gType);
        fieldMaterials[blitzDrop.key] = (fieldMaterials[blitzDrop.key] ?? 0) + 1;
        if (!discoveredMaterials.includes(blitzDrop.key)) discoveredMaterials.push(blitzDrop.key);
        if (blitzDrop.rarity !== 'common') {
          const xpBB = RARE_DROP_XP_BONUS[blitzDrop.rarity] ?? 5;
          const bxNew2 = nodeXp[gType] + xpBB;
          const bxReq2 = Math.floor(41 * Math.pow(2, nodeLevel[gType] - 1));
          if (bxNew2 >= bxReq2) { nodeLevel[gType] += 1; nodeXp[gType] = bxNew2 - bxReq2; }
          else { nodeXp[gType] = bxNew2; }
          if (!rareDropToast) rareDropToast = { key: blitzDrop.key, emoji: blitzDrop.emoji, label: blitzDrop.label, rarity: blitzDrop.rarity, color: blitzDrop.color, qty: 1, xpBonus: xpBB };
          _drops.push({ emoji: blitzDrop.emoji, label: blitzDrop.label, qty: 1, source: fn.type + ' node (blitz)', rarity: blitzDrop.rarity, color: blitzDrop.color });
        }
      }
      const nextBlitzTicks = gatherBlitzActive ? Math.max(0, gatherBlitzTicksLeft - 1) : 0;
      // Zerk Rush: chance to trigger 2-min rush from any gather of this type
      let meadowRushUntil = state.meadowRushUntil ?? 0;
      if (fZerkLv > 0 && meadowRushUntil < Date.now() && Math.random() < 0.003 * fZerkLv) {
        meadowRushUntil = Date.now() + 120_000;
      }
      const newLeft = fn.attemptsLeft - 1;
      const newGathered = fn.gathered + (action.payload.materialKey === baseKey ? finalAmount : 0);
      // Gathering gear drop: 5% per tick from any field node (combat or Meadow)
      const gatheringBag = [...(state.gatheringBag ?? [])];
      if (Math.random() < 0.05) {
        const dropped = rollRandomGatheringGear();
        const existingIdx = gatheringBag.findIndex(b => b.id === dropped.id && (b.plusLevel ?? 0) === 0);
        if (existingIdx >= 0) gatheringBag[existingIdx] = { ...gatheringBag[existingIdx], qty: gatheringBag[existingIdx].qty + 1 };
        else gatheringBag.push({ id: dropped.id, qty: 1, plusLevel: 0 });
        _drops.push({ emoji: dropped.emoji, label: dropped.name, qty: 1, source: fn.type + ' node', rarity: dropped.rarity, color: dropped.color });
      }
      let s = state;
      // Bound Gem drop chance on gather
      let gatherBoundGems = state.boundGems ?? 0;
      if (Math.random() < 0.0000001) {
        gatherBoundGems += 1;
        s = addLog(s, `🔮 A Bound Gem appeared while gathering!`, 'system');
        _drops.push({ emoji: '🔮', label: 'Bound Gem', qty: 1, source: fn.type + ' node', rarity: 'legendary', color: '#a78bfa' });
      }
      for (const d of _drops) s = addDrop(s, d.emoji, d.label, d.qty, d.source, d.rarity, d.color, d.outcome);
      s = addDrop(s, '⭐', `+${xpThisTick.toFixed(3).replace(/\.?0+$/, '')} ${gType.charAt(0).toUpperCase() + gType.slice(1)} Gather XP`, 1, fn.type + ' node', 'common', '#a3e635');
      const gatherLevelUpToast: GameState['gatherLevelUpToast'] = nodeLevel[gType] > curLv
        ? { nodeType: gType, newLevel: nodeLevel[gType] }
        : (state.gatherLevelUpToast ?? null);
      if (newLeft <= 0) {
        const tierDef = FIELD_NODE_TIERS[fn.tier - 1];
        s = addLog(s, `${nInfo.emoji} The ${tierDef.label} node is exhausted! Total: ${newGathered} ${nInfo.resource}.`, 'system');
        return { ...s, boundGems: gatherBoundGems, fieldNodes: (state.fieldNodes ?? []).filter(n => n.id !== fn.id), meadowResources, fieldMaterials, discoveredMaterials, meadowNodeXp: nodeXp, meadowNodeLevel: nodeLevel, rareDropToast, gatherLevelUpToast, meadowRushUntil, gatherPotionTicksLeft: nextPotTicks, gatherPotionMult: nextPotTicks <= 0 ? 1 : state.gatherPotionMult, gatherRagePotionTicksLeft: nextRageTicks, gatherRagePotionMult: nextRageTicks <= 0 ? 1 : state.gatherRagePotionMult, gatherBlitzPotionTicksLeft: nextBlitzTicks, gatherBlitzPotionRolls: nextBlitzTicks <= 0 ? 0 : state.gatherBlitzPotionRolls, gatheringBag, gatherActionCounts };
      }
      return { ...s, boundGems: gatherBoundGems, fieldNodes: (state.fieldNodes ?? []).map(n => n.id === fn.id ? { ...n, attemptsLeft: newLeft, gathered: newGathered } : n), meadowResources, fieldMaterials, discoveredMaterials, meadowNodeXp: nodeXp, meadowNodeLevel: nodeLevel, rareDropToast, gatherLevelUpToast, meadowRushUntil, gatherPotionTicksLeft: nextPotTicks, gatherPotionMult: nextPotTicks <= 0 ? 1 : state.gatherPotionMult, gatherRagePotionTicksLeft: nextRageTicks, gatherRagePotionMult: nextRageTicks <= 0 ? 1 : state.gatherRagePotionMult, gatherBlitzPotionTicksLeft: nextBlitzTicks, gatherBlitzPotionRolls: nextBlitzTicks <= 0 ? 0 : state.gatherBlitzPotionRolls, gatheringBag, gatherActionCounts };
    }
    case 'FIELD_NODE_LEAVE':
      return { ...state, fieldNodes: (state.fieldNodes ?? []).map(n => ({ ...n, active: false })) };
    case 'FIELD_NODE_EXPIRE':
      return { ...state, fieldNodes: (state.fieldNodes ?? []).filter(n => n.id !== action.payload.id) };

    case 'EQUIP_GATHER_GEAR': {
      const { id: _ggId, plusLevel: _ggPl } = action.payload;
      const _ggDef = GATHERING_GEAR_BY_ID[_ggId];
      if (!_ggDef) return state;
      const _ggBag = [...(state.gatheringBag ?? [])];
      const _ggIdx = _ggBag.findIndex(b => b.id === _ggId && (b.plusLevel ?? 0) === _ggPl);
      if (_ggIdx < 0) return state; // not in bag
      // Return currently equipped gathering item (same slot) to bag
      const _ggCur = ((state.gatheringEquipment ?? {}) as Record<string, { id: string; plusLevel: number } | undefined>)[_ggDef.slot];
      if (_ggCur && (_ggCur.id !== _ggId || _ggCur.plusLevel !== _ggPl)) {
        const _ggBackIdx = _ggBag.findIndex(b => b.id === _ggCur.id && (b.plusLevel ?? 0) === _ggCur.plusLevel);
        if (_ggBackIdx >= 0) _ggBag[_ggBackIdx] = { ..._ggBag[_ggBackIdx], qty: _ggBag[_ggBackIdx].qty + 1 };
        else _ggBag.push({ id: _ggCur.id, qty: 1, plusLevel: _ggCur.plusLevel });
      }
      // Remove 1 from bag
      if (_ggBag[_ggIdx].qty <= 1) _ggBag.splice(_ggIdx, 1);
      else _ggBag[_ggIdx] = { ..._ggBag[_ggIdx], qty: _ggBag[_ggIdx].qty - 1 };
      const _ggEquip = { ...(state.gatheringEquipment ?? {}), [_ggDef.slot]: { id: _ggId, plusLevel: _ggPl } };
      // Slots are shared — kick out any crafted piece occupying this slot.
      // gathering "tool" shares with crafted "weapon"; all others share by name.
      const _ggCraftSlot = (_ggDef.slot === 'tool' ? 'weapon' : _ggDef.slot) as import('./types').CraftedGearSlot;
      const _ggCE = (state.craftedEquipment ?? {}) as Record<string, { typeId: string; tier: number; plusLevel?: number } | undefined>;
      const _ggCraftCur = _ggCE[_ggCraftSlot];
      let craftedEquipment: typeof state.craftedEquipment = state.craftedEquipment ?? {};
      let craftedBag = state.craftedBag ?? [];
      let p = { ...state.player };
      if (_ggCraftCur) {
        // Return crafted piece to crafted bag
        const _ggCB = [...craftedBag];
        const _ggCBi = _ggCB.findIndex(b => b.slot === _ggCraftSlot && b.typeId === _ggCraftCur.typeId && b.tier === _ggCraftCur.tier && (b.plusLevel ?? 0) === (_ggCraftCur.plusLevel ?? 0));
        if (_ggCBi >= 0) _ggCB[_ggCBi] = { ..._ggCB[_ggCBi], qty: _ggCB[_ggCBi].qty + 1 };
        else _ggCB.push({ slot: _ggCraftSlot, typeId: _ggCraftCur.typeId, tier: _ggCraftCur.tier, qty: 1, plusLevel: _ggCraftCur.plusLevel ?? 0 });
        craftedBag = _ggCB;
        // Adjust HP from removed crafted piece
        const _ggCDef = getGearDef(_ggCraftSlot, _ggCraftCur.typeId, _ggCraftCur.tier);
        const _ggCHp = (_ggCDef?.stats.hp ?? 0) * (1 + (_ggCraftCur.plusLevel ?? 0) * 0.05);
        if (_ggCHp > 0) {
          p.maxHp = Math.max(p.maxHp - _ggCHp, 1);
          p.hp = Math.min(p.hp, p.maxHp);
        }
        const _ggNewCE = { ..._ggCE } as Record<string, { typeId: string; tier: number; plusLevel?: number } | undefined>;
        delete _ggNewCE[_ggCraftSlot];
        craftedEquipment = _ggNewCE;
      }
      const _ggPlStr = _ggPl > 0 ? ` +${_ggPl}` : '';
      return addLog({ ...state, player: p, gatheringBag: _ggBag, gatheringEquipment: _ggEquip, craftedEquipment, craftedBag }, `✅ Equipped ${_ggDef.name}${_ggPlStr}!`, 'system');
    }

    case 'UNEQUIP_GATHER_GEAR': {
      const { slot: _ugSlot } = action.payload;
      const _ugEquip = (state.gatheringEquipment ?? {}) as Record<string, { id: string; plusLevel: number } | undefined>;
      const _ugCur = _ugEquip[_ugSlot];
      if (!_ugCur) return state;
      const _ugDef = GATHERING_GEAR_BY_ID[_ugCur.id];
      const _ugBag = [...(state.gatheringBag ?? [])];
      const _ugBagIdx = _ugBag.findIndex(b => b.id === _ugCur.id && (b.plusLevel ?? 0) === _ugCur.plusLevel);
      if (_ugBagIdx >= 0) _ugBag[_ugBagIdx] = { ..._ugBag[_ugBagIdx], qty: _ugBag[_ugBagIdx].qty + 1 };
      else _ugBag.push({ id: _ugCur.id, qty: 1, plusLevel: _ugCur.plusLevel });
      const _ugNewEquip = { ...(state.gatheringEquipment ?? {}) } as Record<string, { id: string; plusLevel: number } | undefined>;
      delete _ugNewEquip[_ugSlot];
      const _ugPlStr = _ugCur.plusLevel > 0 ? ` +${_ugCur.plusLevel}` : '';
      return addLog({ ...state, gatheringBag: _ugBag, gatheringEquipment: _ugNewEquip }, `🎒 Unequipped ${_ugDef?.name ?? _ugSlot}${_ugPlStr}`, 'system');
    }

    case 'ENCHANT_GATHER_GEAR': {
      const { id: _egId, plusLevel: _egPl } = action.payload;
      const _egDef = GATHERING_GEAR_BY_ID[_egId];
      if (!_egDef) return state;
      const _egBag = [...(state.gatheringBag ?? [])];
      const _egIdx = _egBag.findIndex(b => b.id === _egId && (b.plusLevel ?? 0) === _egPl);
      if (_egIdx < 0 || _egBag[_egIdx].qty < 5) return state;
      // Gold cost: 100,000 × target plus level
      const _egGoldCost = (_egPl + 1) * 100_000;
      if (state.player.gold < _egGoldCost) return state;
      // Same success curve as ENCHANT_GEAR
      const _egEncLvl = state.player.enchanterLevel ?? 1;
      let _egBase: number;
      if (_egPl <= 4)       _egBase = 0.25;
      else if (_egPl <= 9)  _egBase = 0.20;
      else if (_egPl <= 19) _egBase = 0.15;
      else if (_egPl <= 29) _egBase = 0.10;
      else if (_egPl <= 49) _egBase = 0.05;
      else                   _egBase = 0.025;
      const _egChance = Math.min(1, _egBase + (_egEncLvl - 1) * 0.0025);
      // Consume 5 copies + deduct gold
      if (_egBag[_egIdx].qty <= 5) _egBag.splice(_egIdx, 1);
      else _egBag[_egIdx] = { ..._egBag[_egIdx], qty: _egBag[_egIdx].qty - 5 };
      const _egPlStr = _egPl > 0 ? ` +${_egPl}` : '';
      const _egName = `${_egDef.name}${_egPlStr}`;
      const _egSuccess = Math.random() < _egChance;
      const _egLogBase = { ts: Date.now(), itemName: _egName, itemEmoji: _egDef.emoji, fromPl: _egPl, goldSpent: _egGoldCost, kind: 'gathering' as const };
      const _egNewLog = [{ ..._egLogBase, success: _egSuccess }, ...(state.enchantLog ?? [])].slice(0, 100);
      if (_egSuccess) {
        const _egNewPl = _egPl + 1;
        const _egExist = _egBag.findIndex(b => b.id === _egId && (b.plusLevel ?? 0) === _egNewPl);
        if (_egExist >= 0) _egBag[_egExist] = { ..._egBag[_egExist], qty: _egBag[_egExist].qty + 1 };
        else _egBag.push({ id: _egId, qty: 1, plusLevel: _egNewPl });
        const _egNewEncLvl = _egEncLvl + 1;
        const player = { ...state.player, enchanterLevel: _egNewEncLvl, gold: state.player.gold - _egGoldCost };
        const enchantModal = { success: true, itemName: _egName, itemEmoji: _egDef.emoji, fromPl: _egPl, newPlusLevel: _egNewPl, goldSpent: _egGoldCost, kind: 'gathering' as const, ts: Date.now() };
        return addLog({ ...state, player, gatheringBag: _egBag, enchantModal, enchantLog: _egNewLog, enchantResultToast: null },
          `✨ Enchant SUCCESS! ${_egDef.emoji} ${_egName} → +${_egNewPl}! Enchanter Lv.${_egNewEncLvl}!`, 'level-up');
      } else {
        const player = { ...state.player, gold: state.player.gold - _egGoldCost };
        const enchantModal = { success: false, itemName: _egName, itemEmoji: _egDef.emoji, fromPl: _egPl, goldSpent: _egGoldCost, kind: 'gathering' as const, ts: Date.now() };
        return addLog({ ...state, player, gatheringBag: _egBag, enchantModal, enchantLog: _egNewLog, enchantResultToast: null },
          `💔 Enchant FAILED. ${_egDef.emoji} ${_egName} — 5 copies consumed.`, 'system');
      }
    }

    // ── Gear Sets ───────────────────────────────────────────────────────────
    case 'SAVE_GEAR_SET': {
      const { index: _gsIdx, name: _gsName } = action.payload;
      const _gsSets: (import('./types').GearSet | null)[] = [...(state.gearSets ?? [null, null, null, null])];
      while (_gsSets.length < 4) _gsSets.push(null);
      _gsSets[_gsIdx] = {
        name: _gsName,
        craftedEquipment:  { ...(state.craftedEquipment ?? {}) },
        gatheringEquipment: { ...(state.gatheringEquipment ?? {}) },
      };
      return { ...state, gearSets: _gsSets };
    }

    case 'LOAD_GEAR_SET': {
      const { index: _lgIdx } = action.payload;
      const _lgSet = (state.gearSets ?? [])[_lgIdx];
      if (!_lgSet) return state;

      const _lgCS: ('weapon' | 'armor' | 'ring' | 'necklace' | 'talisman')[] = ['weapon', 'armor', 'ring', 'necklace', 'talisman'];
      const _lgGS: GatheringGearSlot[] = ['tool', 'armor', 'ring', 'necklace', 'talisman'];
      const _lgCurCE = (state.craftedEquipment ?? {}) as Record<string, { typeId: string; tier: number; plusLevel?: number } | undefined>;
      const _lgCurGE = (state.gatheringEquipment ?? {}) as Record<string, { id: string; plusLevel: number } | undefined>;

      // Build combined pool: bag + all currently equipped returned to bag
      const _lgCraftPool: CraftedBagItem[] = (state.craftedBag ?? []).map(b => ({ ...b }));
      for (const _lgSlot of _lgCS) {
        const _lgCur = _lgCurCE[_lgSlot];
        if (!_lgCur) continue;
        const _lgPl = _lgCur.plusLevel ?? 0;
        const _lgI = _lgCraftPool.findIndex(b => b.slot === _lgSlot && b.typeId === _lgCur.typeId && b.tier === _lgCur.tier && (b.plusLevel ?? 0) === _lgPl);
        if (_lgI >= 0) _lgCraftPool[_lgI] = { ..._lgCraftPool[_lgI], qty: _lgCraftPool[_lgI].qty + 1 };
        else _lgCraftPool.push({ slot: _lgSlot, typeId: _lgCur.typeId, tier: _lgCur.tier, qty: 1, plusLevel: _lgPl });
      }
      const _lgGatherPool: GatheringBagItem[] = (state.gatheringBag ?? []).map(b => ({ ...b }));
      for (const _lgSlot of _lgGS) {
        const _lgCur = _lgCurGE[_lgSlot];
        if (!_lgCur) continue;
        const _lgI = _lgGatherPool.findIndex(b => b.id === _lgCur.id && b.plusLevel === _lgCur.plusLevel);
        if (_lgI >= 0) _lgGatherPool[_lgI] = { ..._lgGatherPool[_lgI], qty: _lgGatherPool[_lgI].qty + 1 };
        else _lgGatherPool.push({ id: _lgCur.id, qty: 1, plusLevel: _lgCur.plusLevel });
      }

      // Equip from saved set — take from pool
      const _lgSavedCE = _lgSet.craftedEquipment as Record<string, { typeId: string; tier: number; plusLevel?: number } | undefined>;
      const _lgSavedGE = _lgSet.gatheringEquipment as Record<string, { id: string; plusLevel: number } | undefined>;
      const _lgNewCE: Record<string, { typeId: string; tier: number; plusLevel: number }> = {};
      const _lgNewGE: Record<string, { id: string; plusLevel: number }> = {};

      for (const _lgSlot of _lgCS) {
        const _lgSv = _lgSavedCE[_lgSlot];
        if (!_lgSv) continue;
        const _lgPl = _lgSv.plusLevel ?? 0;
        const _lgI = _lgCraftPool.findIndex(b => b.slot === _lgSlot && b.typeId === _lgSv.typeId && b.tier === _lgSv.tier && (b.plusLevel ?? 0) === _lgPl);
        if (_lgI < 0) continue;
        if (_lgCraftPool[_lgI].qty <= 1) _lgCraftPool.splice(_lgI, 1);
        else _lgCraftPool[_lgI] = { ..._lgCraftPool[_lgI], qty: _lgCraftPool[_lgI].qty - 1 };
        _lgNewCE[_lgSlot] = { typeId: _lgSv.typeId, tier: _lgSv.tier, plusLevel: _lgPl };
      }
      for (const _lgSlot of _lgGS) {
        const _lgSv = _lgSavedGE[_lgSlot];
        if (!_lgSv) continue;
        const _lgI = _lgGatherPool.findIndex(b => b.id === _lgSv.id && b.plusLevel === _lgSv.plusLevel);
        if (_lgI < 0) continue;
        if (_lgGatherPool[_lgI].qty <= 1) _lgGatherPool.splice(_lgI, 1);
        else _lgGatherPool[_lgI] = { ..._lgGatherPool[_lgI], qty: _lgGatherPool[_lgI].qty - 1 };
        _lgNewGE[_lgSlot] = { id: _lgSv.id, plusLevel: _lgSv.plusLevel };
      }

      // HP delta from crafted gear change
      let _lgP = { ...state.player };
      let _lgOldHp = 0, _lgNewHp = 0;
      for (const _lgSlot of _lgCS) {
        const _lgOld = _lgCurCE[_lgSlot];
        if (_lgOld) { const _lgDef = getGearDef(_lgSlot as any, _lgOld.typeId, _lgOld.tier); _lgOldHp += Math.round((_lgDef?.stats.hp ?? 0) * (1 + (_lgOld.plusLevel ?? 0) * 0.05)); }
        const _lgNw = _lgNewCE[_lgSlot];
        if (_lgNw) { const _lgDef = getGearDef(_lgSlot as any, _lgNw.typeId, _lgNw.tier); _lgNewHp += Math.round((_lgDef?.stats.hp ?? 0) * (1 + _lgNw.plusLevel * 0.05)); }
      }
      const _lgHpDelta = _lgNewHp - _lgOldHp;
      if (_lgHpDelta !== 0) {
        _lgP.maxHp = Math.max(_lgP.hp, _lgP.maxHp + _lgHpDelta);
        if (_lgHpDelta > 0) _lgP.hp = Math.min(_lgP.maxHp, _lgP.hp + _lgHpDelta * 0.5);
        else _lgP.hp = Math.min(_lgP.hp, _lgP.maxHp);
      }

      return addLog(
        { ...state, player: _lgP, craftedEquipment: _lgNewCE, craftedBag: _lgCraftPool, gatheringEquipment: _lgNewGE, gatheringBag: _lgGatherPool },
        `🎽 Loaded gear set "${_lgSet.name}"`, 'system'
      );
    }

    case 'DELETE_GEAR_SET': {
      const { index: _dgIdx } = action.payload;
      const _dgSets = [...(state.gearSets ?? [null, null, null, null])];
      while (_dgSets.length < 4) _dgSets.push(null);
      _dgSets[_dgIdx] = null;
      return { ...state, gearSets: _dgSets };
    }

    case 'ZONE_TOWER_UPGRADE': {
      const { zoneId, upgradeKey } = action.payload;
      const upg = ZONE_TOWER_UPGRADES.find(u => u.key === upgradeKey);
      if (!upg) return state;
      const curZoneUpgrades = state.zoneUpgrades ?? {};
      const curZoneMap = curZoneUpgrades[zoneId] ?? {};
      const curLevel = curZoneMap[upgradeKey] ?? 0;
      if (curLevel >= upg.maxLevel) return state;
      const cost = upg.getCost(curLevel);
      if (state.player.gold < cost.gold) return state;
      if (cost.souls && (state.souls ?? 0) < cost.souls) return state;
      const fm = { ...(state.fieldMaterials ?? {}) };
      const mr = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };
      for (const mat of cost.mats) {
        const mk = BASE_RES_TO_MEADOW[mat.key];
        // Combine both pools for the affordability check
        const have = mk !== undefined ? (fm[mat.key] ?? 0) + (mr[mk] ?? 0) : (fm[mat.key] ?? 0);
        if (have < mat.qty) return state;
      }
      for (const mat of cost.mats) {
        const mk = BASE_RES_TO_MEADOW[mat.key];
        if (mk !== undefined) {
          // Exhaust fieldMaterials first, then take the remainder from meadowResources
          const fromFm = Math.min(mat.qty, fm[mat.key] ?? 0);
          fm[mat.key] = Math.max(0, (fm[mat.key] ?? 0) - fromFm);
          const remaining = mat.qty - fromFm;
          if (remaining > 0) mr[mk] = Math.max(0, (mr[mk] ?? 0) - remaining);
        } else {
          fm[mat.key] = Math.max(0, (fm[mat.key] ?? 0) - mat.qty);
        }
      }
      const player = { ...state.player, gold: state.player.gold - cost.gold };
      const souls = cost.souls ? (state.souls ?? 0) - cost.souls : (state.souls ?? 0);
      const newZoneMap = { ...curZoneMap, [upgradeKey]: curLevel + 1 };
      const zoneUpgrades = { ...curZoneUpgrades, [zoneId]: newZoneMap };
      return addLog(
        { ...state, player, souls, fieldMaterials: fm, meadowResources: mr, zoneUpgrades },
        `🏰 ${upg.emoji} ${upg.label} upgraded to level ${curLevel + 1} in ${getZoneName(zoneId)}!`,
        'system'
      );
    }
    case 'START_GATHER': {
      if (state.meadowActiveNode) return state;
      return { ...state, meadowActiveNode: action.payload.node, meadowGatherStart: Date.now() };
    }
    case 'CANCEL_MEADOW_GATHER':
      return { ...state, meadowActiveNode: null, meadowGatherStart: null };
    case 'MEADOW_GLOBAL_GOAL_MET':
      return addLog(
        { ...state, meadowActiveNode: null, meadowGatherStart: null, meadowGatherCount: 0,
          zone: { zoneId: 0, killsInZone: 0 }, phase: 'idle' },
        '🌿 Community gathering goal reached! Everyone returns to Dark Woods…', 'zone'
      );
    case 'COMPLETE_GATHER': {
      const node = state.meadowActiveNode as 'forest' | 'mountain' | 'quarry' | 'fishing' | null;
      if (!node) return state;
      const { amount, success, outcome: gatherOutcome } = action.payload;
      const newGatherCount = (state.meadowGatherCount ?? 0) + 1;

      if (!success) {
        return { ...state, meadowActiveNode: null, meadowGatherStart: null, meadowGatherCount: newGatherCount };
      }
      const nodeLevel  = { forest: 1, mountain: 1, quarry: 1, fishing: 1, ...(state.meadowNodeLevel ?? {}) };
      const nodeXp     = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowNodeXp    ?? {}) };
      const resources  = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };
      const level      = nodeLevel[node];
      const xpRequired = Math.floor(41 * Math.pow(2, level - 1));
      // Apply Meadow Tower gathering bonuses for this specific node
      const meadowUpg = (state.zoneUpgrades ?? {})[12] ?? {};
      const baseLv = (meadowUpg[`${node}_base`] ?? 0) as number;
      const twinLv = (meadowUpg[`${node}_twin`] ?? 0) as number;
      const zerkLv = (meadowUpg[`${node}_zerk`] ?? 0) as number;
      const veinLv = (meadowUpg[`${node}_vein`] ?? 0) as number;
      let finalAmount = amount + (state.titleGatherYieldBonus ?? 0);
      if (baseLv > 0) finalAmount = finalAmount * (1 + 0.05 * baseLv);
      const twinFired = action.payload.twinFired ?? (twinLv > 0 && Math.random() < 0.005 * twinLv);
      if (twinFired) finalAmount *= 2;
      // Potion x2 bonus: active Meadow Potion + event window active
      if ((state.meadowPotionExpiry ?? 0) > Date.now() && isMeadowWindowActive()) finalAmount *= 2;
      // Gather Rage tonic — multiply item yield
      const cgRageTicksLeft = state.gatherRagePotionTicksLeft ?? 0;
      const cgRageActive = cgRageTicksLeft > 0;
      if (cgRageActive && finalAmount > 0) finalAmount = finalAmount * (state.gatherRagePotionMult ?? 1);
      const cgNextRageTicks = cgRageActive ? Math.max(0, cgRageTicksLeft - 1) : 0;
      // Gathering gear yield bonus
      const { yieldMult: _cgGearYieldMult } = computeGatheringBonuses(state.gatheringEquipment ?? {});
      if (_cgGearYieldMult > 1 && finalAmount > 0) finalAmount = finalAmount * _cgGearYieldMult;
      // XP = 25% of final gathered amount + flat title bonus — crits (×2) and omega (×15) scale naturally
      const gatherXpMult = action.payload.xpMult ?? 1;
      const levelXpBonus2 = 1 + level * 0.001; // +0.1% XP per gathering level
      const titleGatherXp2 = state.titleGatherXpBonus ?? 0;
      // Gather XP Tonic — also applies to meadow gathers
      const cgPotTicksLeft = state.gatherPotionTicksLeft ?? 0;
      const cgPotActive    = cgPotTicksLeft > 0;
      const cgPotMult      = cgPotActive ? (state.gatherPotionMult ?? 1) : 1;
      const cgNextPotTicks = cgPotActive ? Math.max(0, cgPotTicksLeft - 1) : 0;
      const xpThisTick2   = finalAmount * 0.25 * gatherXpMult * levelXpBonus2 * cgPotMult + titleGatherXp2;
      const newXp      = nodeXp[node] + xpThisTick2;
      let newLevel     = level;
      let finalXp      = newXp;
      if (newXp >= xpRequired) { newLevel = level + 1; finalXp = 0; }
      nodeLevel[node]  = newLevel;
      nodeXp[node]     = finalXp;
      resources[node]  += finalAmount;
      const rNames      = { forest: 'Lumber', mountain: 'Ore', quarry: 'Stone', fishing: 'Fish' };
      const rNodeEmoji  = { forest: '🌲', mountain: '⛰️', quarry: '🪨', fishing: '🐟' };
      const rNodeColor  = { forest: '#4ade80', mountain: '#94a3b8', quarry: '#fb923c', fishing: '#38bdf8' };
      const lvlMsg  = newLevel > level ? ` 🎉 ${node.charAt(0).toUpperCase() + node.slice(1)} node Lv ${newLevel}!` : '';
      const twinMsg = twinFired ? ' ⚡ Twin!' : '';
      // Roll rare drop bonus (1% chance per meadow gather — T2-T10 only)
      const meadowRareDrop = rollFieldDrop(node);
      const fieldMaterials = { ...(state.fieldMaterials ?? {}) };
      const discoveredMaterials = [...(state.discoveredMaterials ?? [])];
      let rareDropToast: GameState['rareDropToast'] = null;
      const _drops: { emoji: string; label: string; qty: number; source: string; rarity: string; color: string; outcome?: 'normal' | 'crit' | 'omega' }[] = [];
      // Always log the base resource yield
      if (finalAmount > 0) {
        _drops.push({ emoji: rNodeEmoji[node], label: rNames[node], qty: finalAmount, source: node + ' meadow', rarity: 'common', color: rNodeColor[node], outcome: gatherOutcome });
      }
      if (meadowRareDrop.rarity !== 'common') {
        fieldMaterials[meadowRareDrop.key] = (fieldMaterials[meadowRareDrop.key] ?? 0) + 1;
        if (!discoveredMaterials.includes(meadowRareDrop.key)) discoveredMaterials.push(meadowRareDrop.key);
        const xpBonus = RARE_DROP_XP_BONUS[meadowRareDrop.rarity] ?? 5;
        rareDropToast = { key: meadowRareDrop.key, emoji: meadowRareDrop.emoji, label: meadowRareDrop.label, rarity: meadowRareDrop.rarity, color: meadowRareDrop.color, qty: 1, xpBonus };
        _drops.push({ emoji: meadowRareDrop.emoji, label: meadowRareDrop.label, qty: 1, source: node + ' meadow', rarity: meadowRareDrop.rarity, color: meadowRareDrop.color });
        const bonusXpNew = nodeXp[node] + xpBonus;
        const bonusXpReq = Math.floor(41 * Math.pow(2, nodeLevel[node] - 1));
        if (bonusXpNew >= bonusXpReq) { nodeLevel[node] += 1; nodeXp[node] = bonusXpNew - bonusXpReq; }
        else { nodeXp[node] = bonusXpNew; }
      }
      // Rich Vein — extra rare drop roll (additive chance per upgrade level)
      if (veinLv > 0 && Math.random() < 0.005 * veinLv) {
        const bonusDrop = rollFieldDrop(node);
        if (bonusDrop.rarity !== 'common') {
          fieldMaterials[bonusDrop.key] = (fieldMaterials[bonusDrop.key] ?? 0) + 1;
          if (!discoveredMaterials.includes(bonusDrop.key)) discoveredMaterials.push(bonusDrop.key);
          const xpBonus2 = RARE_DROP_XP_BONUS[bonusDrop.rarity] ?? 5;
          _drops.push({ emoji: bonusDrop.emoji, label: bonusDrop.label, qty: 1, source: node + ' meadow', rarity: bonusDrop.rarity, color: bonusDrop.color });
          if (!rareDropToast) rareDropToast = { key: bonusDrop.key, emoji: bonusDrop.emoji, label: bonusDrop.label, rarity: bonusDrop.rarity, color: bonusDrop.color, qty: 1, xpBonus: xpBonus2 };
          const bxNew = nodeXp[node] + xpBonus2;
          const bxReq = Math.floor(41 * Math.pow(2, nodeLevel[node] - 1));
          if (bxNew >= bxReq) { nodeLevel[node] += 1; nodeXp[node] = bxNew - bxReq; }
          else { nodeXp[node] = bxNew; }
        }
      }
      // Gather Blitz tonic — bonus rare-drop rolls per meadow gather tick
      const cgBlitzTicksLeft = state.gatherBlitzPotionTicksLeft ?? 0;
      const cgBlitzActive = cgBlitzTicksLeft > 0;
      const cgBlitzRolls = cgBlitzActive ? (state.gatherBlitzPotionRolls ?? 0) : 0;
      for (let _gbr = 0; _gbr < cgBlitzRolls; _gbr++) {
        const blitzDrop = rollFieldDrop(node);
        fieldMaterials[blitzDrop.key] = (fieldMaterials[blitzDrop.key] ?? 0) + 1;
        if (!discoveredMaterials.includes(blitzDrop.key)) discoveredMaterials.push(blitzDrop.key);
        if (blitzDrop.rarity !== 'common') {
          const xpBB = RARE_DROP_XP_BONUS[blitzDrop.rarity] ?? 5;
          const bxNew2 = nodeXp[node] + xpBB;
          const bxReq2 = Math.floor(41 * Math.pow(2, nodeLevel[node] - 1));
          if (bxNew2 >= bxReq2) { nodeLevel[node] += 1; nodeXp[node] = bxNew2 - bxReq2; }
          else { nodeXp[node] = bxNew2; }
          if (!rareDropToast) rareDropToast = { key: blitzDrop.key, emoji: blitzDrop.emoji, label: blitzDrop.label, rarity: blitzDrop.rarity, color: blitzDrop.color, qty: 1, xpBonus: xpBB };
          _drops.push({ emoji: blitzDrop.emoji, label: blitzDrop.label, qty: 1, source: node + ' meadow (blitz)', rarity: blitzDrop.rarity, color: blitzDrop.color });
        }
      }
      const cgNextBlitzTicks = cgBlitzActive ? Math.max(0, cgBlitzTicksLeft - 1) : 0;
      // Zerk Rush — chance to trigger 2-min turbo mode (3s ticks) for this node
      let meadowRushUntil = state.meadowRushUntil ?? 0;
      if (zerkLv > 0 && meadowRushUntil < Date.now() && Math.random() < 0.003 * zerkLv) {
        meadowRushUntil = Date.now() + 120_000;
      }
      // Gathering gear drop: 5% per meadow gather tick (all node types)
      const gatheringBag = [...(state.gatheringBag ?? [])];
      if (Math.random() < 0.05) {
        const dropped = rollRandomGatheringGear();
        const existingIdx = gatheringBag.findIndex(b => b.id === dropped.id && (b.plusLevel ?? 0) === 0);
        if (existingIdx >= 0) gatheringBag[existingIdx] = { ...gatheringBag[existingIdx], qty: gatheringBag[existingIdx].qty + 1 };
        else gatheringBag.push({ id: dropped.id, qty: 1, plusLevel: 0 });
        _drops.push({ emoji: dropped.emoji, label: dropped.name, qty: 1, source: node + ' meadow', rarity: dropped.rarity, color: dropped.color });
      }
      // Bound Gem drop chance on meadow gather
      let meadowBoundGems = state.boundGems ?? 0;
      if (Math.random() < 0.0000001) {
        meadowBoundGems += 1;
        _drops.push({ emoji: '🔮', label: 'Bound Gem', qty: 1, source: node + ' meadow', rarity: 'legendary', color: '#a78bfa' });
      }
      const logMsg = `🌿 +${finalAmount.toFixed(3).replace(/\.?0+$/, '')} ${rNames[node]}${twinMsg}${meadowRareDrop.rarity !== 'common' ? ` ✦ Rare: ${meadowRareDrop.emoji} ${meadowRareDrop.label}!` : ''} ⭐ +${xpThisTick2.toFixed(3).replace(/\.?0+$/, '')} XP${lvlMsg}`;
      const gatherLevelUpToast: GameState['gatherLevelUpToast'] = newLevel > level
        ? { nodeType: node, newLevel }
        : (state.gatherLevelUpToast ?? null);
      let _base: GameState = { ...state, boundGems: meadowBoundGems, meadowActiveNode: null, meadowGatherStart: null,
        meadowResources: resources, meadowNodeLevel: nodeLevel, meadowNodeXp: nodeXp,
        fieldMaterials, discoveredMaterials, rareDropToast, gatherLevelUpToast, meadowRushUntil, gatheringBag,
        gatherRagePotionTicksLeft: cgNextRageTicks, gatherRagePotionMult: cgNextRageTicks <= 0 ? 1 : state.gatherRagePotionMult,
        gatherBlitzPotionTicksLeft: cgNextBlitzTicks, gatherBlitzPotionRolls: cgNextBlitzTicks <= 0 ? 0 : state.gatherBlitzPotionRolls,
        gatherPotionTicksLeft: cgNextPotTicks, gatherPotionMult: cgNextPotTicks <= 0 ? 1 : state.gatherPotionMult };
      for (const d of _drops) _base = addDrop(_base, d.emoji, d.label, d.qty, d.source, d.rarity, d.color, d.outcome);
      return addLog({ ..._base, meadowGatherCount: newGatherCount }, logMsg, 'system');
    }
    case 'DISMISS_GATHER_LEVEL_UP':
      return { ...state, gatherLevelUpToast: null };
    case 'SHOW_GIFT_TOAST':
      return { ...state, giftToast: { items: action.payload.items, ts: Date.now() } };
    case 'DISMISS_GIFT_TOAST':
      return { ...state, giftToast: null };
    case 'DISMISS_RARE_TOAST':
      return { ...state, rareDropToast: null };
    case 'DISMISS_CRAFT_FAIL_TOAST':
      return { ...state, craftFailToast: null };
    case 'DISMISS_GEM_TOAST':
      return { ...state, gemDropToast: false };
    case 'DISMISS_LEVEL_UP':
      return { ...state, justLeveledUp: false, levelUpPopupOpen: false };

    case 'TOGGLE_GEAR_LOCK': {
      const { slot, typeId, tier, plusLevel: pl = 0 } = action.payload;
      const bag = (state.craftedBag ?? []).map(b =>
        b.slot === slot && b.typeId === typeId && b.tier === tier && (b.plusLevel ?? 0) === pl
          ? { ...b, locked: !b.locked }
          : b
      );
      return { ...state, craftedBag: bag };
    }

    case 'DISMANTLE_GEAR': {
      const { slot, typeId, tier, plusLevel: pl = 0 } = action.payload;
      const bag = [...(state.craftedBag ?? [])];
      const idx = bag.findIndex(b => b.slot === slot && b.typeId === typeId && b.tier === tier && (b.plusLevel ?? 0) === pl);
      if (idx < 0) return state;
      const bagItem = bag[idx];
      // Guard: cannot dismantle equipped or locked gear
      const eqSlot = ((state.craftedEquipment ?? {}) as Record<string, { typeId: string; tier: number; plusLevel?: number } | undefined>)[slot];
      if (eqSlot?.typeId === typeId && eqSlot?.tier === tier && (eqSlot?.plusLevel ?? 0) === pl) return state;
      if (bagItem.locked) return state;
      // Remove one from bag
      if (bagItem.qty <= 1) bag.splice(idx, 1);
      else bag[idx] = { ...bagItem, qty: bagItem.qty - 1 };
      // Return 38% of recipe materials (floored, min 0) — plus level does not affect material return
      const def = getGearDef(slot as any, typeId, tier);
      const fm = { ...(state.fieldMaterials ?? {}) };
      if (def) {
        for (const ing of def.recipe) {
          const returned = Math.floor(ing.qty * 0.38);
          if (returned > 0) fm[ing.materialId] = (fm[ing.materialId] ?? 0) + returned;
        }
      }
      const dPlusStr = pl > 0 ? ` +${pl}` : '';
      return addLog({ ...state, craftedBag: bag, fieldMaterials: fm },
        `🔨 Dismantled ${def?.name ?? 'item'}${dPlusStr} — recovered 38% materials.`, 'system');
    }

    case 'NPC_SELL_GEAR': {
      const { slot, typeId, tier, plusLevel: pl = 0 } = action.payload;
      const bag = [...(state.craftedBag ?? [])];
      const idx = bag.findIndex(b => b.slot === slot && b.typeId === typeId && b.tier === tier && (b.plusLevel ?? 0) === pl);
      if (idx < 0) return state;
      const bagItem = bag[idx];
      // Guard: cannot sell equipped or locked gear
      const eqSlot2 = ((state.craftedEquipment ?? {}) as Record<string, { typeId: string; tier: number; plusLevel?: number } | undefined>)[slot];
      if (eqSlot2?.typeId === typeId && eqSlot2?.tier === tier && (eqSlot2?.plusLevel ?? 0) === pl) return state;
      if (bagItem.locked) return state;
      // Remove one from bag and award gold (plus level gives a sell bonus)
      if (bagItem.qty <= 1) bag.splice(idx, 1);
      else bag[idx] = { ...bagItem, qty: bagItem.qty - 1 };
      const plusMult = 1 + pl * 0.05;
      const goldEarned = Math.round(gearGoldValue(tier) * 0.30 * plusMult);
      const def2 = getGearDef(slot as any, typeId, tier);
      const sPlusStr = pl > 0 ? ` +${pl}` : '';
      const player = { ...state.player, gold: state.player.gold + goldEarned };
      return addLog({ ...state, craftedBag: bag, player },
        `💰 Sold ${def2?.name ?? 'item'}${sPlusStr} to NPC for ${goldEarned.toLocaleString()} ◈.`, 'system');
    }

    case 'ENCHANT_GEAR': {
      const { slot, typeId, tier, plusLevel } = action.payload;
      const bag = [...(state.craftedBag ?? [])];
      const idx = bag.findIndex(b => b.slot === slot && b.typeId === typeId && b.tier === tier && (b.plusLevel ?? 0) === plusLevel);
      if (idx < 0 || bag[idx].qty < 5) return state;
      // Gold cost: 100,000 × target plus level
      const enchantGoldCost = (plusLevel + 1) * 100_000;
      if (state.player.gold < enchantGoldCost) return state;
      // Compute success chance based on current plus level
      const enchanterLvl = state.player.enchanterLevel ?? 1;
      let baseChance: number;
      if (plusLevel <= 4)       baseChance = 0.25;
      else if (plusLevel <= 9)  baseChance = 0.20;
      else if (plusLevel <= 19) baseChance = 0.15;
      else if (plusLevel <= 29) baseChance = 0.10;
      else if (plusLevel <= 49) baseChance = 0.05;
      else                      baseChance = 0.025;
      const totalChance = Math.min(1, baseChance + (enchanterLvl - 1) * 0.0025);
      // Consume 5 copies + deduct gold
      if (bag[idx].qty <= 5) bag.splice(idx, 1);
      else bag[idx] = { ...bag[idx], qty: bag[idx].qty - 5 };
      const def = getGearDef(slot as any, typeId, tier);
      const plStr = plusLevel > 0 ? ` +${plusLevel}` : '';
      const itemName = `${def?.name ?? 'item'}${plStr}`;
      const success = Math.random() < totalChance;
      const _logBase = { ts: Date.now(), itemName, itemEmoji: def?.emoji ?? '⚔️', fromPl: plusLevel, goldSpent: enchantGoldCost, kind: 'crafted' as const };
      const _newLog = [{ ..._logBase, success }, ...(state.enchantLog ?? [])].slice(0, 100);
      if (success) {
        const newPlusLevel = plusLevel + 1;
        const existIdx = bag.findIndex(b => b.slot === slot && b.typeId === typeId && b.tier === tier && (b.plusLevel ?? 0) === newPlusLevel);
        if (existIdx >= 0) bag[existIdx] = { ...bag[existIdx], qty: bag[existIdx].qty + 1 };
        else bag.push({ slot, typeId, tier, qty: 1, plusLevel: newPlusLevel });
        const newEncLvl = (state.player.enchanterLevel ?? 1) + 1;
        const player = { ...state.player, enchanterLevel: newEncLvl, gold: state.player.gold - enchantGoldCost };
        const enchantModal = { success: true, itemName, itemEmoji: def?.emoji ?? '⚔️', fromPl: plusLevel, newPlusLevel, goldSpent: enchantGoldCost, kind: 'crafted' as const, ts: Date.now() };
        return addLog({ ...state, player, craftedBag: bag, enchantModal, enchantLog: _newLog, enchantResultToast: null },
          `✨ Enchant SUCCESS! ${def?.emoji ?? ''} ${itemName} → +${newPlusLevel}! Enchanter Lv.${newEncLvl}!`, 'level-up');
      } else {
        const player = { ...state.player, gold: state.player.gold - enchantGoldCost };
        const enchantModal = { success: false, itemName, itemEmoji: def?.emoji ?? '⚔️', fromPl: plusLevel, goldSpent: enchantGoldCost, kind: 'crafted' as const, ts: Date.now() };
        return addLog({ ...state, player, craftedBag: bag, enchantModal, enchantLog: _newLog, enchantResultToast: null },
          `💔 Enchant FAILED. ${def?.emoji ?? ''} ${itemName} — 5 copies consumed.`, 'system');
      }
    }

    case 'DISMISS_ENCHANT_TOAST':
      return { ...state, enchantResultToast: null };
    case 'DISMISS_ENCHANT_MODAL':
      return { ...state, enchantModal: null };

    case 'TRADE_DEDUCT_ITEMS': {
      let s = { ...state };
      for (const { key, qty } of action.payload.items) {
        if (qty <= 0) continue;
        if (key === '_gold') {
          s = { ...s, player: { ...s.player, gold: Math.max(0, s.player.gold - qty) } };
        } else if (key === 'skystone_fragment') {
          s = { ...s, skyFortressMaterials: Math.max(0, (s.skyFortressMaterials ?? 0) - qty) };
        } else if (key.startsWith('potion_t')) {
          const tier = parseInt(key.slice(-1), 10);
          const pl = { ...s.player };
          if (tier === 1) pl.potions      = Math.max(0, pl.potions - qty);
          if (tier === 2) pl.midPotions   = Math.max(0, (pl.midPotions ?? 0) - qty);
          if (tier === 3) pl.largePotions = Math.max(0, (pl.largePotions ?? 0) - qty);
          if (tier === 4) pl.superPotions = Math.max(0, (pl.superPotions ?? 0) - qty);
          s = { ...s, player: pl };
        } else if (key.startsWith('meadow_')) {
          const nodeKey = key.slice(7) as 'forest' | 'mountain' | 'quarry' | 'fishing';
          const res = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(s.meadowResources ?? {}) };
          res[nodeKey] = Math.max(0, res[nodeKey] - qty);
          s = { ...s, meadowResources: res };
        } else {
          const gp = parseGearItemKey(key);
          if (gp) {
            const bag = [...(s.craftedBag ?? [])];
            const idx = bag.findIndex(b => b.slot === gp.slot && b.typeId === gp.typeId && b.tier === gp.tier && (b.plusLevel ?? 0) === gp.plusLevel);
            if (idx >= 0) {
              const newQty = bag[idx].qty - qty;
              if (newQty <= 0) bag.splice(idx, 1);
              else bag[idx] = { ...bag[idx], qty: newQty };
              s = { ...s, craftedBag: bag };
            }
          } else {
            const ggp = parseGatherGearKey(key);
            if (ggp) {
              const gbag = [...(s.gatheringBag ?? [])];
              const gidx = gbag.findIndex(b => b.id === ggp.id && (b.plusLevel ?? 0) === ggp.plusLevel);
              if (gidx >= 0) {
                const nq = gbag[gidx].qty - qty;
                if (nq <= 0) gbag.splice(gidx, 1);
                else gbag[gidx] = { ...gbag[gidx], qty: nq };
                s = { ...s, gatheringBag: gbag };
              }
            } else {
              s = { ...s, fieldMaterials: { ...(s.fieldMaterials ?? {}), [key]: Math.max(0, ((s.fieldMaterials ?? {})[key] ?? 0) - qty) } };
            }
          }
        }
      }
      return s;
    }

    case 'TRADE_RECEIVE_ITEMS': {
      let s = { ...state };
      for (const { key, qty } of action.payload.items) {
        if (qty <= 0) continue;
        if (key === '_gold') {
          s = { ...s, player: { ...s.player, gold: s.player.gold + qty } };
        } else if (key === 'skystone_fragment') {
          s = { ...s, skyFortressMaterials: (s.skyFortressMaterials ?? 0) + qty };
        } else if (key.startsWith('potion_t')) {
          const tier = parseInt(key.slice(-1), 10);
          const pl = { ...s.player };
          if (tier === 1) pl.potions      = pl.potions + qty;
          if (tier === 2) pl.midPotions   = (pl.midPotions ?? 0) + qty;
          if (tier === 3) pl.largePotions = (pl.largePotions ?? 0) + qty;
          if (tier === 4) pl.superPotions = (pl.superPotions ?? 0) + qty;
          s = { ...s, player: pl };
        } else if (key.startsWith('meadow_')) {
          const nodeKey = key.slice(7) as 'forest' | 'mountain' | 'quarry' | 'fishing';
          const res = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(s.meadowResources ?? {}) };
          res[nodeKey] = res[nodeKey] + qty;
          s = { ...s, meadowResources: res };
        } else {
          const gp = parseGearItemKey(key);
          if (gp) {
            const bag = [...(s.craftedBag ?? [])];
            const existIdx = bag.findIndex(b => b.slot === gp.slot && b.typeId === gp.typeId && b.tier === gp.tier && (b.plusLevel ?? 0) === gp.plusLevel);
            if (existIdx >= 0) {
              bag[existIdx] = { ...bag[existIdx], qty: bag[existIdx].qty + qty };
            } else {
              bag.push({ slot: gp.slot, typeId: gp.typeId, tier: gp.tier, qty, plusLevel: gp.plusLevel });
            }
            s = { ...s, craftedBag: bag };
          } else {
            const ggp2 = parseGatherGearKey(key);
            if (ggp2) {
              const gbag2 = [...(s.gatheringBag ?? [])];
              const geidx2 = gbag2.findIndex(b => b.id === ggp2.id && (b.plusLevel ?? 0) === ggp2.plusLevel);
              if (geidx2 >= 0) gbag2[geidx2] = { ...gbag2[geidx2], qty: gbag2[geidx2].qty + qty };
              else gbag2.push({ id: ggp2.id, qty, plusLevel: ggp2.plusLevel });
              s = { ...s, gatheringBag: gbag2 };
            } else {
              s = { ...s, fieldMaterials: { ...(s.fieldMaterials ?? {}), [key]: ((s.fieldMaterials ?? {})[key] ?? 0) + qty } };
            }
          }
        }
      }
      const src = action.payload.source;
      return src ? addLog(s, `🤝 Trade received! ${src}`, 'system') : s;
    }

    case 'MARKET_LIST_ITEM': {
      const { itemKey, qty } = action.payload;
      // Guard: cannot sell equipped gear
      const gearGuardParsed = parseGearItemKey(itemKey);
      if (gearGuardParsed) {
        const { slot, typeId, tier, plusLevel: gpl } = gearGuardParsed;
        const eq = ((state.craftedEquipment ?? {}) as Record<string, { typeId: string; tier: number; plusLevel?: number } | undefined>)[slot];
        if (eq?.typeId === typeId && eq?.tier === tier && (eq?.plusLevel ?? 0) === gpl) return state; // exact variant equipped — refuse
        const bagItem = (state.craftedBag ?? []).find(b => b.slot === slot && b.typeId === typeId && b.tier === tier && (b.plusLevel ?? 0) === gpl);
        if (bagItem?.locked) return state; // locked — refuse
      }
      if (itemKey === 'skystone_fragment') {
        return { ...state, skyFortressMaterials: Math.max(0, (state.skyFortressMaterials ?? 0) - qty) };
      }
      if (itemKey.startsWith('potion_t')) {
        const tier = parseInt(itemKey.slice(-1), 10);
        const pl = { ...state.player };
        if (tier === 1) pl.potions      = Math.max(0, pl.potions - qty);
        if (tier === 2) pl.midPotions   = Math.max(0, (pl.midPotions ?? 0) - qty);
        if (tier === 3) pl.largePotions = Math.max(0, (pl.largePotions ?? 0) - qty);
        if (tier === 4) pl.superPotions = Math.max(0, (pl.superPotions ?? 0) - qty);
        return { ...state, player: pl };
      }
      if (itemKey.startsWith('meadow_')) {
        const nodeKey = itemKey.slice(7) as 'forest' | 'mountain' | 'quarry' | 'fishing';
        const res = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };
        res[nodeKey] = Math.max(0, res[nodeKey] - qty);
        return { ...state, meadowResources: res };
      }
      const gearListParsed = parseGearItemKey(itemKey);
      if (gearListParsed) {
        const bag = [...(state.craftedBag ?? [])];
        const idx = bag.findIndex(b => b.slot === gearListParsed.slot && b.typeId === gearListParsed.typeId && b.tier === gearListParsed.tier && (b.plusLevel ?? 0) === gearListParsed.plusLevel);
        if (idx >= 0) {
          const newQty = bag[idx].qty - qty;
          if (newQty <= 0) bag.splice(idx, 1);
          else bag[idx] = { ...bag[idx], qty: newQty };
        }
        return { ...state, craftedBag: bag };
      }
      const ggListParsed = parseGatherGearKey(itemKey);
      if (ggListParsed) {
        const gbag = [...(state.gatheringBag ?? [])];
        // Guard: cannot sell equipped gathering gear
        const eqSlot = Object.entries(state.gatheringEquipment ?? {}).find(([, v]) => {
          const v2 = v as { id: string; plusLevel: number } | undefined;
          return v2?.id === ggListParsed.id && (v2?.plusLevel ?? 0) === ggListParsed.plusLevel;
        });
        if (eqSlot) return state;
        const gidx = gbag.findIndex(b => b.id === ggListParsed.id && (b.plusLevel ?? 0) === ggListParsed.plusLevel);
        if (gidx >= 0) {
          const nq = gbag[gidx].qty - qty;
          if (nq <= 0) gbag.splice(gidx, 1);
          else gbag[gidx] = { ...gbag[gidx], qty: nq };
        }
        return { ...state, gatheringBag: gbag };
      }
      return {
        ...state,
        fieldMaterials: {
          ...(state.fieldMaterials ?? {}),
          [itemKey]: Math.max(0, (state.fieldMaterials?.[itemKey] ?? 0) - qty),
        },
      };
    }

    case 'MARKET_PLACE_BUY_ORDER': {
      const { costGold } = action.payload;
      return { ...state, player: { ...state.player, gold: Math.max(0, state.player.gold - costGold) } };
    }

    case 'MARKET_CANCEL_BUY_ORDER': {
      const { refundGold } = action.payload;
      return { ...state, player: { ...state.player, gold: state.player.gold + refundGold } };
    }

    case 'MARKET_FILL_BUY_ORDER': {
      const { itemKey, qty, earnedGold } = action.payload;
      const pl = { ...state.player, gold: state.player.gold + earnedGold };
      if (itemKey === 'skystone_fragment') {
        return { ...state, player: pl, skyFortressMaterials: Math.max(0, (state.skyFortressMaterials ?? 0) - qty) };
      }
      if (itemKey.startsWith('potion_t')) {
        const tier = parseInt(itemKey.slice(-1), 10);
        if (tier === 1) pl.potions      = Math.max(0, pl.potions - qty);
        if (tier === 2) pl.midPotions   = Math.max(0, (pl.midPotions ?? 0) - qty);
        if (tier === 3) pl.largePotions = Math.max(0, (pl.largePotions ?? 0) - qty);
        if (tier === 4) pl.superPotions = Math.max(0, (pl.superPotions ?? 0) - qty);
        return { ...state, player: pl };
      }
      if (itemKey.startsWith('meadow_')) {
        const nodeKey = itemKey.slice(7) as 'forest' | 'mountain' | 'quarry' | 'fishing';
        const res = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };
        res[nodeKey] = Math.max(0, res[nodeKey] - qty);
        return { ...state, player: pl, meadowResources: res };
      }
      const gearFillParsed = parseGearItemKey(itemKey);
      if (gearFillParsed) {
        const bag = [...(state.craftedBag ?? [])];
        const idx = bag.findIndex(b => b.slot === gearFillParsed.slot && b.typeId === gearFillParsed.typeId && b.tier === gearFillParsed.tier && (b.plusLevel ?? 0) === gearFillParsed.plusLevel);
        if (idx >= 0) {
          const newQty = bag[idx].qty - qty;
          if (newQty <= 0) bag.splice(idx, 1);
          else bag[idx] = { ...bag[idx], qty: newQty };
        }
        return { ...state, player: pl, craftedBag: bag };
      }
      const ggFillParsed = parseGatherGearKey(itemKey);
      if (ggFillParsed) {
        const gbag = [...(state.gatheringBag ?? [])];
        const gidx = gbag.findIndex(b => b.id === ggFillParsed.id && (b.plusLevel ?? 0) === ggFillParsed.plusLevel);
        if (gidx >= 0) {
          const nq = gbag[gidx].qty - qty;
          if (nq <= 0) gbag.splice(gidx, 1);
          else gbag[gidx] = { ...gbag[gidx], qty: nq };
        }
        return { ...state, player: pl, gatheringBag: gbag };
      }
      return {
        ...state,
        player: pl,
        fieldMaterials: {
          ...(state.fieldMaterials ?? {}),
          [itemKey]: Math.max(0, (state.fieldMaterials?.[itemKey] ?? 0) - qty),
        },
      };
    }

    case 'MARKET_BUY_ITEM': {
      const { itemKey, qty, costGold } = action.payload;
      const pl = { ...state.player, gold: state.player.gold - costGold };
      if (itemKey === 'skystone_fragment') {
        return { ...state, player: pl, skyFortressMaterials: (state.skyFortressMaterials ?? 0) + qty };
      }
      if (itemKey.startsWith('potion_t')) {
        const tier = parseInt(itemKey.slice(-1), 10);
        if (tier === 1) pl.potions      = pl.potions + qty;
        if (tier === 2) pl.midPotions   = (pl.midPotions ?? 0) + qty;
        if (tier === 3) pl.largePotions = (pl.largePotions ?? 0) + qty;
        if (tier === 4) pl.superPotions = (pl.superPotions ?? 0) + qty;
        return { ...state, player: pl };
      }
      if (itemKey.startsWith('meadow_')) {
        const nodeKey = itemKey.slice(7) as 'forest' | 'mountain' | 'quarry' | 'fishing';
        const res = { forest: 0, mountain: 0, quarry: 0, fishing: 0, ...(state.meadowResources ?? {}) };
        res[nodeKey] = res[nodeKey] + qty;
        return { ...state, player: pl, meadowResources: res };
      }
      const gearBuyParsed = parseGearItemKey(itemKey);
      if (gearBuyParsed) {
        const bag = [...(state.craftedBag ?? [])];
        const idx = bag.findIndex(b => b.slot === gearBuyParsed.slot && b.typeId === gearBuyParsed.typeId && b.tier === gearBuyParsed.tier && (b.plusLevel ?? 0) === gearBuyParsed.plusLevel);
        if (idx >= 0) bag[idx] = { ...bag[idx], qty: bag[idx].qty + qty };
        else bag.push({ slot: gearBuyParsed.slot, typeId: gearBuyParsed.typeId, tier: gearBuyParsed.tier, qty, plusLevel: gearBuyParsed.plusLevel });
        return { ...state, player: pl, craftedBag: bag };
      }
      const ggBuyParsed = parseGatherGearKey(itemKey);
      if (ggBuyParsed) {
        const gbag = [...(state.gatheringBag ?? [])];
        const gidx = gbag.findIndex(b => b.id === ggBuyParsed.id && (b.plusLevel ?? 0) === ggBuyParsed.plusLevel);
        if (gidx >= 0) gbag[gidx] = { ...gbag[gidx], qty: gbag[gidx].qty + qty };
        else gbag.push({ id: ggBuyParsed.id, qty, plusLevel: ggBuyParsed.plusLevel });
        return { ...state, player: pl, gatheringBag: gbag };
      }
      const discovered = state.discoveredMaterials ?? [];
      const discoveredMaterials = discovered.includes(itemKey) ? discovered : [...discovered, itemKey];
      return {
        ...state,
        player: pl,
        fieldMaterials: {
          ...(state.fieldMaterials ?? {}),
          [itemKey]: (state.fieldMaterials?.[itemKey] ?? 0) + qty,
        },
        discoveredMaterials,
      };
    }

    case 'CRAFT_MEADOW_POTION': {
      const recipe = MEADOW_POTION_RECIPES.find(r => r.tier === action.payload.tier);
      if (!recipe) return state;
      const fm = { ...(state.fieldMaterials ?? {}) };
      for (const ing of recipe.ingredients) {
        if ((fm[ing.key] ?? 0) < ing.qty) return state;
      }
      // Always consume ingredients
      for (const ing of recipe.ingredients) {
        fm[ing.key] = Math.max(0, (fm[ing.key] ?? 0) - ing.qty);
      }
      // Alchemy skill-scaled chances (same formula as all other crafts)
      const alchemyLvl    = (state.player.craftingSkills ?? DEFAULT_CRAFT_SKILLS).alchemy ?? 1;
      const alchemyLvlBefore = alchemyLvl;
      const failChance    = craftFailChance(alchemyLvl);
      const upgradeChance = craftUpgradeChance(alchemyLvl);
      const maxPotionTier = MEADOW_POTION_RECIPES[MEADOW_POTION_RECIPES.length - 1]?.tier ?? 20;
      const failed  = Math.random() < failChance;
      const successXp = Math.floor(Math.random() * 8) + 4; // 4–11
      const xpGain  = failed ? Math.max(1, successXp * 0.25) : successXp;
      const { player: pl, leveled: leveledUp, newLevel: newAlchLvl } = applyCraftSkillXp(state.player, 'alchemy', xpGain);
      if (failed) {
        const craftFailToast = { itemName: recipe.label, itemEmoji: '🧪', skillName: 'Alchemy', xpGained: xpGain, ts: Date.now() };
        const saf = addCraftLog({ ...state, player: pl, fieldMaterials: fm, craftFailToast }, {
          result: 'fail', skill: 'alchemy', craftType: 'meadow_potion',
          itemName: recipe.label, itemEmoji: '🧪', tier: recipe.tier, actualTier: recipe.tier,
          xpGained: xpGain, skillLevelBefore: alchemyLvlBefore, skillLevelAfter: newAlchLvl,
        });
        return addLog(saf,
          `💥 Craft failed! Ingredients lost. +${xpGain.toFixed(3).replace(/\.?0+$/, '')} Alchemy XP${leveledUp ? ` ⬆ Alchemy Lv.${newAlchLvl}!` : ''}`,
          'system'
        );
      }
      // Check for tier upgrade bonus
      const gotUpgrade = recipe.tier < maxPotionTier && Math.random() < upgradeChance;
      const actualTier = gotUpgrade ? recipe.tier + 1 : recipe.tier;
      const actualRecipe = MEADOW_POTION_RECIPES.find(r => r.tier === actualTier) ?? recipe;
      const potionKey = `craft_potion_t${actualTier}`;
      fm[potionKey] = (fm[potionKey] ?? 0) + 1;
      const discovered = state.discoveredMaterials ?? [];
      const discoveredMaterials = discovered.includes(potionKey) ? discovered : [...discovered, potionKey];
      const upgradeNote = gotUpgrade ? ` ✨ Bonus tier! Got ${actualRecipe.label}!` : '';
      const sas = addCraftLog({ ...state, player: pl, fieldMaterials: fm, discoveredMaterials }, {
        result: gotUpgrade ? 'upgrade' : 'success', skill: 'alchemy', craftType: 'meadow_potion',
        itemName: actualRecipe.label, itemEmoji: '🧪', tier: recipe.tier, actualTier,
        xpGained: xpGain, skillLevelBefore: alchemyLvlBefore, skillLevelAfter: newAlchLvl,
      });
      return addLog(sas,
        `🧪 ${recipe.label} crafted! +${xpGain.toFixed(3).replace(/\.?0+$/, '')} Alchemy XP${leveledUp ? ` ⬆ Alchemy Lv.${newAlchLvl}!` : ''}${upgradeNote} — check Inventorium.`,
        'system'
      );
    }

    case 'USE_MEADOW_POTION': {
      const { key } = action.payload;
      const def = MEADOW_POTION_ITEM_BY_KEY[key];
      if (!def) return state;
      const fm = { ...(state.fieldMaterials ?? {}) };
      if ((fm[key] ?? 0) < 1) return state;
      fm[key] = Math.max(0, (fm[key] ?? 0) - 1);
      const expiry = Date.now() + def.durationMs;
      return addLog(
        { ...state, fieldMaterials: fm, meadowPotionExpiry: expiry },
        `🧪 ${def.label} used! Meadow access granted for ${def.durationLabel}. x2 drops during events!`,
        'system'
      );
    }

    case 'SET_GEM_BONUSES':
      return { ...state, gems: action.payload.gems, gemBonuses: action.payload.bonuses };
    case 'ADD_GEMS':
      return { ...state, gems: (state.gems ?? 0) + action.payload.amount };
    case 'ADD_BOUND_GEMS':
      return { ...state, boundGems: Math.max(0, (state.boundGems ?? 0) + action.payload.amount) };

    case 'DISMISS_FLOAT':
      return { ...state, floatingNumbers: state.floatingNumbers.filter(f => f.id !== action.payload.id) };
    case 'SET_PHASE':
      return { ...state, phase: action.payload };
    case 'SET_TARGET_ENEMY':
      return { ...state, targetEnemyName: action.payload.name };
    case 'TRAVEL_TO_ZONE': {
      const { zoneId, enemy } = action.payload;
      const zone = { zoneId, killsInZone: 0 };
      const maxZoneReached = Math.max(state.maxZoneReached, zoneId);
      const recordKillsInZone = zoneId > state.maxZoneReached ? 0 : state.recordKillsInZone;
      let s: GameState = { ...state, zone, enemy, phase: 'idle', justLeveledUp: false, maxZoneReached, recordKillsInZone };
      s = addLog(s, `You travel to ${getZoneName(zoneId)}...`, 'zone');
      s = addLog(s, `A ${enemy.name} (Lv.${enemy.level}) appears!`, 'system');
      return s;
    }
    case 'RENAME_PLAYER':
      return { ...state, player: { ...state.player, name: action.payload.name } };
    case 'RESTART':
      localStorage.removeItem(SAVE_KEY);
      deleteServerSave();
      return createInitialState();
    case 'RESET_TO_FRESH':
      // New account with no server save — clear stale localStorage and start fresh
      localStorage.removeItem(SAVE_KEY);
      return createInitialState();
    case 'LOAD_SERVER_SAVE_FORCED': {
      // Server applied gifts/level-grants — always use the server save regardless of
      // local timestamp. This prevents the local-save timestamp check from silently
      // discarding items or level changes that the server just merged in.
      const serverSave: GameState = migrateSave({ ...(action.payload as GameState) });
      saveState(serverSave);
      return { ...serverSave, atkBonusExpiry: Date.now() + ATK_BONUS_DURATION };
    }
    case 'LOAD_SERVER_SAVE': {
      const serverRaw = action.payload as GameState;
      // Apply the full migration suite to the server save — same treatment as local saves.
      // This ensures all field defaults, format migrations, and transient-state resets are
      // applied even when a player loads on a new device where the server save always wins.
      const serverSave: GameState = migrateSave({ ...serverRaw });
      const localSave = loadSave();
      // Pick the save that was written most recently.
      // savedAt is stamped on every localStorage write (including the beforeunload flush),
      // so it reliably beats a stale server save even when both saves share the same player level.
      // Fall back to level comparison for legacy saves that predate savedAt.
      const localAt  = localSave?.savedAt  ?? 0;
      // Clamp future-dated server timestamps to now. A savedAt in the future can
      // only come from a server-side write bug (e.g. the removed +120s stamp) —
      // it must never be allowed to defeat genuinely newer local progress.
      const serverAt = Math.min(serverSave.savedAt ?? 0, Date.now());
      const useLocal = localSave && (
        localAt > serverAt ||
        (localAt === serverAt && localSave.player.level >= serverSave.player.level)
      );
      const best = useLocal ? localSave : serverSave;
      // Persist the winning save back to localStorage so future refreshes have the best version
      saveState(best);
      return { ...best, atkBonusExpiry: Date.now() + ATK_BONUS_DURATION };
    }
    case 'CLEAR_ATK_BONUS':
      return { ...state, atkBonusExpiry: null };
    case 'CRIT_BONUS': {
      const { xp, gold } = action.payload;
      let p = { ...state.player, xp: state.player.xp + xp, gold: state.player.gold + gold };
      let s: GameState = addLog(state, `⚡ CRITICAL! +${xp.toFixed(3).replace(/\.?0+$/, '')} XP, +${gold.toFixed(3).replace(/\.?0+$/, '')} gold!`, 'player-hit');
      const levelResult = applyLevelUp(p);
      p = levelResult.player;
      if (levelResult.leveled) {
        s = addLog(s, `LEVEL UP! You reached level ${levelResult.newLevel}! Stats increased!`, 'level-up');
      }
      return { ...s, player: p, justLeveledUp: levelResult.leveled || state.justLeveledUp, newLevel: levelResult.leveled ? levelResult.newLevel : state.newLevel, levelUpPopupOpen: levelResult.leveled ? true : state.levelUpPopupOpen };
    }
    case 'PIT_START': {
      const { enemy, today, startWave = 1, skippedSouls = 0 } = action.payload;
      const resetDay = today !== state.pitLastResetDate;
      const freeRunsUsed = resetDay ? 0 : state.pitUsesToday;
      const usingCrystal = freeRunsUsed >= 3;
      const pitUsesToday = usingCrystal ? (resetDay ? 0 : freeRunsUsed) : freeRunsUsed + 1;
      const pitCrystals = usingCrystal ? Math.max(0, (state.pitCrystals ?? 0) - 1) : (state.pitCrystals ?? 0);
      const skipMsg = skippedSouls > 0 ? ` Skipped to wave ${startWave} — +${skippedSouls} 💀 souls for bypassed floors (no XP/gold).` : '';
      let s = addLog(state, usingCrystal ? '💎 A Pit Run Crystal shatters — you descend into the Pit!' : '⚔ You descend into the Pit! Face enemies until you fall...', 'zone');
      if (skipMsg) s = addLog(s, skipMsg, 'system');
      s = addLog(s, `Wave ${startWave} — ${enemy.name} (Lv.${startWave}) emerges from the darkness!`, 'system');
      // Leave Meadow zone if currently there so combat renders correctly
      const pitZone = state.zone.zoneId === 12 ? { zoneId: 0, killsInZone: 0 } : state.zone;
      return { ...s, zone: pitZone, enemy, phase: 'idle', pitMode: true, pitWave: startWave, pitSoulsThisRun: skippedSouls, pitMaxDamage: 0, pitUsesToday, pitLastResetDate: today, pitCrystals, justLeveledUp: false, playerJustCritted: false };
    }
    case 'PIT_NEXT_WAVE': {
      const { nextEnemy } = action.payload;
      const pitWave = state.pitWave + 1;
      const pitSoulsThisRun = state.pitSoulsThisRun + 1;
      const pitHpMarks = (state.masteryMarkAllocations?.[nextEnemy.name]?.hp ?? 0);
      const pitSpawnEnemy = pitHpMarks > 0
        ? { ...nextEnemy, maxHp: Math.max(1, Math.floor(nextEnemy.maxHp * (1 - 0.01 * pitHpMarks))), hp: Math.max(1, Math.floor(nextEnemy.maxHp * (1 - 0.01 * pitHpMarks))) }
        : nextEnemy;
      let s = addLog(state, `Wave ${pitWave} — ${pitSpawnEnemy.name} (Lv.${pitWave}) rises!`, 'system');
      return { ...s, enemy: pitSpawnEnemy, phase: 'idle', pitWave, pitSoulsThisRun, justLeveledUp: false, playerJustCritted: false };
    }
    case 'PIT_PLAYER_DIED': {
      const soulsEarned = state.pitSoulsThisRun;
      const pitBestWave = Math.max(state.pitBestWave, state.pitWave);
      const souls = state.souls + soulsEarned;
      const entry = { enemyName: state.enemy.name, damage: action.payload.damage, zoneName: `The Pit — Wave ${state.pitWave}`, timestamp: Date.now() };
      const deathLog = [...(state.deathLog ?? []), entry].slice(-100);
      const runRecord = {
        wave: state.pitWave,
        soulsEarned,
        killedBy: state.enemy.name,
        killedByEmoji: state.enemy.emoji ?? '👹',
        maxDamage: Math.max(state.pitMaxDamage, action.payload.damage),
        date: new Date().toISOString().split('T')[0],
      };
      const pitRunHistory = [runRecord, ...state.pitRunHistory].slice(0, 10);
      let s = addLog(state, `💀 Slain in the Pit at wave ${state.pitWave}! +${soulsEarned} soul${soulsEarned !== 1 ? 's' : ''} collected.`, 'player-death');
      return grantNewTitles({ ...s, phase: 'player-dead', player: { ...state.player, hp: 0 }, pitMode: false, pitWave: 0, pitSoulsThisRun: 0, pitMaxDamage: 0, pitBestWave, souls, deathLog, pitRunHistory, totalDeaths: (state.totalDeaths ?? 0) + 1 });
    }
    case 'PIT_ESCAPE': {
      const soulsEarned = state.pitSoulsThisRun;
      const soulsLost   = soulsEarned * 0.25;
      const soulsKept   = soulsEarned - soulsLost;
      const souls       = state.souls + soulsKept;
      const pitBestWave = Math.max(state.pitBestWave, state.pitWave);
      const runRecord   = {
        wave:          state.pitWave,
        soulsEarned:   soulsKept,
        killedBy:      'Escaped',
        killedByEmoji: '🚪',
        maxDamage:     state.pitMaxDamage,
        date:          new Date().toISOString().split('T')[0],
      };
      const pitRunHistory = [runRecord, ...state.pitRunHistory].slice(0, 10);
      const msg = soulsLost > 0
        ? `🚪 Escaped the Pit at wave ${state.pitWave}. −${soulsLost} soul${soulsLost !== 1 ? 's' : ''} lost (25%). +${soulsKept} kept.`
        : `🚪 Escaped the Pit at wave ${state.pitWave}. No souls lost.`;
      let s = addLog(state, msg, 'system');
      return { ...s, phase: 'idle', pitMode: false, pitWave: 0, pitSoulsThisRun: 0, pitMaxDamage: 0, pitBestWave, souls, pitRunHistory };
    }
    case 'CHECK_TITLES': {
      const effective = Math.max(state.totalTimePlayed ?? 0, action.payload.effectiveTimePlayed);
      return grantNewTitles({ ...state, totalTimePlayed: effective });
    }
    case 'EQUIP_TITLE': {
      const { titleId } = action.payload;
      const isEarned = (state.earnedTitles ?? []).includes(titleId);
      if (!isEarned) return state;
      return { ...state, equippedTitleId: titleId };
    }
    case 'UNEQUIP_TITLE': {
      return { ...state, equippedTitleId: null };
    }
    case 'SET_DISPLAY_TITLE': {
      return { ...state, displayTitleId: action.payload.titleId };
    }
    case 'TICK_BONDING': {
      const id = state.equippedTitleId;
      if (!id) return state;
      const title = TITLES.find(t => t.id === id);
      if (!title) return state;
      const required = getBondHours(title.bonus) * 3600;
      const prev = state.titleBondingSeconds?.[id] ?? 0;
      const next = prev + action.payload.seconds;
      const titleBondingSeconds = { ...(state.titleBondingSeconds ?? {}), [id]: next };
      if (next >= required) {
        return bondTitle({ ...state, titleBondingSeconds }, id);
      }
      return { ...state, titleBondingSeconds };
    }
    default:
      return state;
  }
}

interface GameContextValue {
  state: GameState;
  dispatch: React.Dispatch<GameAction>;
  handleAttack: () => void;
  handlePotion: () => void;
  handleRespawn: () => void;
  saveGame: () => Promise<boolean>;
  resetGame: () => void;
  renamePlayer: (name: string) => void;
  heroImage: string | null;
  setHeroImage: (image: string | null) => void;
  locked: boolean;
  sessionSeconds: number;
  liveTotalTimePlayed: number;
  setGameSpeed: (v: number) => void;
  playerBoost: PlayerBoostState;
  omegaBoost: OmegaBoostState;
  gatherEvent: GatherEventState;
}

export const GameContext = createContext<GameContextValue | null>(null);

export function GameProvider({ userId, children }: { userId: string; children: React.ReactNode }) {
  // Scope localStorage keys to this Clerk user BEFORE the first read.
  // This ensures each account on the same device has a completely isolated save.
  setSaveKeysForUser(userId);
  const saved = loadSave();
  const baseState = saved ?? createInitialState();
  const [state, dispatch] = useReducer(gameReducer, {
    ...baseState,
    atkBonusExpiry: Date.now() + ATK_BONUS_DURATION,
  });
  // Wire the module-level gift dispatcher so pushSaveToServer can apply server-side grants live
  useEffect(() => { _giftDispatch = dispatch; return () => { _giftDispatch = null; }; }, [dispatch]);
  const lockedRef = useRef(false);
  const speedRef = useRef(1);
  const playerBoostRef = useRef<PlayerBoostState>({ active: false, xpMultiplier: 1, goldMultiplier: 1, remainingMs: 0, grantedBy: null });
  const playerBoost = usePlayerBoost((b) => { playerBoostRef.current = b; });
  const omegaBoostRef = useRef<OmegaBoostState>(EMPTY_OMEGA_BOOST);
  const omegaBoost = useOmegaBoost((b) => { omegaBoostRef.current = b; });
  const gatherEvent = useGatherEvent();
  const stateRef = useRef(state);
  stateRef.current = state;
  const sessionStartRef = useRef(Date.now());
  // Frozen snapshot of totalTimePlayed as-of session start; never mutated after mount.
  // The live "current session" elapsed seconds are added on top of this single baseline
  // to derive the displayed total, so session time is only ever counted once.
  const baseTimePlayedRef = useRef(baseState.totalTimePlayed ?? 0);
  const [sessionSeconds, setSessionSeconds] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setSessionSeconds(Math.floor((Date.now() - sessionStartRef.current) / 1000));
    }, 1000);
    return () => clearInterval(id);
  }, []);

  const liveTotalTimePlayed = baseTimePlayedRef.current + sessionSeconds;

  function saveWithTime(): Promise<boolean> {
    const elapsed = Math.floor((Date.now() - sessionStartRef.current) / 1000);
    // Stamp savedAt BEFORE both writes so the server save carries the same
    // timestamp as the localStorage copy — conflict resolution on a new device
    // compares these timestamps, so they must match or the local save always wins.
    const toSave = { ...stateRef.current, totalTimePlayed: baseTimePlayedRef.current + elapsed, savedAt: Date.now() };
    saveState(toSave);
    return pushSaveToServer(toSave);
  }

  useEffect(() => {
    // Periodic auto-save every 60 s, guarded so only one save is in-flight at a time
    let inFlight = false;
    async function guardedSave() {
      if (inFlight) return;
      inFlight = true;
      try { await saveWithTime(); } finally { inFlight = false; }
    }

    // Best-effort flush when the tab hides or the page unloads.
    // Uses saveWithTime directly (keepalive:true) so the request survives tab close.
    function onHidden() {
      if (document.visibilityState === 'hidden') saveWithTime();
    }

    // On actual page exit (close / navigate away), save AND snapshot so the
    // last state is always preserved as a named restore point.
    function onUnload() {
      saveWithTime();
      pushSnapshotToServer(stateRef.current);
    }

    window.addEventListener('beforeunload', onUnload);
    window.addEventListener('pagehide', onUnload);             // mobile / bfcache
    document.addEventListener('visibilitychange', onHidden);   // tab switch / minimize

    const interval = setInterval(guardedSave, 60_000);

    // Save once shortly after the initial cloud load settles (instead of waiting
    // up to 60 s) so queued admin gifts apply — and the gift toast shows —
    // within seconds of login. This is the ONLY gift-delivery path: gifts merge
    // into the player's own posted state, so nothing else can be overwritten.
    const earlyGiftSave = setInterval(() => {
      if (cloudLoadSettled) {
        clearInterval(earlyGiftSave);
        guardedSave();
      }
    }, 1500);

    return () => {
      window.removeEventListener('beforeunload', onUnload);
      window.removeEventListener('pagehide', onUnload);
      document.removeEventListener('visibilitychange', onHidden);
      clearInterval(interval);
      clearInterval(earlyGiftSave);
    };
  }, []);

  // Milestone snapshots — push a server backup every 10 levels
  const lastSnapshotLevelRef = useRef(0);
  useEffect(() => {
    const level = state.player.level;
    const milestone = Math.floor(level / 10) * 10;
    if (milestone > 0 && milestone > lastSnapshotLevelRef.current) {
      lastSnapshotLevelRef.current = milestone;
      pushSnapshotToServer(stateRef.current);
    }
  }, [state.player.level]);

  // Check time-based titles + tick bonding every 60 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      const sessionSecondsNow = Math.floor((Date.now() - sessionStartRef.current) / 1000);
      const effectiveTimePlayed = baseTimePlayedRef.current + sessionSecondsNow;
      dispatch({ type: 'CHECK_TITLES', payload: { effectiveTimePlayed } });
      dispatch({ type: 'TICK_BONDING', payload: { seconds: 60 } });
    }, 60_000);
    return () => clearInterval(interval);
  }, []);

  // Clear ATK bonus when expiry is reached
  useEffect(() => {
    if (!state.atkBonusExpiry) return;
    const remaining = state.atkBonusExpiry - Date.now();
    if (remaining <= 0) {
      dispatch({ type: 'CLEAR_ATK_BONUS' });
      return;
    }
    const t = wSetTimeout(() => dispatch({ type: 'CLEAR_ATK_BONUS' }), remaining);
    return () => wClearTimer(t);
  }, [state.atkBonusExpiry]);

  // Clear Zerk when expiry is reached
  useEffect(() => {
    if (!state.zerkExpiry) return;
    const remaining = state.zerkExpiry - Date.now();
    if (remaining <= 0) {
      dispatch({ type: 'CLEAR_ZERK' });
      return;
    }
    const t = wSetTimeout(() => dispatch({ type: 'CLEAR_ZERK' }), remaining);
    return () => wClearTimer(t);
  }, [state.zerkExpiry]);

  // Clear Rage when expiry is reached
  useEffect(() => {
    if (!state.rageExpiry) return;
    const remaining = state.rageExpiry - Date.now();
    if (remaining <= 0) {
      dispatch({ type: 'CLEAR_RAGE' });
      return;
    }
    const t = wSetTimeout(() => dispatch({ type: 'CLEAR_RAGE' }), remaining);
    return () => wClearTimer(t);
  }, [state.rageExpiry]);

  // Clear Ironskin when expiry is reached
  useEffect(() => {
    if (!state.ironskinExpiry) return;
    const remaining = state.ironskinExpiry - Date.now();
    if (remaining <= 0) {
      dispatch({ type: 'CLEAR_IRONSKIN' });
      return;
    }
    const t = wSetTimeout(() => dispatch({ type: 'CLEAR_IRONSKIN' }), remaining);
    return () => wClearTimer(t);
  }, [state.ironskinExpiry]);

  // Clear Burst when expiry is reached
  useEffect(() => {
    if (!state.burstExpiry) return;
    const remaining = state.burstExpiry - Date.now();
    if (remaining <= 0) {
      dispatch({ type: 'CLEAR_BURST' });
      return;
    }
    const t = wSetTimeout(() => dispatch({ type: 'CLEAR_BURST' }), remaining);
    return () => wClearTimer(t);
  }, [state.burstExpiry]);

  // Clear Overflow when expiry is reached
  useEffect(() => {
    if (!state.overflowExpiry) return;
    const remaining = state.overflowExpiry - Date.now();
    if (remaining <= 0) { dispatch({ type: 'CLEAR_OVERFLOW' }); return; }
    const t = wSetTimeout(() => dispatch({ type: 'CLEAR_OVERFLOW' }), remaining);
    return () => wClearTimer(t);
  }, [state.overflowExpiry]);

  // Clear Exhaustion when expiry is reached
  useEffect(() => {
    if (!state.exhaustionExpiry) return;
    const remaining = state.exhaustionExpiry - Date.now();
    if (remaining <= 0) { dispatch({ type: 'CLEAR_EXHAUSTION' }); return; }
    const t = wSetTimeout(() => dispatch({ type: 'CLEAR_EXHAUSTION' }), remaining);
    return () => wClearTimer(t);
  }, [state.exhaustionExpiry]);

  // Overflow trigger check ref — keeps latest relevant state fresh for interval
  const overflowCheckRef = useRef({
    rageExpiry: null as number | null, ironskinExpiry: null as number | null, burstExpiry: null as number | null,
    overflowExpiry: null as number | null, exhaustionExpiry: null as number | null, phase: 'idle' as string,
    overflowLevel: 1, enemyName: '' as string,
  });
  useEffect(() => {
    overflowCheckRef.current = {
      rageExpiry: state.rageExpiry, ironskinExpiry: state.ironskinExpiry, burstExpiry: state.burstExpiry,
      overflowExpiry: state.overflowExpiry, exhaustionExpiry: state.exhaustionExpiry, phase: state.phase,
      overflowLevel: state.overflowLevel ?? 1, enemyName: state.enemy?.name ?? '',
    };
  });

  // OVERFLOW: once per 60s, base 0.5% chance + 0.01% per overflow level if all 3 skills active and in combat
  useEffect(() => {
    const id = setInterval(() => {
      const { rageExpiry, ironskinExpiry, burstExpiry, overflowExpiry, exhaustionExpiry, phase, overflowLevel, enemyName } = overflowCheckRef.current;
      const now = Date.now();
      if ((overflowExpiry && now < overflowExpiry) || (exhaustionExpiry && now < exhaustionExpiry)) return;
      const inCombat = phase === 'player-attacking' || phase === 'enemy-attacking' || phase === 'idle';
      const allSkillsOn = rageExpiry && now < rageExpiry && ironskinExpiry && now < ironskinExpiry && burstExpiry && now < burstExpiry;
      const triggerChance = 0.005 + (overflowLevel - 1) * 0.001;
      if (inCombat && allSkillsOn && Math.random() < triggerChance) {
        dispatch({ type: 'TRIGGER_OVERFLOW', payload: { enemyName } });
        // Broadcast to world chat
        const s = stateRef.current;
        const fightingName = enemyName || 'an enemy';
        fetch('/api/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify({
            username: s.player.name,
            message: `💥 OVERFLOW Lv.${overflowLevel}! ${s.player.name} (Lv.${s.player.level}) erupts vs ${fightingName}! Overkill chains for 10 min! (+${overflowLevel}% dmg)`,
          }),
        }).catch(() => {});
      }
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  // Defensive: if phase is conclusively idle, ensure lockedRef is reset.
  // Guards against lockedRef getting stuck true if a combat timeout chain
  // fails to complete (e.g. after HMR or unexpected React remount).
  useEffect(() => {
    if (state.phase === 'idle') {
      lockedRef.current = false;
    }
  }, [state.phase]);

  const handleAttack = useCallback(() => {
    if (lockedRef.current || state.phase !== 'idle') return;
    lockedRef.current = true;

    const spd = (state.zerkExpiry && Date.now() < state.zerkExpiry ? 4 : 1) * speedRef.current;
    const d = (ms: number) => Math.max(16, Math.round(ms / spd));

    // Crafted gear stat aggregation
    const _ce = state.craftedEquipment ?? {};
    let weaponBonus = WEAPONS[state.player.equipment.weaponTier]?.attackBonus ?? 0;
    if (_ce.weapon) {
      const _wd = getGearDef('weapon', _ce.weapon.typeId, _ce.weapon.tier);
      if (_wd) weaponBonus = (_wd.stats.atk ?? 0) * (1 + (_ce.weapon.plusLevel ?? 0) * 0.05);
    }
    let armorBonus = ARMORS[state.player.equipment.armorTier]?.defenseBonus ?? 0;
    if (_ce.armor) {
      const _ad = getGearDef('armor', _ce.armor.typeId, _ce.armor.tier);
      if (_ad) armorBonus = (_ad.stats.def ?? 0) * (1 + (_ce.armor.plusLevel ?? 0) * 0.05);
    }
    // Ring / necklace / talisman bonuses — scaled by plusLevel
    let _cAtk = 0, _cDef = 0, _cCrit = 0, _cCritDmg = 0, _cXp = 0, _cGold = 0;
    for (const _sl of ['ring', 'necklace', 'talisman'] as const) {
      const _eq = _ce[_sl];
      if (_eq) {
        const _d = getGearDef(_sl, _eq.typeId, _eq.tier);
        if (_d) {
          const _pm = 1 + (_eq.plusLevel ?? 0) * 0.05;
          _cAtk     += (_d.stats.atk        ?? 0) * _pm;
          _cDef     += (_d.stats.def        ?? 0) * _pm;
          _cCrit    += (_d.stats.critChance ?? 0) * _pm;
          _cCritDmg += (_d.stats.critDamage ?? 0) * _pm;
          _cXp      += (_d.stats.xpBonus    ?? 0) * _pm;
          _cGold    += (_d.stats.goldBonus  ?? 0) * _pm;
        }
      }
    }
    weaponBonus += _cAtk;
    armorBonus  += _cDef;
    const atkBonus = state.atkBonusExpiry && Date.now() < state.atkBonusExpiry ? 50 : 0;
    const gemAtkMult = 1 + 0.01 * Math.floor((state.gemBonuses?.atk ?? 0) / 10);
    const gemDefMult = 1 + 0.01 * Math.floor((state.gemBonuses?.def ?? 0) / 10);
    const baseAtk = (getTotalAttack(state.player, weaponBonus) + atkBonus) * gemAtkMult;
    const rageActive = state.rageExpiry && Date.now() < state.rageExpiry;
    const rageLvl = state.rageLevel ?? 1;
    const rageMult = rageActive ? (1 + (5 + (rageLvl - 1) * 0.1) / 100) : 1;
    const craftRageActive = state.combatRagePotionExpiry && Date.now() < state.combatRagePotionExpiry;
    const craftRageMult = craftRageActive ? (state.combatRagePotionMult ?? 1) : 1;
    const totalAttack = baseAtk * rageMult * craftRageMult;
    const ironskinActive = state.ironskinExpiry && Date.now() < state.ironskinExpiry;
    const ironskinLvl = state.ironskinLevel ?? 1;
    const ironskinMult = ironskinActive ? (1 + (5 + (ironskinLvl - 1) * 0.1) / 100) : 1;
    const totalDefense = getTotalDefense(state.player, armorBonus) * ironskinMult * gemDefMult;

    const gemCritDmgMult  = 1 + 0.01 * Math.floor((state.gemBonuses?.crit_dmg  ?? 0) / 10);
    const effectiveCritDmg = state.player.critDamage * gemCritDmgMult;
    const effectiveCritChance = Math.min(0.99, state.player.critChance + _cCrit);
    const playerHit = calculateDamage(totalAttack, state.enemy.defense, effectiveCritChance, effectiveCritDmg + _cCritDmg);

    // ── Ability: Hardened (deflect) — resolve before committing newEnemyHp ──
    let effectiveHitDmg = playerHit.damage;
    let isDeflect = false;
    if (state.enemy.deflectChance && Math.random() < state.enemy.deflectChance) {
      isDeflect = true;
      effectiveHitDmg = 0;
    }

    // ── Ability: Fortified Shield — absorb from shield pool before HP ────────
    let shieldAbsorbed = 0;
    let shieldRemaining: number | undefined = state.enemy.shield;
    if (!isDeflect && shieldRemaining !== undefined && shieldRemaining > 0) {
      shieldAbsorbed = Math.min(shieldRemaining, effectiveHitDmg);
      effectiveHitDmg -= shieldAbsorbed;
      shieldRemaining -= shieldAbsorbed;
    }

    const rawEnemyHpAfter = state.enemy.hp - effectiveHitDmg;
    const newEnemyHp = Math.max(0, rawEnemyHpAfter);

    dispatch({ type: 'PLAYER_ATTACK', payload: {
      damage: effectiveHitDmg,
      newEnemyHp,
      isCrit: playerHit.isCrit && !isDeflect,
      isDeflect: isDeflect || undefined,
      shieldAbsorbed: shieldAbsorbed > 0 ? shieldAbsorbed : undefined,
      shieldRemaining: state.enemy.shield !== undefined ? shieldRemaining : undefined,
    } });

    // Combat Blitz potion — extra rapid strikes per tick
    const blitzPotActive = state.combatBlitzPotionExpiry && Date.now() < state.combatBlitzPotionExpiry;
    const blitzHits = blitzPotActive ? (state.combatBlitzPotionHits ?? 0) : 0;
    if (blitzHits > 0 && newEnemyHp > 0) {
      let runningHp = newEnemyHp;
      for (let _bh = 0; _bh < blitzHits && runningHp > 0; _bh++) {
        const bHit = calculateDamage(totalAttack, state.enemy.defense, effectiveCritChance, effectiveCritDmg + _cCritDmg);
        runningHp = Math.max(0, runningHp - bHit.damage);
        const capturedHp = runningHp; const capturedHit = bHit; const hitDelay = _bh;
        wSetTimeout(() => dispatch({ type: 'PLAYER_ATTACK', payload: { damage: capturedHit.damage, newEnemyHp: capturedHp, isCrit: capturedHit.isCrit } }), d(80 + hitDelay * 80));
      }
    }

    // Multi-hit: chance = effectiveCritChance / 2; fires floor(multiHitPct / 100) extra hits
    const multiHitPct  = state.player.multiHitPct ?? 0;
    const multiHitExtraHits = Math.floor(multiHitPct / 100);
    if (multiHitExtraHits > 0 && newEnemyHp > 0 && Math.random() < effectiveCritChance / 2) {
      let mhHp = newEnemyHp;
      for (let _mh = 0; _mh < multiHitExtraHits && mhHp > 0; _mh++) {
        const mhit = calculateDamage(totalAttack, state.enemy.defense, effectiveCritChance, effectiveCritDmg + _cCritDmg);
        mhHp = Math.max(0, mhHp - mhit.damage);
        const capMhHp = mhHp; const capMhit = mhit; const mhDelay = _mh;
        wSetTimeout(() => dispatch({ type: 'PLAYER_ATTACK', payload: { damage: capMhit.damage, newEnemyHp: capMhHp, isCrit: capMhit.isCrit } }), d(130 + mhDelay * 80));
      }
    }

    // Gem double-hit: 1% chance per 10 gems spent, fires a second strike
    const gemDoubleHitChance = Math.min(1, 0.01 * Math.floor((state.gemBonuses?.double_hit ?? 0) / 10));
    if (newEnemyHp > 0 && gemDoubleHitChance > 0 && Math.random() < gemDoubleHitChance) {
      wSetTimeout(() => {
        const hit2 = calculateDamage(totalAttack, state.enemy.defense, state.player.critChance, effectiveCritDmg);
        const hp2  = Math.max(0, newEnemyHp - hit2.damage);
        dispatch({ type: 'PLAYER_ATTACK', payload: { damage: hit2.damage, newEnemyHp: hp2, isCrit: hit2.isCrit } });
      }, d(100));
    }

    // Instant XP + gold bonus on crit
    if (playerHit.isCrit) {
      const critXp   = Math.max(1, calculateXpGain(state.enemy.level)  * 0.3);
      const critGold = Math.max(1, calculateGoldGain(state.enemy.level) * 0.3);
      wSetTimeout(() => dispatch({ type: 'CRIT_BONUS', payload: { xp: critXp, gold: critGold } }), d(200));
    }

    if (newEnemyHp <= 0) {
      const rewardMult = state.enemy.rewardMult ?? 1;
      // No reward bonus multiplier in pit mode
      const bonusMult  = state.pitMode ? 1 : (ENEMY_REWARD_BONUS[state.enemy.name]?.mult ?? 1);
      const xpMult  = 1 + (state.titleXpMult   ?? 0);
      const goldMult = 1 + (state.titleGoldMult ?? 0);
      const eventXpMult   = isEventActive() ? EVENT_XP_MULTIPLIER   : 1;
      const eventGoldMult = isEventActive() ? EVENT_GOLD_MULTIPLIER : 1;
      const gemXpMult   = 1 + 0.01 * Math.floor((state.gemBonuses?.xp   ?? 0) / 10);
      const gemGoldMult = 1 + 0.01 * Math.floor((state.gemBonuses?.gold ?? 0) / 10);
      const pb = playerBoostRef.current;
      const pbXp   = (pb.active && pb.remainingMs > 0) ? pb.xpMultiplier   : 1;
      const pbGold = (pb.active && pb.remainingMs > 0) ? pb.goldMultiplier : 1;
      const combatXpPotMult = (state.combatXpPotionExpiry && Date.now() < state.combatXpPotionExpiry) ? (state.combatXpPotionMult ?? 1) : 1;
      const obXpMult = (omegaBoostRef.current.active && omegaBoostRef.current.remainingMs > 0) ? 10 : 1;
      const xpGain = calculateXpGain(state.enemy.level) * rewardMult * bonusMult * xpMult * eventXpMult * gemXpMult * pbXp * combatXpPotMult * obXpMult * (1 + _cXp);
      const goldGain = calculateGoldGain(state.enemy.level) * rewardMult * bonusMult * goldMult * eventGoldMult * gemGoldMult * pbGold * (1 + _cGold);
      const goblinTier  = GOBLIN_BASE_LEVELS[state.enemy.name]        ?? 0;
      const demonTier   = DEMON_BASE_LEVELS[state.enemy.name]         ?? 0;
      const eclipseTier = ECLIPSE_GOLEM_BASE_LEVELS[state.enemy.name] ?? 0;
      const goblinBloodKey = (goblinTier >= 5 && GOBLIN_BLOOD_BY_TIER[goblinTier] && Math.random() < 0.000625)
        ? GOBLIN_BLOOD_BY_TIER[goblinTier].key
        : undefined;
      const demonBloodKey = (demonTier >= 5 && DEMON_BLOOD_BY_TIER[demonTier] && Math.random() < 0.000625)
        ? DEMON_BLOOD_BY_TIER[demonTier].key
        : undefined;
      const oculusKey = (eclipseTier >= 5 && OCULUS_BY_TIER[eclipseTier] && Math.random() < 0.000625)
        ? OCULUS_BY_TIER[eclipseTier].key
        : undefined;
      wSetTimeout(() => {
        dispatch({ type: 'ENEMY_DIED', payload: { xpGain, goldGain, goblinBloodKey, demonBloodKey, oculusKey } });
        wSetTimeout(() => {
          if (state.pitMode) {
            // Pit: advance wave, pick next enemy from previously killed enemies
            const killedNames = Object.keys(state.enemyKillCounts).filter(n => (state.enemyKillCounts[n] ?? 0) > 0 && n !== 'Training Dummy');
            const nextWave = state.pitWave + 1;
            const nextEnemy = spawnPitEnemy(nextWave, killedNames);
            dispatch({ type: 'PIT_NEXT_WAVE', payload: { nextEnemy } });
          } else {
            const zoneData = ZONES[state.zone.zoneId];
            const newKillsInZone = state.zone.killsInZone + 1;
            const wouldAdvance =
              !state.targetEnemyName &&
              zoneData &&
              newKillsInZone >= zoneData.killsToAdvance &&
              state.zone.zoneId < ZONES.length - 1;
            const nextCandidateId = state.zone.zoneId + 1;
            const portalGated = nextCandidateId >= 13 && nextCandidateId <= 50 && !(state.portalsBuilt ?? {})[nextCandidateId];
            const zoneLocked = state.lockedZoneId === state.zone.zoneId;
            const advanceZone = wouldAdvance && !zoneLocked && !portalGated;
            const nextZoneId = advanceZone ? nextCandidateId : state.zone.zoneId;
            // When locked or portal-gated and quota is hit, loop the zone
            const nextKillsInZone = advanceZone ? 0 : (wouldAdvance && (zoneLocked || portalGated) ? 0 : newKillsInZone);
            const nextEnemy = state.targetEnemyName
              ? spawnEnemyByName(state.targetEnemyName, state.enemyKillCounts, nextZoneId)
              : spawnEnemy(nextZoneId, nextKillsInZone, state.enemyKillCounts, nextZoneId === 12 && isMeadowWindowActive() ? 5 : undefined);
            const overflowNow = state.overflowExpiry && Date.now() < state.overflowExpiry;
            const rawOverkill = (overflowNow && rawEnemyHpAfter < 0) ? Math.abs(rawEnemyHpAfter) : 0;
            const overflowDmgBonus = 1 + ((state.overflowLevel ?? 1) - 1) * 0.01;
            const overkillDmg = rawOverkill > 0 ? Math.floor(rawOverkill * overflowDmgBonus) : 0;
            dispatch({ type: 'SPAWN_NEXT_ENEMY', payload: { enemy: nextEnemy, advanceZone: !!advanceZone, lockedLoop: !!(wouldAdvance && (zoneLocked || portalGated)), overflowOverkill: overkillDmg } });
          }
          lockedRef.current = false;
        }, d(1200));
      }, d(600));
    } else {
      wSetTimeout(() => {
        if (state.enemy.noAttack) {
          wSetTimeout(() => {
            dispatch({ type: 'SET_PHASE', payload: 'idle' });
            lockedRef.current = false;
          }, d(700));
          return;
        }
        const burstActive = state.burstExpiry && Date.now() < state.burstExpiry;
        const burstLvl = state.burstLevel ?? 1;
        const burstDodgeMult = burstActive ? (1 + (5 + (burstLvl - 1) * 0.1) / 100) : 1;
        const effectiveDodge = Math.min(0.80, state.player.dodge * burstDodgeMult);
        const dodged = Math.random() < effectiveDodge;
        // ── Ability: Armor Pierce — bypass a fraction of player defense ────
        const piercedDefense = (!dodged && state.enemy.armorPierce)
          ? Math.max(0, Math.round(totalDefense * (1 - state.enemy.armorPierce)))
          : totalDefense;
        const isArmorPierce = !dodged && !!state.enemy.armorPierce;
        const enemyHit = dodged ? { damage: 0, isCrit: false } : calculateDamage(state.enemy.attack, piercedDefense);
        const newPlayerHp = dodged ? state.player.hp : Math.max(0, state.player.hp - enemyHit.damage);
        dispatch({ type: 'ENEMY_ATTACK', payload: { damage: enemyHit.damage, newPlayerHp, isCrit: enemyHit.isCrit, isDodge: dodged, isArmorPierce: isArmorPierce || undefined } });
        if (newPlayerHp <= 0) {
          const hasShield = (state.masteryShieldCount ?? 0) > 0;
          wSetTimeout(() => {
            if (hasShield) {
              dispatch({ type: 'MASTERY_SHIELD_BLOCK', payload: { enemyName: state.enemy.name } });
              wSetTimeout(() => {
                dispatch({ type: 'SET_PHASE', payload: 'idle' });
                lockedRef.current = false;
              }, d(700));
            } else if (state.pitMode) {
              dispatch({ type: 'PIT_PLAYER_DIED', payload: { damage: enemyHit.damage } });
              lockedRef.current = false;
            } else {
              dispatch({ type: 'PLAYER_DIED', payload: { damage: enemyHit.damage } });
              lockedRef.current = false;
            }
          }, d(400));
        } else {
          wSetTimeout(() => {
            dispatch({ type: 'SET_PHASE', payload: 'idle' });
            lockedRef.current = false;
          }, d(700));
        }
      }, d(700));
    }
  }, [state]);

  const handlePotion = useCallback(() => {
    if (state.player.potions <= 0 || state.player.hp >= state.player.maxHp) return;
    dispatch({ type: 'USE_POTION' });
  }, [state.player.potions, state.player.hp, state.player.maxHp]);

  const handleRespawn = useCallback(() => {
    const respawnZoneId = state.lockedZoneId ?? 0;
    const enemy = state.targetEnemyName
      ? spawnEnemyByName(state.targetEnemyName, state.enemyKillCounts, respawnZoneId)
      : spawnEnemy(respawnZoneId, 0, {}, respawnZoneId === 12 && isMeadowWindowActive() ? 5 : undefined);
    dispatch({ type: 'RESPAWN', payload: { enemy } });
  }, [state.targetEnemyName, state.lockedZoneId]);

  const locked = lockedRef.current || state.phase !== 'idle';

  const saveGame = useCallback((): Promise<boolean> => {
    return saveWithTime();
  }, []);

  const resetGame = useCallback(() => {
    dispatch({ type: 'RESTART' });
  }, []);

  const renamePlayer = useCallback((name: string) => {
    dispatch({ type: 'RENAME_PLAYER', payload: { name: name.trim() || 'Hero' } });
  }, []);

  const [heroImage, setHeroImageState] = useState<string | null>(() => localStorage.getItem(HERO_IMAGE_KEY));

  const setHeroImage = useCallback((image: string | null) => {
    if (image) localStorage.setItem(HERO_IMAGE_KEY, image);
    else localStorage.removeItem(HERO_IMAGE_KEY);
    setHeroImageState(image);
  }, []);

  const setGameSpeed = useCallback((v: number) => { speedRef.current = v; }, []);

  return (
    <GameContext.Provider value={{ state, dispatch, handleAttack, handlePotion, handleRespawn, saveGame, resetGame, renamePlayer, heroImage, setHeroImage, locked, sessionSeconds, liveTotalTimePlayed, setGameSpeed, playerBoost, omegaBoost, gatherEvent }}>
      {children}
    </GameContext.Provider>
  );
}

export type { GameContextValue };
