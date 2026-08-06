export type WeaponTier = number;
export type ArmorTier = number;
export type AccessoryTier = number;

export interface Equipment {
  weaponTier: WeaponTier;
  armorTier: ArmorTier;
  accessoryTier: AccessoryTier;
}

export type CraftSkill = 'alchemy' | 'weapon' | 'armor' | 'ring' | 'necklace' | 'talisman';

export interface CraftingSkills {
  alchemy:  number;
  weapon:   number;
  armor:    number;
  ring:     number;
  necklace: number;
  talisman: number;
}

export interface PlayerStats {
  name: string;
  level: number;
  xp: number;
  xpToNext: number;
  hp: number;
  maxHp: number;
  baseAttack: number;
  baseDefense: number;
  agility: number;
  dodge: number;
  critChance: number;
  critDamage: number;
  multiHitPct: number;   // accumulates 0.01%/level after crit is capped; every 100% = +1 extra hit on multi-hit proc
  gold: number;
  potions: number;
  midPotions: number;
  largePotions: number;
  superPotions: number;
  equipment: Equipment;
  totalKills: number;
  craftingXp?: number;
  craftingLevel?: number;
  craftingSkills?:   CraftingSkills;
  craftingSkillXps?: CraftingSkills;
  /** Enchanting skill level — increments by 1 on each successful enchant */
  enchanterLevel?: number;
  enchanterXp?: number;
}

export type EnemyCategory = 'beast' | 'humanoid' | 'undead' | 'demon';

export interface EnemyStats {
  name: string;
  level: number;
  hp: number;
  maxHp: number;
  attack: number;
  defense: number;
  emoji: string;
  category: EnemyCategory;
  rarityTier?: number;
  rewardMult?: number;
  isBoss?: boolean;
  bossLabel?: string;
  noAttack?: boolean;
  // Special abilities (set by applyRarity)
  deflectChance?: number;  // Hardened — chance to fully deflect a player hit
  canEnrage?: boolean;     // Enrage — boosts attack ×1.5 when HP drops to ≤50%
  enraged?: boolean;       // Whether enrage has already triggered
  counterChance?: number;  // Counterattack — bonus hit back after surviving a player strike
  armorPierce?: number;    // Armor Pierce — fraction of player defense bypassed (0–1)
  shield?: number;         // Fortified Shield — remaining absorb pool
  maxShield?: number;      // Fortified Shield — starting absorb pool (for display)
}

export interface ZoneData {
  id: number;
  name: string;
  difficulty: string;
  desc: string;
  killsToAdvance: number;
  bgGradient: string;
  borderColor: string;
}

export interface ActiveZone {
  zoneId: number;
  killsInZone: number;
}

export type GamePhase =
  | 'idle'
  | 'player-attacking'
  | 'enemy-attacking'
  | 'enemy-dead'
  | 'player-dead'
  | 'zone-advance';

export interface CombatLogEntry {
  id: number;
  text: string;
  type: 'player-hit' | 'enemy-hit' | 'player-death' | 'enemy-death' | 'level-up' | 'zone' | 'system' | 'heal' | 'dodge';
  timestamp?: number;
}

export interface FloatingNumber {
  id: number;
  value: number;
  isPlayer: boolean;
  isCrit: boolean;
  x: number;
}

export interface PitRunRecord {
  wave: number;
  soulsEarned: number;
  killedBy: string;
  killedByEmoji: string;
  maxDamage: number;
  date: string;
}

export interface DeathLogEntry {
  enemyName: string;
  damage: number;
  zoneName: string;
  timestamp: number;
  rarityTier?: number;
}

export interface DropLogEntry {
  id: number;
  ts: number;
  emoji: string;
  label: string;
  qty: number;
  source: string;
  rarity: string;
  color: string;
  outcome?: 'normal' | 'crit' | 'omega';
}

