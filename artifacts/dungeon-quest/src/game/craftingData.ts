// ─────────────────────────────────────────────────────────────────────────────
// CRAFTING DATA — enemy drops, materials, gear recipes, potions
// ─────────────────────────────────────────────────────────────────────────────
import { zoneBaseLevel } from './data';

// ── CRAFTING MATERIALS ────────────────────────────────────────────────────────

export interface CraftingMaterial {
  id: string;
  name: string;
  emoji: string;
  zone: number;          // primary zone source (0–11)
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  description: string;
}

export const CRAFTING_MATERIALS: CraftingMaterial[] = [
  // Zone 0 — Dark Woods
  { id: 'goblin_tooth',       name: 'Goblin Tooth',         emoji: '🦷', zone: 0,  rarity: 'common',    description: 'A jagged tooth yanked from a goblin.' },
  { id: 'wolf_fang',          name: 'Wolf Fang',            emoji: '🐺', zone: 0,  rarity: 'common',    description: 'A sharp fang from a forest wolf.' },
  { id: 'goblin_blood',       name: 'Goblin Blood',         emoji: '💧', zone: 0,  rarity: 'uncommon',  description: 'Viscous green blood still warm.' },
  { id: 'shadow_fur',         name: 'Shadow Fur',           emoji: '🖤', zone: 0,  rarity: 'rare',      description: 'Fur that absorbs all light.' },
  { id: 'forest_essence',     name: 'Forest Essence',       emoji: '🌿', zone: 0,  rarity: 'epic',      description: 'The life force of the Dark Woods.' },
  { id: 'goblin_soul',        name: 'Goblin Soul Shard',    emoji: '💠', zone: 0,  rarity: 'legendary', description: 'Almost impossibly rare soul fragment.' },

  // Zone 1 — Dark Cave
  { id: 'bat_wing',           name: 'Bat Wing',             emoji: '🦇', zone: 1,  rarity: 'common',    description: 'Leathery membrane from a cave bat.' },
  { id: 'cave_crystal',       name: 'Cave Crystal',         emoji: '💎', zone: 1,  rarity: 'uncommon',  description: 'A crystal grown in total darkness.' },
  { id: 'vampire_dust',       name: 'Vampire Dust',         emoji: '🌑', zone: 1,  rarity: 'rare',      description: 'Residue of a destroyed vampire bat.' },
  { id: 'echo_core',          name: 'Echolite Core',        emoji: '🔮', zone: 1,  rarity: 'epic',      description: 'Resonates with the cave\'s heartbeat.' },
  { id: 'bat_goddess_tear',   name: 'Bat Goddess Tear',     emoji: '💧', zone: 1,  rarity: 'legendary', description: 'A single tear from the cave deity.' },

  // Zone 2 — Graveyard
  { id: 'bone_shard',         name: 'Bone Shard',           emoji: '🦴', zone: 2,  rarity: 'common',    description: 'A fragment of ancient bone.' },
  { id: 'grave_dust',         name: 'Grave Dust',           emoji: '⚗️', zone: 2,  rarity: 'uncommon',  description: 'Dust from a century-old grave.' },
  { id: 'reaper_fragment',    name: 'Reaper Fragment',      emoji: '⚔️', zone: 2,  rarity: 'rare',      description: 'A shard of a reaper\'s scythe.' },
  { id: 'lich_crystal',       name: 'Lich Crystal',         emoji: '💜', zone: 2,  rarity: 'epic',      description: 'A lich\'s soul imprisoned in crystal.' },
  { id: 'soul_gem',           name: 'Soul Gem',             emoji: '🔵', zone: 2,  rarity: 'legendary', description: 'Countless souls compressed into one gem.' },

  // Zone 3 — Haunted Castle
  { id: 'arcane_dust',        name: 'Arcane Dust',          emoji: '✨', zone: 3,  rarity: 'common',    description: 'Magical residue from a fallen mage.' },
  { id: 'rune_stone',         name: 'Rune Stone',           emoji: '🪨', zone: 3,  rarity: 'uncommon',  description: 'A stone carved with ancient runes.' },
  { id: 'dragon_scale_shard', name: 'Dragon Scale Shard',   emoji: '🐉', zone: 3,  rarity: 'rare',      description: 'A fragment of genuine dragon scale.' },
  { id: 'mana_crystal',       name: 'Mana Crystal',         emoji: '🔷', zone: 3,  rarity: 'epic',      description: 'Pure crystallised mana.' },
  { id: 'dragon_heart',       name: 'Dragon Heart',         emoji: '❤️', zone: 3,  rarity: 'legendary', description: 'The still-beating heart of a dragon lord.' },

  // Zone 4 — Demon Realm
  { id: 'demon_claw',         name: 'Demon Claw',           emoji: '🔴', zone: 4,  rarity: 'common',    description: 'A razor-sharp claw from a demon.' },
  { id: 'hellfire_core',      name: 'Hellfire Core',        emoji: '🔥', zone: 4,  rarity: 'uncommon',  description: 'Burns even underwater.' },
  { id: 'infernal_gem',       name: 'Infernal Gem',         emoji: '🔶', zone: 4,  rarity: 'rare',      description: 'Forged in the fires of the demon realm.' },
  { id: 'demon_essence',      name: 'Demon Essence',        emoji: '🌀', zone: 4,  rarity: 'epic',      description: 'The pure essence of a demon lord.' },
  { id: 'chaos_crystal',      name: 'Chaos Crystal',        emoji: '🌌', zone: 4,  rarity: 'legendary', description: 'A crystal of pure chaos energy.' },

  // Zone 5 — Frozen Tundra
  { id: 'frost_shard',        name: 'Frost Shard',          emoji: '❄️', zone: 5,  rarity: 'common',    description: 'A shard of enchanted ice.' },
  { id: 'glacial_crystal',    name: 'Glacial Crystal',      emoji: '💠', zone: 5,  rarity: 'uncommon',  description: 'Formed over millennia in glacial ice.' },
  { id: 'permafrost_core',    name: 'Permafrost Core',      emoji: '🧊', zone: 5,  rarity: 'rare',      description: 'Never melts, even in volcanic heat.' },
  { id: 'blizzard_essence',   name: 'Blizzard Essence',     emoji: '🌨️', zone: 5,  rarity: 'epic',      description: 'Captured essence of a polar blizzard.' },
  { id: 'ancient_ice',        name: 'Ancient Ice',          emoji: '⚪', zone: 5,  rarity: 'legendary', description: 'Ice from before the world\'s creation.' },

  // Zone 6 — Volcanic Crater
  { id: 'magma_shard',        name: 'Magma Shard',          emoji: '🔶', zone: 6,  rarity: 'common',    description: 'A cooled fragment of volcanic magma.' },
  { id: 'ember_crystal',      name: 'Ember Crystal',        emoji: '🔥', zone: 6,  rarity: 'uncommon',  description: 'A crystal that radiates constant heat.' },
  { id: 'volcanic_core',      name: 'Volcanic Core',        emoji: '🌋', zone: 6,  rarity: 'rare',      description: 'The dense core of a volcano.' },
  { id: 'cinder_essence',     name: 'Cinder Essence',       emoji: '💫', zone: 6,  rarity: 'epic',      description: 'Ash from the world\'s oldest fire.' },
  { id: 'primordial_flame',   name: 'Primordial Flame',     emoji: '🔱', zone: 6,  rarity: 'legendary', description: 'A flame that has burned since creation.' },

  // Zone 7 — Sunken Ruins
  { id: 'sea_scale',          name: 'Sea Scale',            emoji: '🐟', zone: 7,  rarity: 'common',    description: 'A scale from a deep-sea creature.' },
  { id: 'abyssal_pearl',      name: 'Abyssal Pearl',        emoji: '⭕', zone: 7,  rarity: 'uncommon',  description: 'Formed in the deepest ocean trenches.' },
  { id: 'leviathan_fin',      name: 'Leviathan Fin',        emoji: '🌊', zone: 7,  rarity: 'rare',      description: 'A fin from the great sea leviathan.' },
  { id: 'deep_essence',       name: 'Deep Essence',         emoji: '💧', zone: 7,  rarity: 'epic',      description: 'The distilled essence of the abyss.' },
  { id: 'ocean_soul',         name: 'Ocean Soul',           emoji: '🔵', zone: 7,  rarity: 'legendary', description: 'The living soul of the ocean itself.' },

  // Zone 8 — Cursed Swamp
  { id: 'venom_sac',          name: 'Venom Sac',            emoji: '🐍', zone: 8,  rarity: 'common',    description: 'A sac full of potent venom.' },
  { id: 'cursed_gem',         name: 'Cursed Gem',           emoji: '💚', zone: 8,  rarity: 'uncommon',  description: 'A gem cursed by swamp magic.' },
  { id: 'blight_crystal',     name: 'Blight Crystal',       emoji: '🟢', zone: 8,  rarity: 'rare',      description: 'Crystallised plague energy.' },
  { id: 'plague_essence',     name: 'Plague Essence',       emoji: '☠️', zone: 8,  rarity: 'epic',      description: 'Essence of the most virulent plague.' },
  { id: 'witch_soul',         name: 'Witch Soul',           emoji: '🟣', zone: 8,  rarity: 'legendary', description: 'The soul of the ancient swamp witch.' },

  // Zone 9 — Shadow Realm
  { id: 'shadow_shard',       name: 'Shadow Shard',         emoji: '🌑', zone: 9,  rarity: 'common',    description: 'A shard of solidified darkness.' },
  { id: 'void_crystal',       name: 'Void Crystal',         emoji: '💜', zone: 9,  rarity: 'uncommon',  description: 'A crystal from the void between worlds.' },
  { id: 'umbra_core',         name: 'Umbra Core',           emoji: '⚫', zone: 9,  rarity: 'rare',      description: 'The core of a shadow entity.' },
  { id: 'darkness_essence',   name: 'Darkness Essence',     emoji: '🌌', zone: 9,  rarity: 'epic',      description: 'Pure extracted darkness.' },
  { id: 'void_heart',         name: 'Void Heart',           emoji: '💗', zone: 9,  rarity: 'legendary', description: 'The beating heart of the void itself.' },

  // Zone 10 — Crystal Cavern
  { id: 'crystal_dust',       name: 'Crystal Dust',         emoji: '💫', zone: 10, rarity: 'common',    description: 'Fine dust from shattered crystals.' },
  { id: 'prismatic_shard',    name: 'Prismatic Shard',      emoji: '🌈', zone: 10, rarity: 'uncommon',  description: 'Refracts light into all colours.' },
  { id: 'diamond_core',       name: 'Diamond Core',         emoji: '💎', zone: 10, rarity: 'rare',      description: 'A perfect diamond from the cavern heart.' },
  { id: 'cosmic_crystal',     name: 'Cosmic Crystal',       emoji: '✨', zone: 10, rarity: 'epic',      description: 'A crystal attuned to cosmic energy.' },
  { id: 'infinity_gem',       name: 'Infinity Gem',         emoji: '🟣', zone: 10, rarity: 'legendary', description: 'Contains infinite potential within.' },

  // Zone 11 — Sky Fortress
  { id: 'storm_feather',      name: 'Storm Feather',        emoji: '🪶', zone: 11, rarity: 'common',    description: 'A feather crackling with static.' },
  { id: 'lightning_crystal',  name: 'Lightning Crystal',    emoji: '⚡', zone: 11, rarity: 'uncommon',  description: 'Stores a bolt of lightning within.' },
  { id: 'celestial_core',     name: 'Celestial Core',       emoji: '🌟', zone: 11, rarity: 'rare',      description: 'A core from a celestial being.' },
  { id: 'sky_dragon_scale',   name: 'Sky Dragon Scale',     emoji: '🐉', zone: 11, rarity: 'epic',      description: 'A scale from the sky dragon itself.' },
  { id: 'ethereal_essence',   name: 'Ethereal Essence',     emoji: '🌠', zone: 11, rarity: 'legendary', description: 'The raw essence of the sky fortress.' },
];

export const MATERIAL_BY_ID: Record<string, CraftingMaterial> =
  Object.fromEntries(CRAFTING_MATERIALS.map(m => [m.id, m]));

// ── ZONE DROP POOLS ───────────────────────────────────────────────────────────
// Each zone has 5 materials: [common, uncommon, rare, epic, legendary]
// with drop chances [5%, 1%, 0.5%, 0.05%, 0.001%]

export interface DropEntry {
  materialId: string;
  chance: number; // 0–1
}

const ZONE_DROP_CHANCES = [0.006, 0.00125, 0.000625, 0.0000625, 0.00000125];

const ZONE_MATERIAL_IDS: string[][] = [
  ['goblin_tooth',    'goblin_blood',      'shadow_fur',         'forest_essence',   'goblin_soul'],        // 0
  ['bat_wing',        'cave_crystal',      'vampire_dust',       'echo_core',        'bat_goddess_tear'],   // 1
  ['bone_shard',      'grave_dust',        'reaper_fragment',    'lich_crystal',     'soul_gem'],           // 2
  ['arcane_dust',     'rune_stone',        'dragon_scale_shard', 'mana_crystal',     'dragon_heart'],       // 3
  ['demon_claw',      'hellfire_core',     'infernal_gem',       'demon_essence',    'chaos_crystal'],      // 4
  ['frost_shard',     'glacial_crystal',   'permafrost_core',    'blizzard_essence', 'ancient_ice'],        // 5
  ['magma_shard',     'ember_crystal',     'volcanic_core',      'cinder_essence',   'primordial_flame'],   // 6
  ['sea_scale',       'abyssal_pearl',     'leviathan_fin',      'deep_essence',     'ocean_soul'],         // 7
  ['venom_sac',       'cursed_gem',        'blight_crystal',     'plague_essence',   'witch_soul'],         // 8
  ['shadow_shard',    'void_crystal',      'umbra_core',         'darkness_essence', 'void_heart'],         // 9
  ['crystal_dust',    'prismatic_shard',   'diamond_core',       'cosmic_crystal',   'infinity_gem'],       // 10
  ['storm_feather',   'lightning_crystal', 'celestial_core',     'sky_dragon_scale', 'ethereal_essence'],   // 11
];

// Zone 0 has a second common (wolf_fang) in position 0 — add it to the pool
const ZONE_EXTRA: Record<number, { materialId: string; chance: number }[]> = {
  0: [{ materialId: 'wolf_fang', chance: 0.0125 }],
};

/** Returns the full drop table for enemies in a given zone (0–11). */
export function getZoneDropTable(zoneId: number): DropEntry[] {
  const ids = ZONE_MATERIAL_IDS[zoneId];
  if (!ids) return [];
  const drops: DropEntry[] = ids.map((id, i) => ({ materialId: id, chance: ZONE_DROP_CHANCES[i] }));
  const extra = ZONE_EXTRA[zoneId];
  if (extra) drops.push(...extra);
  return drops;
}

// ── RECIPE HELPERS ────────────────────────────────────────────────────────────

export interface RecipeIngredient {
  materialId: string;
  qty: number;
}

/**
 * Returns the primary zone a given craft tier (1–20) draws materials from.
 * Tier 1–4 → zone 0–2, 5–8 → zone 3–5, 9–12 → zone 6–8, 13–16 → zone 9–10, 17–20 → zone 11
 */
export function tierZone(tier: number): number {
  if (tier <= 4)  return Math.floor((tier - 1) * 0.75); // 0,0,1,2
  if (tier <= 8)  return Math.floor((tier - 5) * 0.75) + 3; // 3,3,4,5
  if (tier <= 12) return Math.floor((tier - 9) * 0.75) + 6; // 6,6,7,8
  if (tier <= 16) return tier <= 14 ? 9 : 10;
  return 11;
}

function matIdAt(zone: number, rarityIndex: number): string {
  return ZONE_MATERIAL_IDS[Math.min(zone, 11)][rarityIndex] ?? ZONE_MATERIAL_IDS[0][0];
}

/** Quantity of primary material needed at each tier (1–20). */
const PRIMARY_QTY = [
  5, 15, 40, 100,                         // tier 1–4
  300, 800, 2_000, 5_000,                 // tier 5–8
  12_000, 30_000, 75_000, 200_000,        // tier 9–12
  500_000, 1_200_000, 3_000_000, 7_500_000, // tier 13–16
  18_000_000, 45_000_000, 110_000_000, 280_000_000, // tier 17–20
];

/** Quantity of secondary material (one zone behind) needed. */
const SECONDARY_QTY = [
  0, 0, 0, 0,
  50, 150, 400, 1_000,
  2_500, 6_000, 15_000, 40_000,
  100_000, 250_000, 600_000, 1_500_000,
  4_000_000, 10_000_000, 25_000_000, 60_000_000,
];

/** Quantity of tertiary material (two zones behind) needed. */
const TERTIARY_QTY = [
  0, 0, 0, 0,
  0, 0, 0, 0,
  500, 1_200, 3_000, 8_000,
  20_000, 50_000, 120_000, 300_000,
  800_000, 2_000_000, 5_000_000, 12_000_000,
];

// ── Gathering material IDs per node type (4 nodes × 10 tier-bands) ──────────
// Band 0 = T1 common, Band 9 = T10 legendary. Used to inject gather
// ingredients into higher-tier gear recipes.
const GATHER_NODE_MATS = [
  // [0] forest
  ['rough_lumber','forest_herb','dusk_mushroom','bloodbloom','beast_claw','ancient_bark','wisp_essence','bone_fungus','shadowwood_heart','forest_god_tear'],
  // [1] mountain
  ['iron_chunk','coal_seam','steel_scrap','frost_vein','silver_dust','mana_stone','gold_nugget','thunder_ore','dragonsteel_ore','volcano_core'],
  // [2] quarry
  ['common_stone','flint_shard','amber_chunk','sapphire_dust','blood_ruby','void_quartz','star_crystal','shattered_prism','titan_gem','world_stone'],
  // [3] fishing
  ['river_fish','marsh_shrimp','deepwater_fish','dark_squid','pearl_shell','tidal_rune','abyssal_crawler','void_shark_fin','sea_dragon_scale','leviathan_tooth'],
] as const;

// Per gear tier (0-indexed): [band1, qty1, band2, qty2] — band -1 = none
// nodeIdx = typeIndex % 4 picks which gather node's materials are used.
const GEAR_GATHER_BANDS: ReadonlyArray<[number, number, number, number]> = [
  [-1,   0, -1,   0],  // T1
  [-1,   0, -1,   0],  // T2
  [-1,   0, -1,   0],  // T3
  [-1,   0, -1,   0],  // T4
  [-1,   0, -1,   0],  // T5
  [ 0, 200, -1,   0],  // T6:  200 T1 gather mat
  [ 0, 600, -1,   0],  // T7:  600 T1 gather mat
  [ 1, 100, -1,   0],  // T8:  100 T2 gather mat
  [ 1, 250,  0, 800],  // T9:  250 T2 + 800 T1
  [ 2,  60,  1, 200],  // T10:  60 T3 + 200 T2
  [ 2, 150,  1, 400],  // T11: 150 T3 + 400 T2
  [ 3,  80,  2, 250],  // T12:  80 T4 + 250 T3
  [ 3, 200,  2, 600],  // T13: 200 T4 + 600 T3
  [ 4, 100,  3, 300],  // T14: 100 T5 + 300 T4
  [ 4, 250,  3, 700],  // T15: 250 T5 + 700 T4
  [ 5,  50,  4, 200],  // T16:  50 T6 + 200 T5
  [ 6,  25,  5, 100],  // T17:  25 T7 + 100 T6
  [ 7,  12,  6,  50],  // T18:  12 T8 +  50 T7
  [ 8,   6,  7,  25],  // T19:   6 T9 +  25 T8
  [ 9,   3,  8,  12],  // T20:   3 T10 + 12 T9
];

/**
 * Builds a recipe ingredient list for an item at a given tier.
 * typeIndex (0–19) shifts which rarity slot in the zone is used so
 * different item types use different materials even at the same tier.
 * Tiers 6-20 also require gathering-node materials (typeIndex % 4 picks node).
 */