export interface CraftLogEntry {
  id: number;
  ts: number;
  result: 'success' | 'fail' | 'upgrade';
  skill: string;           // 'weapon' | 'armor' | 'ring' | 'necklace' | 'talisman' | 'alchemy'
  craftType: 'gear' | 'xp_potion' | 'gather_potion' | 'meadow_potion' | 'combat_rage' | 'combat_blitz' | 'gather_rage' | 'gather_blitz';
  itemName: string;
  itemEmoji: string;
  tier?: number;           // tier attempted
  actualTier?: number;     // tier received (higher than tier when upgrade)
  xpGained: number;
  skillLevelBefore: number;
  skillLevelAfter: number;
}

export interface FieldNode {
  id: string;
  type: 'forest' | 'mountain' | 'quarry' | 'fishing';
  tier: number;
  attemptsLeft: number;
  gathered: number;
  expiresAt: number;
  active: boolean;
}

export interface GameState {
  player: PlayerStats;
  enemy: EnemyStats;
  zone: ActiveZone;
  phase: GamePhase;
  combatLog: CombatLogEntry[];
  floatingNumbers: FloatingNumber[];
  logIdCounter: number;
  floatIdCounter: number;
  justLeveledUp: boolean;
  newLevel: number;
  enemyKillCounts: Record<string, number>;
  rarityKillCounts: Record<string, Record<number, number>>;
  tierKillCounts?: number[];
  gatherActionCounts?: { forest: number; mountain: number; quarry: number; fishing: number };
  deathLog: DeathLogEntry[];
  dropLog: DropLogEntry[];
  craftLog: CraftLogEntry[];
  maxZoneReached: number;
  recordKillsInZone: number;
  recordKillsZoneId: number;
  zoneBossKillCount: Record<number, number>;
  lockedZoneId: number | null;
  targetEnemyName: string | null;
  atkBonusExpiry: number | null;
  playerJustCritted: boolean;
  totalDeaths: number;
  souls: number;
  pitUsesToday: number;
  pitLastResetDate: string;
  pitBestWave: number;
  pitMode: boolean;
  pitWave: number;
  pitSoulsThisRun: number;
  pitMaxDamage: number;
  pitRunHistory: PitRunRecord[];
  masteryShields: Record<string, number>;
  masteryMarksAvailable: number;
  masteryMarkPools: Record<string, number>;
  masteryMarkAllocations: Record<string, { xp: number; gold: number; hp: number; shield: number }>;
  masteryShieldCount: number;
  pitCrystals: number;
  totalTimePlayed: number;
  earnedTitles: string[];
  equippedTitleId: string | null;
  displayTitleId: string | null;
  titleBondingSeconds: Record<string, number>;
  bondedTitles: string[];
  titleGoldMult: number;
  titleXpMult: number;
  titleGatherXpBonus: number;
  titleGatherYieldBonus: number;
  titleBonusTripled?: boolean;
  zoneBossKilled: Record<number, boolean>;
  zerkExpiry: number | null;
  rageLevel: number;
  rageExpiry: number | null;
  ironskinLevel: number;
  ironskinExpiry: number | null;
  burstLevel: number;
  burstExpiry: number | null;
  overflowExpiry: number | null;
  exhaustionExpiry: number | null;
  overflowLevel?: number;
  overflowXp?: number;
  overflowTotalActivations?: number;
  selectedPotionTier: number;
  autoPotionEnabled?: boolean;
  autoPotionOrder?: 'highest' | 'lowest';
  autoPotionThreshold?: 60 | 30;
  pitCrystalBuysToday: number;
  pitCrystalResetDate: string;
  zerkBuysToday: number;
  zerkResetDate: string;
  skyFortressLevel: number;
  skyFortressMaterials: number;
  levelUpPopupOpen?: boolean;
  meadowNodeLevel?: { forest: number; mountain: number; quarry: number; fishing: number };
  meadowNodeXp?: { forest: number; mountain: number; quarry: number; fishing: number };
  meadowResources?: { forest: number; mountain: number; quarry: number; fishing: number };
  meadowActiveNode?: string | null;
  meadowGatherStart?: number | null;
  meadowGatherCount?: number;
  meadowRushUntil?: number;
  meadowPotionExpiry?: number | null;
  foundationStones?: number;
  foundationStonesBought?: number;
  portalsBuilt?: Record<number, boolean>;
  fieldNodes?: FieldNode[];
  fieldMaterials?: Record<string, number>;
  discoveredMaterials?: string[];
  zoneUpgrades?: Record<number, Record<string, number>>;
  rareDropToast?: { key: string; emoji: string; label: string; rarity: string; color: string; qty: number; xpBonus: number } | null;
  /** Toast shown when admin gifts are applied to this save (transient, not persisted meaningfully) */
  giftToast?: { items: Array<{ key: string; qty: number }>; ts: number } | null;
  gems?: number;
  boundGems?: number;
  gemBonuses?: Record<string, number>;
  gemDropToast?: boolean;
  lastGemDropTime?: number;
  gatherLevelUpToast?: { nodeType: 'forest' | 'mountain' | 'quarry' | 'fishing'; newLevel: number } | null;
  // Crafted gear system
  craftedEquipment?: CraftedEquipment;
  craftedBag?: CraftedBagItem[];
  /** Counts of successful crafts per "slot:typeId:tier" key — used for tier gates */
  craftedTierCounts?: Record<string, number>;
  /** Toast for most recent enchant result (legacy — kept for migration compat) */
  enchantResultToast?: { success: boolean; itemName: string; newPlusLevel?: number; ts: number } | null;
  /** Modal shown after each enchant attempt — richer than the old toast */
  enchantModal?: {
    success: boolean;
    itemName: string;
    itemEmoji: string;
    fromPl: number;
    newPlusLevel?: number;
    goldSpent: number;
    kind: 'crafted' | 'gathering';
    ts: number;
  } | null;
  /** Persistent history of all enchant attempts, newest first, capped at 100 entries */
  enchantLog?: EnchantLogEntry[];
  // Timestamp of last local save — used to resolve server vs local conflicts on load
  savedAt?: number;
  // Craft fail toast — shown as a popup when a craft attempt fails
  craftFailToast?: { itemName: string; itemEmoji: string; skillName: string; xpGained: number; ts: number } | null;
  // Last combat material drop — shown next to enemy image
  lastCombatDrop?: { matId: string; ts: number } | null;
  // Combat XP potion (time-limited)
  combatXpPotionExpiry?: number | null;
  combatXpPotionMult?: number;
  // Gathering XP potion (tick-limited)
  gatherPotionMult?: number;
  gatherPotionTicksLeft?: number;
  // Combat Rage potion — ATK multiplier (time-limited)
  combatRagePotionExpiry?: number | null;
  combatRagePotionMult?: number;
  // Combat Blitz potion — extra hits per auto-attack tick (time-limited)
  combatBlitzPotionExpiry?: number | null;
  combatBlitzPotionHits?: number;
  // Gather Rage tonic — item yield multiplier (tick-limited)
  gatherRagePotionMult?: number;
  gatherRagePotionTicksLeft?: number;
  // Gather Blitz tonic — extra rare-drop rolls per tick (tick-limited)
  gatherBlitzPotionRolls?: number;
  gatherBlitzPotionTicksLeft?: number;
  // Gathering gear system (dropped from field nodes)
  gatheringBag?: GatheringBagItem[];
  gatheringEquipment?: GatheringEquipment;
  // Saved gear sets (up to 4) — each stores a snapshot of crafted + gathering equipment
  gearSets?: (GearSet | null)[];
}