function buildRecipe(tier: number, typeIndex: number): RecipeIngredient[] {
  const t0 = tier - 1; // 0-based
  const pZone = tierZone(tier);
  const sZone = Math.max(0, pZone - 1);
  const tZone = Math.max(0, pZone - 2);

  // Primary rarity slot: rotates between common(0) and uncommon(1) by typeIndex
  const pRarity = typeIndex % 2;
  // Secondary rarity: uncommon or rare
  const sRarity = (typeIndex % 2) + 1;
  // Tertiary rarity: rare
  const tRarity = 2;

  const ingredients: RecipeIngredient[] = [];
  ingredients.push({ materialId: matIdAt(pZone, pRarity), qty: PRIMARY_QTY[t0] });

  if (SECONDARY_QTY[t0] > 0) {
    const sId = matIdAt(sZone, sRarity);
    if (sId !== ingredients[0].materialId) {
      ingredients.push({ materialId: sId, qty: SECONDARY_QTY[t0] });
    } else {
      ingredients[0].qty += SECONDARY_QTY[t0];
    }
  }

  if (TERTIARY_QTY[t0] > 0) {
    const tId = matIdAt(tZone, tRarity);
    const existing = ingredients.find(i => i.materialId === tId);
    if (existing) {
      existing.qty += TERTIARY_QTY[t0];
    } else {
      ingredients.push({ materialId: tId, qty: TERTIARY_QTY[t0] });
    }
  }

  // Gathering ingredients for tiers 6-20
  const [gBand1, gQty1, gBand2, gQty2] = GEAR_GATHER_BANDS[t0];
  const nodeIdx = typeIndex % 4;
  if (gBand1 >= 0 && gQty1 > 0) {
    ingredients.push({ materialId: GATHER_NODE_MATS[nodeIdx][gBand1], qty: gQty1 });
  }
  if (gBand2 >= 0 && gQty2 > 0) {
    ingredients.push({ materialId: GATHER_NODE_MATS[nodeIdx][gBand2], qty: gQty2 });
  }

  return ingredients;
}

// ── WEAPON TYPES ──────────────────────────────────────────────────────────────

export type SecondaryStatType =
  | 'critChance' | 'critDamage' | 'xpBonus' | 'goldBonus'
  | 'dodge' | 'def' | 'hp' | 'healOnKill' | null;

export interface WeaponTypeDef {
  id: string;
  name: string;
  emoji: string;
  description: string;
  atkMult: number;          // multiplier on base ATK formula
  secondaryStat: SecondaryStatType;
  secondaryDesc: string;
}

export const WEAPON_TYPES: WeaponTypeDef[] = [
  { id: 'iron_sword',       name: 'Iron Sword',       emoji: '⚔️',  atkMult: 1.00, secondaryStat: 'critChance',  secondaryDesc: '+Crit Chance',   description: 'A balanced blade forged from iron ore.' },
  { id: 'battle_axe',       name: 'Battle Axe',       emoji: '🪓',  atkMult: 1.12, secondaryStat: null,          secondaryDesc: 'Pure ATK power', description: 'Pure striking power, no frills.' },
  { id: 'war_hammer',       name: 'War Hammer',       emoji: '🔨',  atkMult: 1.08, secondaryStat: 'def',         secondaryDesc: '+DEF',           description: 'So heavy it doubles as armour.' },
  { id: 'dagger',           name: 'Dagger',           emoji: '🗡️',  atkMult: 0.82, secondaryStat: 'critChance',  secondaryDesc: '+Crit Chance',   description: 'Low ATK but crits constantly.' },
  { id: 'spear',            name: 'Spear',            emoji: '🏹',  atkMult: 1.00, secondaryStat: 'dodge',       secondaryDesc: '+Dodge',         description: 'Keeps enemies at range.' },
  { id: 'arcane_staff',     name: 'Arcane Staff',     emoji: '🪄',  atkMult: 0.88, secondaryStat: 'xpBonus',     secondaryDesc: '+XP Bonus%',     description: 'Channels magical energy into XP.' },
  { id: 'gold_wand',        name: 'Gold Wand',        emoji: '✨',  atkMult: 0.88, secondaryStat: 'goldBonus',   secondaryDesc: '+Gold Bonus%',   description: 'Turns every kill into gold.' },
  { id: 'soul_scythe',      name: 'Soul Scythe',      emoji: '☠️',  atkMult: 0.95, secondaryStat: 'healOnKill',  secondaryDesc: '+Heal on Kill%', description: 'Harvests life from fallen enemies.' },
  { id: 'greatsword',       name: 'Greatsword',       emoji: '🗡️',  atkMult: 1.20, secondaryStat: null,          secondaryDesc: 'Highest ATK',    description: 'The heaviest blade, highest raw damage.' },
  { id: 'halberd',          name: 'Halberd',          emoji: '⚔️',  atkMult: 1.02, secondaryStat: 'def',         secondaryDesc: '+DEF',           description: 'Reach weapon with defensive heft.' },
  { id: 'void_blade',       name: 'Void Blade',       emoji: '🌌', atkMult: 0.95, secondaryStat: 'xpBonus',     secondaryDesc: '+XP Bonus%',     description: 'Forged from void metal. XP leaks out.' },
  { id: 'frost_lance',      name: 'Frost Lance',      emoji: '❄️',  atkMult: 1.00, secondaryStat: 'critDamage',  secondaryDesc: '+Crit Damage%',  description: 'Shatters foes on a critical strike.' },
  { id: 'flame_sword',      name: 'Flame Sword',      emoji: '🔥',  atkMult: 1.05, secondaryStat: 'critDamage',  secondaryDesc: '+Crit Damage%',  description: 'Burns through armour on crits.' },
  { id: 'storm_javelin',    name: 'Storm Javelin',    emoji: '⚡',  atkMult: 1.05, secondaryStat: 'dodge',       secondaryDesc: '+Dodge',         description: 'Lightning-fast strikes and movement.' },
  { id: 'shadow_reaper',    name: 'Shadow Reaper',    emoji: '💀',  atkMult: 1.10, secondaryStat: 'critChance',  secondaryDesc: '+Crit Chance',   description: 'Feared even by the undead.' },
  { id: 'celestial_saber',  name: 'Celestial Saber',  emoji: '🌟',  atkMult: 1.00, secondaryStat: 'xpBonus',     secondaryDesc: '+XP Bonus%',     description: 'Radiates divine XP energy.' },
  { id: 'dragon_fang',      name: 'Dragon Fang',      emoji: '🐉',  atkMult: 0.90, secondaryStat: 'critChance',  secondaryDesc: '+Crit Chance',   description: 'Crits so hard it hurts you too.' },
  { id: 'abyssal_edge',     name: 'Abyssal Edge',     emoji: '🌀',  atkMult: 1.12, secondaryStat: 'goldBonus',   secondaryDesc: '+Gold Bonus%',   description: 'Pulls gold out of the abyss.' },
  { id: 'cosmic_blade',     name: 'Cosmic Blade',     emoji: '🌠',  atkMult: 1.08, secondaryStat: 'xpBonus',     secondaryDesc: '+XP Bonus%',     description: 'The cosmos itself grants wisdom.' },
  { id: 'primordial_edge',  name: 'Primordial Edge',  emoji: '🔱',  atkMult: 1.30, secondaryStat: null,          secondaryDesc: 'Max ATK',        description: 'A weapon forged before time began.' },
];

// ── ARMOR TYPES ───────────────────────────────────────────────────────────────

export interface ArmorTypeDef {
  id: string;
  name: string;
  emoji: string;
  description: string;
  defMult: number;
  hpMult: number;
  secondaryStat: SecondaryStatType;
  secondaryDesc: string;
}

export const ARMOR_TYPES: ArmorTypeDef[] = [
  { id: 'leather_armor',      name: 'Leather Armor',      emoji: '🧥',  defMult: 1.00, hpMult: 1.00, secondaryStat: null,         secondaryDesc: 'Balanced',        description: 'Simple leather, balanced protection.' },
  { id: 'chain_mail',         name: 'Chain Mail',          emoji: '⛓️',  defMult: 1.15, hpMult: 0.90, secondaryStat: null,         secondaryDesc: '+DEF',            description: 'Interlocked rings for superior defence.' },
  { id: 'plate_armor',        name: 'Plate Armor',         emoji: '🛡️',  defMult: 1.25, hpMult: 0.80, secondaryStat: null,         secondaryDesc: 'High DEF',        description: 'Maximum protection, minimum mobility.' },
  { id: 'mage_robe',          name: 'Mage Robe',           emoji: '🪄',  defMult: 0.70, hpMult: 1.00, secondaryStat: 'xpBonus',    secondaryDesc: '+XP Bonus%',      description: 'Thin cloth enchanted with XP magic.' },
  { id: 'druid_garb',         name: 'Druid Garb',          emoji: '🌿',  defMult: 0.75, hpMult: 1.00, secondaryStat: 'goldBonus',  secondaryDesc: '+Gold Bonus%',    description: 'Nature magic converts defence to gold.' },
  { id: 'shadow_cloak',       name: 'Shadow Cloak',        emoji: '🌑',  defMult: 0.85, hpMult: 0.90, secondaryStat: 'dodge',      secondaryDesc: '+Dodge',          description: 'Vanishes into shadow, impossible to hit.' },
  { id: 'demon_hide',         name: 'Demon Hide',          emoji: '🔴',  defMult: 1.20, hpMult: 1.10, secondaryStat: null,         secondaryDesc: '+DEF +HP',        description: 'Tanned demon skin, incredibly tough.' },
  { id: 'frost_plate',        name: 'Frost Plate',         emoji: '❄️',  defMult: 1.10, hpMult: 1.10, secondaryStat: null,         secondaryDesc: '+DEF +HP',        description: 'Armour frozen solid for extra toughness.' },
  { id: 'volcanic_plate',     name: 'Volcanic Plate',      emoji: '🌋',  defMult: 1.22, hpMult: 1.00, secondaryStat: null,         secondaryDesc: 'High DEF',        description: 'Forged in volcanic heat, virtually indestructible.' },
  { id: 'sea_scale_mail',     name: 'Sea Scale Mail',      emoji: '🐟',  defMult: 1.05, hpMult: 1.20, secondaryStat: null,         secondaryDesc: '+HP',             description: 'Leviathan scales give tremendous vitality.' },
  { id: 'cursed_mail',        name: 'Cursed Mail',         emoji: '💚',  defMult: 1.00, hpMult: 1.15, secondaryStat: 'healOnKill', secondaryDesc: '+Heal on Kill%',  description: 'Curses redirect enemy life force to you.' },
  { id: 'void_armor',         name: 'Void Armor',          emoji: '💜',  defMult: 1.00, hpMult: 1.00, secondaryStat: 'xpBonus',    secondaryDesc: '+XP Bonus%',      description: 'Absorbs XP from every hit taken.' },
  { id: 'crystal_plate',      name: 'Crystal Plate',       emoji: '💎',  defMult: 1.18, hpMult: 1.18, secondaryStat: null,         secondaryDesc: '+DEF +HP',        description: 'Crystal shards embedded into plate.' },
  { id: 'storm_plate',        name: 'Storm Plate',         emoji: '⚡',  defMult: 1.10, hpMult: 1.00, secondaryStat: 'dodge',      secondaryDesc: '+Dodge',          description: 'Static field deflects incoming strikes.' },
  { id: 'celestial_robe',     name: 'Celestial Robe',      emoji: '🌟',  defMult: 0.80, hpMult: 1.10, secondaryStat: 'xpBonus',    secondaryDesc: '+XP Bonus%',      description: 'Woven from starlight. Uncomfortable but rewarding.' },
  { id: 'dragon_scale_armor', name: 'Dragon Scale Armor',  emoji: '🐉',  defMult: 1.30, hpMult: 1.10, secondaryStat: null,         secondaryDesc: 'Highest DEF',     description: 'The scales of a slain dragon lord.' },
  { id: 'shadow_mantle',      name: 'Shadow Mantle',       emoji: '🖤',  defMult: 0.90, hpMult: 1.00, secondaryStat: 'dodge',      secondaryDesc: '+Dodge',          description: 'Makes you one with the shadows.' },
  { id: 'abyssal_plate',      name: 'Abyssal Plate',       emoji: '🌌', defMult: 1.25, hpMult: 1.25, secondaryStat: null,         secondaryDesc: '+DEF +HP',        description: 'Forged in the deepest abyss.' },
  { id: 'cosmic_mail',        name: 'Cosmic Mail',         emoji: '🌠',  defMult: 1.15, hpMult: 1.15, secondaryStat: 'xpBonus',    secondaryDesc: '+XP Bonus%',      description: 'Woven from cosmic starlight and void.' },
  { id: 'primordial_armor',   name: 'Primordial Armor',    emoji: '🔱',  defMult: 1.40, hpMult: 1.40, secondaryStat: null,         secondaryDesc: 'Max DEF + HP',    description: 'Armour from before the first age.' },
];

// ── RING / NECKLACE / TALISMAN TYPES ─────────────────────────────────────────

export type AccessoryEffect = {
  atk?: number;
  def?: number;
  hp?: number;
  critChance?: number;   // fraction (e.g. 0.01 = +1%)
  critDamage?: number;   // fraction
  xpBonus?: number;      // fraction
  goldBonus?: number;    // fraction
  dodge?: number;        // fraction
  healOnKill?: number;   // fraction of max HP healed per kill
};

export interface AccessoryTypeDef {
  id: string;
  name: string;
  emoji: string;
  description: string;
  effectLabel: string;
  /** Returns the effect at a given tier (1–20). */
  effect: (tier: number) => AccessoryEffect;
}

// Scaling helpers
const T  = (t: number) => t;                                      // linear
const T2 = (t: number) => t * t;                                  // quadratic
const TP = (t: number, p = 1.5) => Math.pow(t, p);               // power

function atkRing(mult: number): (t: number) => AccessoryEffect {
  return t => ({ atk: Math.round(mult * T2(t) * 120) });
}
function defRing(mult: number): (t: number) => AccessoryEffect {
  return t => ({ def: Math.round(mult * T2(t) * 70) });
}
function hpRing(mult: number): (t: number) => AccessoryEffect {
  return t => ({ hp: Math.round(mult * T2(t) * 400) });
}
function critChanceRing(mult: number): (t: number) => AccessoryEffect {
  return t => ({ critChance: parseFloat((mult * t * 0.002).toFixed(4)) });
}
function critDmgRing(mult: number): (t: number) => AccessoryEffect {
  return t => ({ critDamage: parseFloat((mult * t * 0.005).toFixed(4)) });
}
function xpRing(mult: number): (t: number) => AccessoryEffect {
  return t => ({ xpBonus: parseFloat((mult * t * 0.005).toFixed(4)) });
}
function goldRing(mult: number): (t: number) => AccessoryEffect {
  return t => ({ goldBonus: parseFloat((mult * t * 0.005).toFixed(4)) });
}
function dodgeRing(mult: number): (t: number) => AccessoryEffect {
  return t => ({ dodge: parseFloat((mult * t * 0.001).toFixed(4)) });
}

export const RING_TYPES: AccessoryTypeDef[] = [
  { id: 'iron_ring',       name: 'Iron Ring',        emoji: '💍', description: 'Simple iron band — raw ATK.',            effectLabel: '+ATK',            effect: atkRing(1.00) },
  { id: 'gold_ring',       name: 'Gold Ring',        emoji: '🔶', description: 'Plated in gold — more gold drops.',      effectLabel: '+Gold%',          effect: goldRing(1.20) },
  { id: 'crystal_ring',    name: 'Crystal Ring',     emoji: '💎', description: 'Perfect crystal — crit seeker.',         effectLabel: '+Crit Chance',    effect: critChanceRing(1.20) },
  { id: 'shadow_ring',     name: 'Shadow Ring',      emoji: '🌑', description: 'Dark metal — hard to hit you.',          effectLabel: '+Dodge',          effect: dodgeRing(1.20) },
  { id: 'flame_ring',      name: 'Flame Ring',       emoji: '🔥', description: 'Burns with inner fire — better crits.',  effectLabel: '+Crit Damage',    effect: critDmgRing(1.20) },
  { id: 'frost_ring',      name: 'Frost Ring',       emoji: '❄️', description: 'Frozen HP stored within.',              effectLabel: '+HP',             effect: hpRing(1.00) },
  { id: 'storm_ring',      name: 'Storm Ring',       emoji: '⚡', description: 'Crackling — ATK and DEF.',              effectLabel: '+ATK +DEF',       effect: t => ({ atk: Math.round(T2(t)*60), def: Math.round(T2(t)*35) }) },
  { id: 'void_ring',       name: 'Void Ring',        emoji: '💜', description: 'Absorbs XP from the void.',             effectLabel: '+XP%',            effect: xpRing(1.20) },
  { id: 'ocean_ring',      name: 'Ocean Ring',       emoji: '🌊', description: 'Depth gives vitality.',                 effectLabel: '+HP +DEF',        effect: t => ({ hp: Math.round(T2(t)*250), def: Math.round(T2(t)*45) }) },
  { id: 'dragon_ring',     name: 'Dragon Ring',      emoji: '🐉', description: 'Dragons fear your blows.',              effectLabel: '+ATK +Crit',      effect: t => ({ atk: Math.round(T2(t)*80), critChance: parseFloat((t*0.001).toFixed(4)) }) },
  { id: 'celestial_ring',  name: 'Celestial Ring',   emoji: '🌟', description: 'Heavenly XP and gold.',                 effectLabel: '+XP% +Gold%',     effect: t => ({ xpBonus: parseFloat((t*0.004).toFixed(4)), goldBonus: parseFloat((t*0.004).toFixed(4)) }) },
  { id: 'arcane_ring',     name: 'Arcane Ring',      emoji: '✨', description: 'Magic amplifies ATK and XP.',           effectLabel: '+ATK +XP%',       effect: t => ({ atk: Math.round(T2(t)*70), xpBonus: parseFloat((t*0.003).toFixed(4)) }) },
  { id: 'ancient_ring',    name: 'Ancient Ring',     emoji: '🪨', description: 'Ancient DEF — endures anything.',       effectLabel: '+DEF',            effect: defRing(1.20) },
  { id: 'chaos_ring',      name: 'Chaos Ring',       emoji: '🌌', description: 'Chaotic crits that hit hard.',          effectLabel: '+Crit Chance/Dmg',effect: t => ({ critChance: parseFloat((t*0.0015).toFixed(4)), critDamage: parseFloat((t*0.004).toFixed(4)) }) },
  { id: 'primordial_ring', name: 'Primordial Ring',  emoji: '🔱', description: 'ATK and HP from primordial power.',     effectLabel: '+ATK +HP',        effect: t => ({ atk: Math.round(T2(t)*90), hp: Math.round(T2(t)*300) }) },
  { id: 'soul_ring',       name: 'Soul Ring',        emoji: '💠', description: 'Harvests XP and HP from souls.',        effectLabel: '+XP% +HP',        effect: t => ({ xpBonus: parseFloat((t*0.004).toFixed(4)), hp: Math.round(T2(t)*200) }) },
  { id: 'cosmic_ring',     name: 'Cosmic Ring',      emoji: '🌠', description: 'All stats, small boost.',               effectLabel: 'All Stats',       effect: t => ({ atk: Math.round(T2(t)*40), def: Math.round(T2(t)*25), hp: Math.round(T2(t)*120) }) },
  { id: 'eternity_ring',   name: 'Eternity Ring',    emoji: '♾️', description: 'Eternal ATK power.',                   effectLabel: '+ATK (High)',     effect: atkRing(1.50) },
  { id: 'infinity_ring',   name: 'Infinity Ring',    emoji: '🔮', description: 'Infinite potential across all stats.',  effectLabel: 'All Stats (Med)', effect: t => ({ atk: Math.round(T2(t)*60), def: Math.round(T2(t)*40), hp: Math.round(T2(t)*200), xpBonus: parseFloat((t*0.003).toFixed(4)) }) },
  { id: 'god_ring',        name: 'God Ring',         emoji: '👑', description: 'A ring worn by the gods themselves.',   effectLabel: 'All Stats (Max)', effect: t => ({ atk: Math.round(T2(t)*100), def: Math.round(T2(t)*60), hp: Math.round(T2(t)*350), critChance: parseFloat((t*0.001).toFixed(4)), xpBonus: parseFloat((t*0.002).toFixed(4)), goldBonus: parseFloat((t*0.002).toFixed(4)) }) },
];