// ── Gathering Gear ──────────────────────────────────────────────────────────
export type GatheringGearSlot = 'tool' | 'armor' | 'ring' | 'necklace' | 'talisman';

export interface GatheringBagItem {
  id: string;
  qty: number;
  /** Enchant plus level — 0 = base, +1, +2… Each +1 adds +5% to all gathering bonuses */
  plusLevel: number;
}

export interface GatheringEquippedItem {
  id: string;
  plusLevel: number;
}

export interface GatheringEquipment {
  tool?:     GatheringEquippedItem;
  armor?:    GatheringEquippedItem;
  ring?:     GatheringEquippedItem;
  necklace?: GatheringEquippedItem;
  talisman?: GatheringEquippedItem;
}

export type CraftedGearSlot = 'weapon' | 'armor' | 'ring' | 'necklace' | 'talisman';

export interface CraftedEquippedItem {
  typeId: string;
  tier: number;
  plusLevel?: number;
}

export interface CraftedEquipment {
  weapon?:   CraftedEquippedItem;
  armor?:    CraftedEquippedItem;
  ring?:     CraftedEquippedItem;
  necklace?: CraftedEquippedItem;
  talisman?: CraftedEquippedItem;
}

export interface CraftedBagItem {
  slot: CraftedGearSlot;
  typeId: string;
  tier: number;
  qty: number;
  locked?: boolean;
  /** Enchant plus level — 0 = base, +1, +2, … Each +1 adds +5% to all stats */
  plusLevel?: number;
}

// ── Enchant Log ──────────────────────────────────────────────────────────────
export interface EnchantLogEntry {
  ts: number;
  success: boolean;
  itemName: string;
  itemEmoji: string;
  fromPl: number;
  newPlusLevel?: number;
  goldSpent: number;
  kind: 'crafted' | 'gathering';
}

// ── Gear Sets ────────────────────────────────────────────────────────────────
export interface GearSet {
  name: string;
  craftedEquipment:  CraftedEquipment;
  gatheringEquipment: GatheringEquipment;
}
// GameState field: gearSets?: (GearSet | null)[]

export type GameAction =
  | { type: 'PLAYER_ATTACK'; payload: { damage: number; newEnemyHp: number; isCrit: boolean; isDeflect?: boolean; shieldAbsorbed?: number; shieldRemaining?: number } }
  | { type: 'ENEMY_ATTACK'; payload: { damage: number; newPlayerHp: number; isCrit: boolean; isDodge?: boolean; isArmorPierce?: boolean } }
  | { type: 'ENEMY_DIED'; payload: { xpGain: number; goldGain: number; goblinBloodKey?: string; demonBloodKey?: string; oculusKey?: string } }
  | { type: 'SPAWN_NEXT_ENEMY'; payload: { enemy: EnemyStats; advanceZone: boolean; lockedLoop?: boolean; overflowOverkill?: number } }
  | { type: 'TOGGLE_GEAR_LOCK'; payload: { slot: CraftedGearSlot; typeId: string; tier: number; plusLevel?: number } }
  | { type: 'DISMANTLE_GEAR'; payload: { slot: CraftedGearSlot; typeId: string; tier: number; plusLevel?: number } }
  | { type: 'NPC_SELL_GEAR'; payload: { slot: CraftedGearSlot; typeId: string; tier: number; plusLevel?: number } }
  | { type: 'TRADE_DEDUCT_ITEMS'; payload: { items: Array<{ key: string; qty: number }> } }
  | { type: 'TRADE_RECEIVE_ITEMS'; payload: { items: Array<{ key: string; qty: number }>; source?: string } }
  | { type: 'PLAYER_DIED'; payload: { damage: number } }
  | { type: 'RESPAWN'; payload: { enemy: EnemyStats } }
  | { type: 'USE_POTION' }
  | { type: 'USE_POTION_AUTO' }
  | { type: 'SET_AUTO_POTION'; payload: { enabled: boolean } }
  | { type: 'SET_AUTO_POTION_ORDER'; payload: { order: 'highest' | 'lowest' } }
  | { type: 'SET_AUTO_POTION_THRESHOLD'; payload: { threshold: 60 | 30 } }
  | { type: 'BUY_WEAPON'; payload: { tier: WeaponTier; cost: number; matCost?: number } }
  | { type: 'BUY_ARMOR'; payload: { tier: ArmorTier; cost: number; matCost?: number } }
  | { type: 'BUY_ACCESSORY'; payload: { tier: AccessoryTier; cost: number; matCost?: number } }
  | { type: 'BUY_POTION'; payload: { cost: number; potionTier?: number } }
  | { type: 'SET_POTION_TIER'; payload: { tier: number } }
  | { type: 'UPGRADE_POTIONS'; payload: { fromTier: number } }
  | { type: 'DISMISS_FLOAT'; payload: { id: number } }
  | { type: 'SET_PHASE'; payload: GamePhase }
  | { type: 'SET_TARGET_ENEMY'; payload: { name: string | null } }
  | { type: 'TRAVEL_TO_ZONE'; payload: { zoneId: number; enemy: EnemyStats } }
  | { type: 'RENAME_PLAYER'; payload: { name: string } }
  | { type: 'RESTART' }
  | { type: 'CLEAR_ATK_BONUS' }
  | { type: 'CRIT_BONUS'; payload: { xp: number; gold: number } }
  | { type: 'PIT_START'; payload: { enemy: EnemyStats; today: string; startWave?: number; skippedSouls?: number } }
  | { type: 'PIT_NEXT_WAVE'; payload: { nextEnemy: EnemyStats } }
  | { type: 'PIT_PLAYER_DIED'; payload: { damage: number } }
  | { type: 'PIT_ESCAPE' }
  | { type: 'MASTERY_SHIELD_BLOCK'; payload: { enemyName: string } }
  | { type: 'CHECK_TITLES'; payload: { effectiveTimePlayed: number } }
  | { type: 'EQUIP_TITLE'; payload: { titleId: string } }
  | { type: 'UNEQUIP_TITLE' }
  | { type: 'SET_DISPLAY_TITLE'; payload: { titleId: string | null } }
  | { type: 'TICK_BONDING'; payload: { seconds: number } }
  | { type: 'BUY_PIT_CRYSTAL' }
  | { type: 'BUY_ZERK_POTION' }
  | { type: 'USE_RAGE' }
  | { type: 'UPGRADE_RAGE' }
  | { type: 'CLEAR_RAGE' }
  | { type: 'USE_IRONSKIN' }
  | { type: 'UPGRADE_IRONSKIN' }
  | { type: 'CLEAR_IRONSKIN' }
  | { type: 'USE_BURST' }
  | { type: 'UPGRADE_BURST' }
  | { type: 'CLEAR_BURST' }
  | { type: 'TRIGGER_OVERFLOW'; payload?: { enemyName?: string } }
  | { type: 'CLEAR_OVERFLOW' }
  | { type: 'CLEAR_EXHAUSTION' }
  | { type: 'LOCK_ZONE'; payload: { zoneId: number } }
  | { type: 'UNLOCK_ZONE' }
  | { type: 'LOCK_ADVANCE_ZONE'; payload: { nextEnemy: EnemyStats } }
  | { type: 'ALLOCATE_MASTERY_MARK'; payload: { enemyName: string; category: 'xp' | 'gold' | 'hp' | 'shield' } }
  | { type: 'CLEAR_ZERK' }
  | { type: 'COLLECT_SKY_MATERIAL'; payload: { amount: number } }
  | { type: 'UPGRADE_SKY_FORTRESS' }
  | { type: 'START_GATHER'; payload: { node: 'forest' | 'mountain' | 'quarry' | 'fishing' } }
  | { type: 'CANCEL_MEADOW_GATHER' }
  | { type: 'COMPLETE_GATHER'; payload: { amount: number; success: boolean; xpMult?: number; outcome?: 'normal' | 'crit' | 'omega'; twinFired?: boolean } }
  | { type: 'BUY_FOUNDATION_STONE'; payload: { quantity: number } }
  | { type: 'BUILD_PORTAL'; payload: { zoneId: number } }
  | { type: 'FIELD_NODE_ACTIVATE'; payload: { id: string } }
  | { type: 'FIELD_NODE_GATHER'; payload: { amount: number; materialKey: string; xpMult?: number; outcome?: 'normal' | 'crit' | 'omega'; twinFired?: boolean } }
  | { type: 'FIELD_NODE_LEAVE' }
  | { type: 'FIELD_NODE_EXPIRE'; payload: { id: string } }
  | { type: 'ZONE_TOWER_UPGRADE'; payload: { zoneId: number; upgradeKey: string } }
  | { type: 'DISMISS_GATHER_LEVEL_UP' }
  | { type: 'DISMISS_RARE_TOAST' }
  | { type: 'SHOW_GIFT_TOAST'; payload: { items: Array<{ key: string; qty: number }> } }
  | { type: 'DISMISS_GIFT_TOAST' }
  | { type: 'DISMISS_CRAFT_FAIL_TOAST' }
  | { type: 'MARKET_LIST_ITEM';         payload: { itemKey: string; qty: number } }
  | { type: 'MARKET_BUY_ITEM';          payload: { itemKey: string; qty: number; costGold: number } }
  | { type: 'MARKET_PLACE_BUY_ORDER';   payload: { costGold: number } }
  | { type: 'MARKET_CANCEL_BUY_ORDER';  payload: { refundGold: number } }
  | { type: 'MARKET_FILL_BUY_ORDER';    payload: { itemKey: string; qty: number; earnedGold: number } }
  | { type: 'CRAFT_MEADOW_POTION'; payload: { tier: number } }
  | { type: 'USE_MEADOW_POTION'; payload: { key: string } }
  | { type: 'CRAFT_COMBAT_GEAR'; payload: { slot: CraftedGearSlot; typeId: string; tier: number } }
  | { type: 'EQUIP_CRAFTED_ITEM'; payload: { slot: CraftedGearSlot; typeId: string; tier: number; plusLevel?: number } }
  | { type: 'UNEQUIP_CRAFTED_ITEM'; payload: { slot: CraftedGearSlot } }
  | { type: 'ENCHANT_GEAR'; payload: { slot: CraftedGearSlot; typeId: string; tier: number; plusLevel: number } }
  | { type: 'DISMISS_ENCHANT_TOAST' }
  | { type: 'DISMISS_ENCHANT_MODAL' }
  | { type: 'CRAFT_XP_POTION'; payload: { key: string } }
  | { type: 'USE_XP_POTION'; payload: { key: string } }
  | { type: 'CRAFT_GATHER_POTION'; payload: { key: string } }
  | { type: 'USE_GATHER_POTION'; payload: { key: string } }
  | { type: 'CLEAR_COMBAT_XP_POTION' }
  | { type: 'CRAFT_COMBAT_RAGE'; payload: { key: string } }
  | { type: 'USE_COMBAT_RAGE'; payload: { key: string } }
  | { type: 'CRAFT_COMBAT_BLITZ'; payload: { key: string } }
  | { type: 'USE_COMBAT_BLITZ'; payload: { key: string } }
  | { type: 'CRAFT_GATHER_RAGE'; payload: { key: string } }
  | { type: 'USE_GATHER_RAGE'; payload: { key: string } }
  | { type: 'CRAFT_GATHER_BLITZ'; payload: { key: string } }
  | { type: 'USE_GATHER_BLITZ'; payload: { key: string } }
  | { type: 'LOAD_SERVER_SAVE'; payload: GameState }
  | { type: 'LOAD_SERVER_SAVE_FORCED'; payload: GameState }
  | { type: 'SET_GEM_BONUSES'; payload: { gems: number; bonuses: Record<string, number> } }
  | { type: 'ADD_GEMS'; payload: { amount: number } }
  | { type: 'DISMISS_GEM_TOAST' }
  | { type: 'DISMISS_LEVEL_UP' }
  | { type: 'RESET_TO_FRESH' }
  | { type: 'EQUIP_GATHER_GEAR';   payload: { id: string; plusLevel: number } }
  | { type: 'UNEQUIP_GATHER_GEAR'; payload: { slot: GatheringGearSlot } }
  | { type: 'ENCHANT_GATHER_GEAR'; payload: { id: string; plusLevel: number } }
  | { type: 'SAVE_GEAR_SET';       payload: { index: number; name: string } }
  | { type: 'LOAD_GEAR_SET';       payload: { index: number } }
  | { type: 'DELETE_GEAR_SET';     payload: { index: number } }
  | { type: 'FIELD_NODE_DISMISS';  payload: { id: string } }
  | { type: 'MEADOW_GLOBAL_GOAL_MET' }
  | { type: 'ADD_BOUND_GEMS';      payload: { amount: number } };