export const NECKLACE_TYPES: AccessoryTypeDef[] = [
  { id: 'iron_pendant',       name: 'Iron Pendant',       emoji: '📿', description: 'Heavy iron — extra HP.',             effectLabel: '+HP',             effect: hpRing(1.10) },
  { id: 'gold_chain',         name: 'Gold Chain',          emoji: '🔶', description: 'Shiny gold attracts more gold.',     effectLabel: '+Gold%',          effect: goldRing(1.30) },
  { id: 'crystal_amulet',     name: 'Crystal Amulet',      emoji: '💎', description: 'Crystal focus — better DEF.',       effectLabel: '+DEF',            effect: defRing(1.10) },
  { id: 'shadow_amulet',      name: 'Shadow Amulet',       emoji: '🌑', description: 'Crit when they can\'t see you.',     effectLabel: '+Dodge +Crit',    effect: t => ({ dodge: parseFloat((t*0.001).toFixed(4)), critChance: parseFloat((t*0.001).toFixed(4)) }) },
  { id: 'flame_necklace',     name: 'Flame Necklace',      emoji: '🔥', description: 'Fire boosts strike power.',         effectLabel: '+ATK',            effect: atkRing(0.95) },
  { id: 'frost_pendant',      name: 'Frost Pendant',       emoji: '❄️', description: 'Frozen toughness — HP and DEF.',    effectLabel: '+HP +DEF',        effect: t => ({ hp: Math.round(T2(t)*250), def: Math.round(T2(t)*40) }) },
  { id: 'storm_amulet',       name: 'Storm Amulet',        emoji: '⚡', description: 'Electric ATK and crits.',           effectLabel: '+ATK +Crit',      effect: t => ({ atk: Math.round(T2(t)*70), critChance: parseFloat((t*0.001).toFixed(4)) }) },
  { id: 'void_necklace',      name: 'Void Necklace',       emoji: '💜', description: 'Void channels XP into ATK.',        effectLabel: '+XP% +ATK',       effect: t => ({ xpBonus: parseFloat((t*0.003).toFixed(4)), atk: Math.round(T2(t)*55) }) },
  { id: 'ocean_pendant',      name: 'Ocean Pendant',       emoji: '🌊', description: 'Deep sea blessing — HP and Gold.',  effectLabel: '+HP +Gold%',      effect: t => ({ hp: Math.round(T2(t)*300), goldBonus: parseFloat((t*0.003).toFixed(4)) }) },
  { id: 'dragon_amulet',      name: 'Dragon Amulet',       emoji: '🐉', description: 'Dragon power — ATK versus bosses.', effectLabel: '+ATK +Crit Dmg',  effect: t => ({ atk: Math.round(T2(t)*85), critDamage: parseFloat((t*0.004).toFixed(4)) }) },
  { id: 'celestial_chain',    name: 'Celestial Chain',     emoji: '🌟', description: 'Divine XP, Gold, and HP.',          effectLabel: '+XP +Gold +HP',   effect: t => ({ xpBonus: parseFloat((t*0.003).toFixed(4)), goldBonus: parseFloat((t*0.003).toFixed(4)), hp: Math.round(T2(t)*150) }) },
  { id: 'arcane_amulet',      name: 'Arcane Amulet',       emoji: '✨', description: 'Magical — ATK, XP and crits.',     effectLabel: '+ATK +XP +Crit',  effect: t => ({ atk: Math.round(T2(t)*55), xpBonus: parseFloat((t*0.003).toFixed(4)), critChance: parseFloat((t*0.0008).toFixed(4)) }) },
  { id: 'ancient_pendant',    name: 'Ancient Pendant',     emoji: '🪨', description: 'Ancient DEF store.',                effectLabel: '+DEF (High)',     effect: defRing(1.25) },
  { id: 'chaos_necklace',     name: 'Chaos Necklace',      emoji: '🌌', description: 'Chaos — devastating crits.',        effectLabel: '+Crit Chance/Dmg',effect: t => ({ critChance: parseFloat((t*0.002).toFixed(4)), critDamage: parseFloat((t*0.005).toFixed(4)) }) },
  { id: 'primordial_amulet',  name: 'Primordial Amulet',   emoji: '🔱', description: 'Primordial triple threat.',          effectLabel: '+ATK +HP +DEF',   effect: t => ({ atk: Math.round(T2(t)*70), hp: Math.round(T2(t)*200), def: Math.round(T2(t)*35) }) },
  { id: 'soul_chain',         name: 'Soul Chain',          emoji: '💠', description: 'Souls grant XP, HP, and Gold.',     effectLabel: '+XP +HP +Gold',   effect: t => ({ xpBonus: parseFloat((t*0.003).toFixed(4)), hp: Math.round(T2(t)*160), goldBonus: parseFloat((t*0.003).toFixed(4)) }) },
  { id: 'cosmic_necklace',    name: 'Cosmic Necklace',     emoji: '🌠', description: 'Medium boost to all stats.',        effectLabel: 'All Stats (Med)', effect: t => ({ atk: Math.round(T2(t)*50), def: Math.round(T2(t)*30), hp: Math.round(T2(t)*150), xpBonus: parseFloat((t*0.002).toFixed(4)) }) },
  { id: 'eternity_amulet',    name: 'Eternity Amulet',     emoji: '♾️', description: 'Endless HP reserves.',             effectLabel: '+HP (High)',      effect: hpRing(1.50) },
  { id: 'infinity_pendant',   name: 'Infinity Pendant',    emoji: '🔮', description: 'Infinite all-stat amplifier.',      effectLabel: 'All Stats (High)',effect: t => ({ atk: Math.round(T2(t)*65), def: Math.round(T2(t)*40), hp: Math.round(T2(t)*220), goldBonus: parseFloat((t*0.003).toFixed(4)) }) },
  { id: 'god_necklace',       name: 'God Necklace',        emoji: '👑', description: 'The gods\' own adornment.',         effectLabel: 'All Stats (Max)', effect: t => ({ atk: Math.round(T2(t)*90), def: Math.round(T2(t)*55), hp: Math.round(T2(t)*320), critChance: parseFloat((t*0.001).toFixed(4)), critDamage: parseFloat((t*0.003).toFixed(4)), xpBonus: parseFloat((t*0.002).toFixed(4)), goldBonus: parseFloat((t*0.002).toFixed(4)) }) },
];

export const TALISMAN_TYPES: AccessoryTypeDef[] = [
  { id: 'warrior_talisman',   name: 'Warrior Talisman',   emoji: '⚔️',  description: 'Pure warrior focus — raw ATK.',       effectLabel: '+ATK',            effect: atkRing(1.05) },
  { id: 'guardian_talisman',  name: 'Guardian Talisman',  emoji: '🛡️',  description: 'Shield-bearer — DEF and HP.',          effectLabel: '+DEF +HP',        effect: t => ({ def: Math.round(T2(t)*80), hp: Math.round(T2(t)*300) }) },
  { id: 'hunter_talisman',    name: 'Hunter Talisman',    emoji: '🎯',  description: 'Never misses — high crit.',            effectLabel: '+Crit Chance',    effect: critChanceRing(1.30) },
  { id: 'scholar_talisman',   name: 'Scholar Talisman',   emoji: '📚',  description: 'Knowledge is XP power.',              effectLabel: '+XP%',            effect: xpRing(1.30) },
  { id: 'merchant_talisman',  name: 'Merchant Talisman',  emoji: '💰',  description: 'Commerce flows — extra gold.',         effectLabel: '+Gold%',          effect: goldRing(1.40) },
  { id: 'shadow_talisman',    name: 'Shadow Talisman',    emoji: '🌑',  description: 'Ghosts can\'t dodge a ghost.',          effectLabel: '+Dodge (High)',   effect: dodgeRing(1.40) },
  { id: 'berserker_talisman', name: 'Berserker Talisman', emoji: '🪓',  description: 'Berserk ATK with critical bursts.',   effectLabel: '+ATK +Crit Dmg',  effect: t => ({ atk: Math.round(T2(t)*85), critDamage: parseFloat((t*0.005).toFixed(4)) }) },
  { id: 'healer_talisman',    name: 'Healer Talisman',    emoji: '❤️',  description: 'Heals with every kill.',              effectLabel: '+Heal on Kill',   effect: t => ({ healOnKill: parseFloat((t*0.0005).toFixed(5)), hp: Math.round(T2(t)*200) }) },
  { id: 'slayer_talisman',    name: 'Slayer Talisman',    emoji: '💀',  description: 'Extra damage to bosses.',             effectLabel: '+ATK +Crit Chc',  effect: t => ({ atk: Math.round(T2(t)*70), critChance: parseFloat((t*0.0015).toFixed(4)) }) },
  { id: 'arcane_talisman',    name: 'Arcane Talisman',    emoji: '✨',  description: 'Magic — XP converts to ATK.',         effectLabel: '+XP% +ATK',       effect: t => ({ xpBonus: parseFloat((t*0.004).toFixed(4)), atk: Math.round(T2(t)*60) }) },
  { id: 'fortune_talisman',   name: 'Fortune Talisman',   emoji: '🍀',  description: 'Fortune favours the rich.',           effectLabel: '+Gold% +ATK',     effect: t => ({ goldBonus: parseFloat((t*0.004).toFixed(4)), atk: Math.round(T2(t)*60) }) },
  { id: 'storm_talisman',     name: 'Storm Talisman',     emoji: '⚡',  description: 'Speed and power of the storm.',       effectLabel: '+ATK +Dodge +Crit',effect: t => ({ atk: Math.round(T2(t)*55), dodge: parseFloat((t*0.0008).toFixed(4)), critChance: parseFloat((t*0.001).toFixed(4)) }) },
  { id: 'void_talisman',      name: 'Void Talisman',      emoji: '💜',  description: 'Void rewards — XP, Gold, HP.',        effectLabel: '+XP +Gold +HP',   effect: t => ({ xpBonus: parseFloat((t*0.003).toFixed(4)), goldBonus: parseFloat((t*0.003).toFixed(4)), hp: Math.round(T2(t)*180) }) },
  { id: 'dragon_talisman',    name: 'Dragon Talisman',    emoji: '🐉',  description: 'Full dragon power — all bonuses.',    effectLabel: '+ATK +All Bonus', effect: t => ({ atk: Math.round(T2(t)*75), xpBonus: parseFloat((t*0.002).toFixed(4)), goldBonus: parseFloat((t*0.002).toFixed(4)), critChance: parseFloat((t*0.001).toFixed(4)) }) },
  { id: 'celestial_talisman', name: 'Celestial Talisman', emoji: '🌟',  description: 'Divine XP, Gold and ATK trinity.',    effectLabel: '+XP +Gold +ATK',  effect: t => ({ xpBonus: parseFloat((t*0.003).toFixed(4)), goldBonus: parseFloat((t*0.003).toFixed(4)), atk: Math.round(T2(t)*65) }) },
  { id: 'ancient_talisman',   name: 'Ancient Talisman',   emoji: '🪨',  description: 'Ancient resilience — DEF, HP, ATK.', effectLabel: '+DEF +HP +ATK',   effect: t => ({ def: Math.round(T2(t)*55), hp: Math.round(T2(t)*200), atk: Math.round(T2(t)*45) }) },
  { id: 'chaos_talisman',     name: 'Chaos Talisman',     emoji: '🌌', description: 'Chaos — massive all-stat spike.',     effectLabel: 'All Stats (High)',effect: t => ({ atk: Math.round(T2(t)*70), def: Math.round(T2(t)*40), hp: Math.round(T2(t)*220), critChance: parseFloat((t*0.001).toFixed(4)), critDamage: parseFloat((t*0.003).toFixed(4)) }) },
  { id: 'soul_talisman',      name: 'Soul Talisman',      emoji: '💠',  description: 'Soul power flows into everything.',   effectLabel: '+XP +HP +ATK +Gold',effect: t => ({ xpBonus: parseFloat((t*0.003).toFixed(4)), hp: Math.round(T2(t)*170), atk: Math.round(T2(t)*55), goldBonus: parseFloat((t*0.003).toFixed(4)) }) },
  { id: 'infinity_talisman',  name: 'Infinity Talisman',  emoji: '🔮',  description: 'Infinite stat amplification.',        effectLabel: 'All Stats (V.High)',effect: t => ({ atk: Math.round(T2(t)*80), def: Math.round(T2(t)*50), hp: Math.round(T2(t)*270), xpBonus: parseFloat((t*0.003).toFixed(4)), goldBonus: parseFloat((t*0.003).toFixed(4)), critChance: parseFloat((t*0.001).toFixed(4)) }) },
  { id: 'primordial_talisman',name: 'Primordial Talisman',emoji: '🔱',  description: 'The apex of all talismans.',           effectLabel: 'Max All Stats',   effect: t => ({ atk: Math.round(T2(t)*110), def: Math.round(T2(t)*70), hp: Math.round(T2(t)*380), critChance: parseFloat((t*0.0015).toFixed(4)), critDamage: parseFloat((t*0.004).toFixed(4)), xpBonus: parseFloat((t*0.003).toFixed(4)), goldBonus: parseFloat((t*0.003).toFixed(4)), dodge: parseFloat((t*0.0008).toFixed(4)) }) },
];

// ── CRAFTED ITEM DEFINITIONS ─────────────────────────────────────────────────

export type CraftedGearSlot = 'weapon' | 'armor' | 'ring' | 'necklace' | 'talisman';

export interface CraftedGearDef {
  slot: CraftedGearSlot;
  typeId: string;
  tier: number;       // 1–20
  name: string;
  emoji: string;
  stats: {
    atk?: number;
    def?: number;
    hp?: number;
    critChance?: number;
    critDamage?: number;
    xpBonus?: number;
    goldBonus?: number;
    dodge?: number;
    healOnKill?: number;
  };
  recipe: RecipeIngredient[];
}

// Weapon ATK formula: round(typeMult * tier^2 * 250)
function weaponAtk(atkMult: number, tier: number): number {
  return Math.round(atkMult * tier * tier * 250);
}

// Secondary weapon stat per tier (small fraction for percent stats)
function weaponSecondary(type: WeaponTypeDef, tier: number): Partial<CraftedGearDef['stats']> {
  const s = type.secondaryStat;
  if (!s) return {};
  const t = tier;
  switch (s) {
    case 'critChance':  return { critChance:  parseFloat((t * 0.002).toFixed(4)) };
    case 'critDamage':  return { critDamage:  parseFloat((t * 0.005).toFixed(4)) };
    case 'xpBonus':     return { xpBonus:     parseFloat((t * 0.005).toFixed(4)) };
    case 'goldBonus':   return { goldBonus:   parseFloat((t * 0.005).toFixed(4)) };
    case 'dodge':       return { dodge:       parseFloat((t * 0.001).toFixed(4)) };
    case 'def':         return { def:         Math.round(t * t * 50) };
    case 'hp':          return { hp:          Math.round(t * t * 200) };
    case 'healOnKill':  return { healOnKill:  parseFloat((t * 0.0004).toFixed(5)) };
    default:            return {};
  }
}

// Armor DEF formula: round(defMult * tier^2 * 150) — HP: round(hpMult * tier^2 * 500)
function armorStats(type: ArmorTypeDef, tier: number): CraftedGearDef['stats'] {
  const base: CraftedGearDef['stats'] = {
    def: Math.round(type.defMult * tier * tier * 150),
    hp:  Math.round(type.hpMult  * tier * tier * 500),
  };
  const s = type.secondaryStat;
  if (!s) return base;
  switch (s) {
    case 'xpBonus':    return { ...base, xpBonus:   parseFloat((tier * 0.004).toFixed(4)) };
    case 'goldBonus':  return { ...base, goldBonus:  parseFloat((tier * 0.004).toFixed(4)) };
    case 'dodge':      return { ...base, dodge:      parseFloat((tier * 0.001).toFixed(4)) };
    case 'healOnKill': return { ...base, healOnKill: parseFloat((tier * 0.0003).toFixed(5)) };
    default:           return base;
  }
}

/** Pre-built weapon definitions for all 20 types × 20 tiers. */
export const ALL_WEAPON_DEFS: CraftedGearDef[] = WEAPON_TYPES.flatMap((type, ti) =>
  Array.from({ length: 20 }, (_, i) => {
    const tier = i + 1;
    const tierLabel = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'][i];
    return {
      slot: 'weapon' as const,
      typeId: type.id,
      tier,
      name: `${type.name} ${tierLabel}`,
      emoji: type.emoji,
      stats: { atk: weaponAtk(type.atkMult, tier), ...weaponSecondary(type, tier) },
      recipe: buildRecipe(tier, ti),
    };
  })
);

/** Pre-built armor definitions for all 20 types × 20 tiers. */
export const ALL_ARMOR_DEFS: CraftedGearDef[] = ARMOR_TYPES.flatMap((type, ti) =>
  Array.from({ length: 20 }, (_, i) => {
    const tier = i + 1;
    const tierLabel = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'][i];
    return {
      slot: 'armor' as const,
      typeId: type.id,
      tier,
      name: `${type.name} ${tierLabel}`,
      emoji: type.emoji,
      stats: armorStats(type, tier),
      recipe: buildRecipe(tier, ti),
    };
  })
);

/** Pre-built ring definitions. */
export const ALL_RING_DEFS: CraftedGearDef[] = RING_TYPES.flatMap((type, ti) =>
  Array.from({ length: 20 }, (_, i) => {
    const tier = i + 1;
    const tierLabel = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'][i];
    return {
      slot: 'ring' as const,
      typeId: type.id,
      tier,
      name: `${type.name} ${tierLabel}`,
      emoji: type.emoji,
      stats: type.effect(tier),
      recipe: buildRecipe(tier, ti),
    };
  })
);

/** Pre-built necklace definitions. */
export const ALL_NECKLACE_DEFS: CraftedGearDef[] = NECKLACE_TYPES.flatMap((type, ti) =>
  Array.from({ length: 20 }, (_, i) => {
    const tier = i + 1;
    const tierLabel = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'][i];
    return {
      slot: 'necklace' as const,
      typeId: type.id,
      tier,
      name: `${type.name} ${tierLabel}`,
      emoji: type.emoji,
      stats: type.effect(tier),
      recipe: buildRecipe(tier, ti),
    };
  })
);

/** Pre-built talisman definitions. */
export const ALL_TALISMAN_DEFS: CraftedGearDef[] = TALISMAN_TYPES.flatMap((type, ti) =>
  Array.from({ length: 20 }, (_, i) => {
    const tier = i + 1;
    const tierLabel = ['I','II','III','IV','V','VI','VII','VIII','IX','X','XI','XII','XIII','XIV','XV','XVI','XVII','XVIII','XIX','XX'][i];
    return {
      slot: 'talisman' as const,
      typeId: type.id,
      tier,
      name: `${type.name} ${tierLabel}`,
      emoji: type.emoji,
      stats: type.effect(tier),
      recipe: buildRecipe(tier, ti),
    };
  })
);

// Quick lookup: slot → typeId → tier → def
export const GEAR_DEF_BY_KEY: Record<CraftedGearSlot, Record<string, CraftedGearDef[]>> = {
  weapon:   Object.fromEntries(WEAPON_TYPES.map(t => [t.id,   ALL_WEAPON_DEFS.filter(d => d.typeId === t.id)])),
  armor:    Object.fromEntries(ARMOR_TYPES.map(t =>  [t.id,   ALL_ARMOR_DEFS.filter(d => d.typeId === t.id)])),
  ring:     Object.fromEntries(RING_TYPES.map(t =>   [t.id,   ALL_RING_DEFS.filter(d => d.typeId === t.id)])),
  necklace: Object.fromEntries(NECKLACE_TYPES.map(t =>[t.id,  ALL_NECKLACE_DEFS.filter(d => d.typeId === t.id)])),
  talisman: Object.fromEntries(TALISMAN_TYPES.map(t =>[t.id,  ALL_TALISMAN_DEFS.filter(d => d.typeId === t.id)])),
};

export function getGearDef(slot: CraftedGearSlot, typeId: string, tier: number): CraftedGearDef | undefined {
  return GEAR_DEF_BY_KEY[slot]?.[typeId]?.[tier - 1];
}

// ── COMBAT POTIONS ────────────────────────────────────────────────────────────

export interface XpPotionDef {
  key: string;
  name: string;
  emoji: string;
  xpMult: number;       // multiplier (e.g. 1.5 = +50%)
  durationMs: number;   // active duration in milliseconds
  recipe: RecipeIngredient[];
}

export interface GatherPotionDef {
  key: string;
  name: string;
  emoji: string;
  xpMult: number;       // gathering XP multiplier
  ticks: number;        // number of gathering actions it covers
  recipe: RecipeIngredient[];
}

export const XP_POTION_DEFS: XpPotionDef[] = [
  {
    key: 'combat_xp_minor',
    name: 'Minor XP Elixir',
    emoji: '🧪',
    xpMult: 1.25,
    durationMs: 30 * 60 * 1000,
    recipe: [
      { materialId: 'goblin_blood',  qty: 10 },
      { materialId: 'arcane_dust',   qty: 5  },
      { materialId: 'rough_lumber',  qty: 50 },
    ],
  },
  {
    key: 'combat_xp_lesser',
    name: 'Lesser XP Elixir',
    emoji: '🧪',
    xpMult: 1.50,
    durationMs: 30 * 60 * 1000,
    recipe: [
      { materialId: 'goblin_blood',  qty: 50 },
      { materialId: 'arcane_dust',   qty: 30 },
      { materialId: 'cave_crystal',  qty: 20 },
      { materialId: 'forest_herb',   qty: 30 },
    ],
  },
  {
    key: 'combat_xp_normal',
    name: 'XP Elixir',
    emoji: '⚗️',
    xpMult: 2.00,
    durationMs: 45 * 60 * 1000,
    recipe: [
      { materialId: 'grave_dust',    qty: 200 },
      { materialId: 'rune_stone',    qty: 100 },
      { materialId: 'demon_claw',    qty: 150 },
      { materialId: 'dusk_mushroom', qty: 25  },
    ],
  },
  {
    key: 'combat_xp_greater',
    name: 'Greater XP Elixir',
    emoji: '⚗️',
    xpMult: 3.00,
    durationMs: 60 * 60 * 1000,
    recipe: [
      { materialId: 'lich_crystal',  qty: 500   },
      { materialId: 'mana_crystal',  qty: 300   },
      { materialId: 'hellfire_core', qty: 800   },
      { materialId: 'frost_shard',   qty: 1_000 },
      { materialId: 'beast_claw',    qty: 20    },
      { materialId: 'blood_ruby',    qty: 15    },
    ],
  },
  {
    key: 'combat_xp_supreme',
    name: 'Supreme XP Elixir',
    emoji: '🔮',
    xpMult: 5.00,
    durationMs: 60 * 60 * 1000,
    recipe: [
      { materialId: 'soul_gem',        qty: 200 },
      { materialId: 'dragon_heart',    qty: 100 },
      { materialId: 'chaos_crystal',   qty: 150 },
      { materialId: 'ancient_ice',     qty: 100 },
      { materialId: 'primordial_flame',qty: 50  },
      { materialId: 'ancient_bark',    qty: 10  },
      { materialId: 'void_quartz',     qty: 5   },
    ],
  },
];

export const GATHER_POTION_DEFS: GatherPotionDef[] = [
  {
    key: 'gather_xp_minor',
    name: 'Minor Gathering Tonic',
    emoji: '🌿',
    xpMult: 1.25,
    ticks: 100,
    recipe: [
      { materialId: 'goblin_tooth',  qty: 20  },
      { materialId: 'bat_wing',      qty: 20  },
      { materialId: 'rough_lumber',  qty: 100 },
      { materialId: 'river_fish',    qty: 50  },
    ],
  },
  {
    key: 'gather_xp_lesser',
    name: 'Lesser Gathering Tonic',
    emoji: '🌿',
    xpMult: 1.50,
    ticks: 250,
    recipe: [
      { materialId: 'wolf_fang',     qty: 80  },
      { materialId: 'bone_shard',    qty: 60  },
      { materialId: 'goblin_blood',  qty: 40  },
      { materialId: 'coal_seam',     qty: 60  },
      { materialId: 'forest_herb',   qty: 30  },
    ],
  },
  {
    key: 'gather_xp_normal',
    name: 'Gathering Tonic',
    emoji: '🧴',
    xpMult: 2.00,
    ticks: 500,
    recipe: [
      { materialId: 'grave_dust',    qty: 300 },
      { materialId: 'arcane_dust',   qty: 200 },
      { materialId: 'demon_claw',    qty: 250 },
      { materialId: 'steel_scrap',   qty: 50  },
      { materialId: 'amber_chunk',   qty: 25  },
    ],
  },
  {
    key: 'gather_xp_greater',
    name: 'Greater Gathering Tonic',
    emoji: '🧴',
    xpMult: 3.00,
    ticks: 1_000,
    recipe: [
      { materialId: 'mana_crystal',  qty: 500 },
      { materialId: 'frost_shard',   qty: 800 },
      { materialId: 'hellfire_core', qty: 600 },
      { materialId: 'shadow_shard',  qty: 400 },
      { materialId: 'beast_claw',    qty: 30  },
      { materialId: 'blood_ruby',    qty: 20  },
    ],
  },
  {
    key: 'gather_xp_supreme',
    name: 'Supreme Gathering Tonic',
    emoji: '💎',
    xpMult: 5.00,
    ticks: 2_500,
    recipe: [
      { materialId: 'dragon_heart',    qty: 200 },
      { materialId: 'chaos_crystal',   qty: 150 },
      { materialId: 'blizzard_essence',qty: 300 },
      { materialId: 'volcanic_core',   qty: 250 },
      { materialId: 'void_crystal',    qty: 200 },
      { materialId: 'ancient_bark',    qty: 15  },
      { materialId: 'void_quartz',     qty: 8   },
      { materialId: 'star_crystal',    qty: 5   },
    ],
  },
];

export const XP_POTION_BY_KEY    = Object.fromEntries(XP_POTION_DEFS.map(p => [p.key, p]));
export const GATHER_POTION_BY_KEY = Object.fromEntries(GATHER_POTION_DEFS.map(p => [p.key, p]));

// ── COMBAT RAGE POTIONS ───────────────────────────────────────────────────────
// Temporarily multiply the player's total ATK by atkMult for durationMs.
export interface CombatRagePotionDef {
  key: string; name: string; emoji: string;
  atkMult: number; durationMs: number;
  recipe: RecipeIngredient[];
}

export const COMBAT_RAGE_POTION_DEFS: CombatRagePotionDef[] = [
  {
    key: 'combat_rage_minor', name: 'Minor Rage Potion', emoji: '🔥',
    atkMult: 1.5, durationMs: 10 * 60 * 1000,
    recipe: [
      { materialId: 'goblin_blood',  qty: 40  },
      { materialId: 'wolf_fang',     qty: 20  },
      { materialId: 'iron_chunk',    qty: 80  },
    ],
  },
  {
    key: 'combat_rage_lesser', name: 'Lesser Rage Potion', emoji: '🔥',
    atkMult: 2.0, durationMs: 15 * 60 * 1000,
    recipe: [
      { materialId: 'cave_crystal',  qty: 100 },
      { materialId: 'shadow_fur',    qty: 60  },
      { materialId: 'coal_seam',     qty: 50  },
      { materialId: 'forest_herb',   qty: 30  },
    ],
  },
  {
    key: 'combat_rage_normal', name: 'Rage Potion', emoji: '⚡',
    atkMult: 3.0, durationMs: 20 * 60 * 1000,
    recipe: [
      { materialId: 'reaper_fragment', qty: 200 },
      { materialId: 'mana_crystal',    qty: 100 },
      { materialId: 'steel_scrap',     qty: 80  },
      { materialId: 'dusk_mushroom',   qty: 40  },
    ],
  },
  {
    key: 'combat_rage_greater', name: 'Greater Rage Potion', emoji: '⚡',
    atkMult: 5.0, durationMs: 25 * 60 * 1000,
    recipe: [
      { materialId: 'blizzard_essence', qty: 150 },
      { materialId: 'volcanic_core',    qty: 100 },
      { materialId: 'beast_claw',       qty: 50  },
      { materialId: 'silver_dust',      qty: 30  },
    ],
  },
  {
    key: 'combat_rage_supreme', name: 'Supreme Rage Potion', emoji: '💢',
    atkMult: 10.0, durationMs: 30 * 60 * 1000,
    recipe: [
      { materialId: 'primordial_flame', qty: 60 },
      { materialId: 'ocean_soul',       qty: 40 },
      { materialId: 'ancient_bark',     qty: 20 },
      { materialId: 'mana_stone',       qty: 10 },
      { materialId: 'void_quartz',      qty: 5  },
    ],
  },
];

export const COMBAT_RAGE_POTION_BY_KEY = Object.fromEntries(COMBAT_RAGE_POTION_DEFS.map(p => [p.key, p]));

// ── COMBAT BLITZ POTIONS ──────────────────────────────────────────────────────
// Fire extraHits additional strikes per auto-attack tick for durationMs.
export interface CombatBlitzPotionDef {
  key: string; name: string; emoji: string;
  extraHits: number; durationMs: number;
  recipe: RecipeIngredient[];
}

export const COMBAT_BLITZ_POTION_DEFS: CombatBlitzPotionDef[] = [
  {
    key: 'combat_blitz_minor', name: 'Minor Blitz Potion', emoji: '💨',
    extraHits: 1, durationMs: 8 * 60 * 1000,
    recipe: [
      { materialId: 'shadow_fur',    qty: 30 },
      { materialId: 'goblin_blood',  qty: 20 },
      { materialId: 'rough_lumber',  qty: 60 },
    ],
  },
  {
    key: 'combat_blitz_lesser', name: 'Lesser Blitz Potion', emoji: '💨',
    extraHits: 2, durationMs: 12 * 60 * 1000,
    recipe: [
      { materialId: 'vampire_dust',  qty: 80 },
      { materialId: 'cave_crystal',  qty: 50 },
      { materialId: 'forest_herb',   qty: 50 },
      { materialId: 'iron_chunk',    qty: 30 },
    ],
  },
  {
    key: 'combat_blitz_normal', name: 'Blitz Potion', emoji: '⚡',
    extraHits: 3, durationMs: 15 * 60 * 1000,
    recipe: [
      { materialId: 'infernal_gem',  qty: 150 },
      { materialId: 'hellfire_core', qty: 80  },
      { materialId: 'dusk_mushroom', qty: 60  },
      { materialId: 'steel_scrap',   qty: 40  },
    ],
  },
  {
    key: 'combat_blitz_greater', name: 'Greater Blitz Potion', emoji: '⚡',
    extraHits: 5, durationMs: 18 * 60 * 1000,
    recipe: [
      { materialId: 'cinder_essence', qty: 200 },
      { materialId: 'volcanic_core',  qty: 150 },
      { materialId: 'beast_claw',     qty: 80  },
      { materialId: 'blood_ruby',     qty: 50  },
    ],
  },
  {
    key: 'combat_blitz_supreme', name: 'Supreme Blitz Potion', emoji: '💥',
    extraHits: 8, durationMs: 22 * 60 * 1000,
    recipe: [
      { materialId: 'void_heart',    qty: 80 },
      { materialId: 'infinity_gem',  qty: 50 },
      { materialId: 'ancient_bark',  qty: 20 },
      { materialId: 'mana_stone',    qty: 12 },
      { materialId: 'star_crystal',  qty: 8  },
    ],
  },
];

export const COMBAT_BLITZ_POTION_BY_KEY = Object.fromEntries(COMBAT_BLITZ_POTION_DEFS.map(p => [p.key, p]));

// ── GATHER RAGE TONICS ────────────────────────────────────────────────────────
// Multiply item drop quantity by yieldMult for the next `ticks` gather actions.
export interface GatherRagePotionDef {
  key: string; name: string; emoji: string;
  yieldMult: number; ticks: number;
  recipe: RecipeIngredient[];
}

export const GATHER_RAGE_POTION_DEFS: GatherRagePotionDef[] = [
  {
    key: 'gather_rage_minor', name: 'Minor Yield Tonic', emoji: '🌱',
    yieldMult: 2, ticks: 200,
    recipe: [
      { materialId: 'rough_lumber',  qty: 80 },
      { materialId: 'forest_herb',   qty: 40 },
      { materialId: 'goblin_tooth',  qty: 20 },
    ],
  },
  {
    key: 'gather_rage_lesser', name: 'Lesser Yield Tonic', emoji: '🌱',
    yieldMult: 3, ticks: 300,
    recipe: [
      { materialId: 'iron_chunk',    qty: 200 },
      { materialId: 'coal_seam',     qty: 100 },
      { materialId: 'forest_herb',   qty: 60  },
      { materialId: 'goblin_blood',  qty: 30  },
    ],
  },
  {
    key: 'gather_rage_normal', name: 'Yield Tonic', emoji: '🌿',
    yieldMult: 5, ticks: 400,
    recipe: [
      { materialId: 'dusk_mushroom', qty: 100 },
      { materialId: 'steel_scrap',   qty: 60  },
      { materialId: 'arcane_dust',   qty: 40  },
      { materialId: 'rune_stone',    qty: 25  },
    ],
  },
  {
    key: 'gather_rage_greater', name: 'Greater Yield Tonic', emoji: '🍃',
    yieldMult: 8, ticks: 500,
    recipe: [
      { materialId: 'bloodbloom',    qty: 60 },
      { materialId: 'frost_vein',    qty: 40 },
      { materialId: 'lich_crystal',  qty: 30 },
      { materialId: 'mana_crystal',  qty: 20 },
    ],
  },
  {
    key: 'gather_rage_supreme', name: 'Supreme Yield Tonic', emoji: '🌸',
    yieldMult: 12, ticks: 600,
    recipe: [
      { materialId: 'beast_claw',       qty: 30 },
      { materialId: 'silver_dust',      qty: 20 },
      { materialId: 'blizzard_essence', qty: 15 },
      { materialId: 'ancient_bark',     qty: 10 },
      { materialId: 'mana_stone',       qty: 5  },
    ],
  },
];

export const GATHER_RAGE_POTION_BY_KEY = Object.fromEntries(GATHER_RAGE_POTION_DEFS.map(p => [p.key, p]));

// ── GATHER BLITZ TONICS ───────────────────────────────────────────────────────
// Each gather tick fires extraRolls bonus rare-drop rolls for the next `ticks` actions.
export interface GatherBlitzPotionDef {
  key: string; name: string; emoji: string;
  extraRolls: number; ticks: number;
  recipe: RecipeIngredient[];
}

export const GATHER_BLITZ_POTION_DEFS: GatherBlitzPotionDef[] = [
  {
    key: 'gather_blitz_minor', name: 'Minor Blitz Tonic', emoji: '⚗️',
    extraRolls: 1, ticks: 150,
    recipe: [
      { materialId: 'common_stone',  qty: 60 },
      { materialId: 'flint_shard',   qty: 30 },
      { materialId: 'bat_wing',      qty: 20 },
    ],
  },
  {
    key: 'gather_blitz_lesser', name: 'Lesser Blitz Tonic', emoji: '⚗️',
    extraRolls: 2, ticks: 250,
    recipe: [
      { materialId: 'iron_chunk',    qty: 150 },
      { materialId: 'coal_seam',     qty: 80  },
      { materialId: 'bone_shard',    qty: 50  },
      { materialId: 'cave_crystal',  qty: 30  },
    ],
  },
  {
    key: 'gather_blitz_normal', name: 'Blitz Tonic', emoji: '🔮',
    extraRolls: 3, ticks: 350,
    recipe: [
      { materialId: 'amber_chunk',   qty: 80 },
      { materialId: 'sapphire_dust', qty: 50 },
      { materialId: 'grave_dust',    qty: 40 },
      { materialId: 'arcane_dust',   qty: 25 },
    ],
  },
  {
    key: 'gather_blitz_greater', name: 'Greater Blitz Tonic', emoji: '🔮',
    extraRolls: 5, ticks: 500,
    recipe: [
      { materialId: 'blood_ruby',    qty: 40 },
      { materialId: 'void_quartz',   qty: 25 },
      { materialId: 'demon_essence', qty: 20 },
      { materialId: 'mana_crystal',  qty: 15 },
    ],
  },
  {
    key: 'gather_blitz_supreme', name: 'Supreme Blitz Tonic', emoji: '💎',
    extraRolls: 8, ticks: 600,
    recipe: [
      { materialId: 'star_crystal',   qty: 20 },
      { materialId: 'shattered_prism',qty: 12 },
      { materialId: 'plague_essence', qty: 8  },
      { materialId: 'ancient_bark',   qty: 5  },
      { materialId: 'mana_stone',     qty: 3  },
    ],
  },
];

export const GATHER_BLITZ_POTION_BY_KEY = Object.fromEntries(GATHER_BLITZ_POTION_DEFS.map(p => [p.key, p]));

// ── MARKET HELPERS ────────────────────────────────────────────────────────────

/**
 * Returns the minimum player level required to trade an item whose recipe
 * uses the given material IDs.  Equals the zone-base-level of the highest-zone
 * ingredient (minimum 1 so zone-0 items always have a floor of 1).
 */
export function craftMinLevel(materialIds: string[]): number {
  let maxZone = 0;
  for (const id of materialIds) {
    const m = MATERIAL_BY_ID[id];
    if (m) maxZone = Math.max(maxZone, m.zone);
  }
  return Math.max(1, zoneBaseLevel(maxZone));
}

/** Encodes a crafted-gear bag item as a stable market/trade item_key. plusLevel defaults to 0. */
export function gearItemKey(slot: CraftedGearSlot, typeId: string, tier: number, plusLevel?: number): string {
  const pl = plusLevel ?? 0;
  return pl > 0
    ? `crafted_gear:${slot}:${typeId}:${tier}:${pl}`
    : `crafted_gear:${slot}:${typeId}:${tier}`;
}

/** Parses a market item_key back into bag coordinates (including plusLevel), or returns null.
 *  Supports both old format (no plusLevel = 0) and new format (with plusLevel appended). */
export function parseGearItemKey(key: string): { slot: CraftedGearSlot; typeId: string; tier: number; plusLevel: number } | null {
  if (!key.startsWith('crafted_gear:')) return null;
  const parts = key.split(':');
  // format: crafted_gear : slot : typeId : tier [ : plusLevel ]
  const slot    = parts[1];
  const typeId  = parts[2];
  const tierStr = parts[3];
  const plStr   = parts[4]; // undefined for old format
  const tier    = parseInt(tierStr ?? '', 10);
  const plusLevel = plStr != null ? parseInt(plStr, 10) : 0;
  if (!slot || !typeId || !Number.isFinite(tier)) return null;
  return { slot: slot as CraftedGearSlot, typeId, tier, plusLevel };
}

/**
 * Gold value of crafted gear at a given tier (used for NPC sell at 30%).
 * Formula: 500 × tier² — scales from 500g (T1) to 200,000g (T20).
 */
export function gearGoldValue(tier: number): number {
  return Math.round(500 * tier * tier);
}

// ── CRAFT SKILL FORMULA ──────────────────────────────────────────────────────
// Same formula for all 6 craft skills — each leveled independently.
// Level 1: fail 25%, upgrade 0% | Level 251: fail 0% | Level 301: upgrade 15% (cap)

/** Fail chance for any craft action at the given skill level (25% → 0%). */
export function craftFailChance(level: number): number {
  return Math.max(0, 0.25 - (level - 1) * 0.001);
}

/** Bonus-tier upgrade chance for any craft action (0% → 15% max). */
export function craftUpgradeChance(level: number): number {
  return Math.min(0.15, (level - 1) * 0.0005);
}
