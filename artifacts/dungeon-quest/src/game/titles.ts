import type { GameState } from './types';

export type TitleTier = 'bronze' | 'silver' | 'gold' | 'platinum' | 'diamond';

export interface TitleBonus {
  attack?: number;
  defense?: number;
  maxHp?: number;
  critChance?: number;
  critDamage?: number;
  dodge?: number;
  goldMult?: number;
  xpMult?: number;
  agility?: number;
  /** Flat gathering XP added to every gather tick (both meadow and field nodes) */
  gatherXpBonus?: number;
  /** Flat base resources added per gather tick — NOT tripled; each bonded title adds exactly this much */
  gatherYieldBonus?: number;
}

export type TitleReqType =
  | 'totalKills' | 'level' | 'maxZone' | 'timePlayed' | 'deaths'
  | 'souls' | 'pitBestWave' | 'weaponTier' | 'armorTier' | 'accessoryTier'
  | 'killsOfEnemy' | 'masteryMarks' | 'gold' | 'rarityKills'
  | 'beyondArenaComplete'
  | 'skyFortressLevel' | 'foundationStonesBought' | 'meadowNodeLevel'
  | 'craftingLevel' | 'craftedItemsTotal';

export interface TitleRequirement {
  type: TitleReqType;
  value: number;
  enemyName?: string;
}

export interface Title {
  id: string;
  name: string;
  flavor: string;
  requirement: TitleRequirement;
  bonus: TitleBonus;
  tier: TitleTier;
  bondHours?: number;
}

export const TITLES: Title[] = [
  // ── TOTAL KILLS (TK001–TK020) ────────────────────────────────
  { id:'TK001', name:'First Blood',        flavor:'Slay your first enemy',                tier:'bronze',   requirement:{type:'totalKills',value:1},           bonus:{attack:10} },
  { id:'TK002', name:'Bloodied Fists',     flavor:'Reach 50 total kills',                 tier:'bronze',   requirement:{type:'totalKills',value:50},          bonus:{attack:15} },
  { id:'TK003', name:'Slayer',             flavor:'Reach 100 total kills',                tier:'bronze',   requirement:{type:'totalKills',value:100},         bonus:{attack:25} },
  { id:'TK004', name:'Butcher',            flavor:'Reach 500 total kills',                tier:'bronze',   requirement:{type:'totalKills',value:500},         bonus:{attack:20, defense:10} },
  { id:'TK005', name:'Warrior',            flavor:'Reach 1,000 total kills',              tier:'bronze',   requirement:{type:'totalKills',value:1_000},       bonus:{attack:40, maxHp:100} },
  { id:'TK006', name:'Veteran',            flavor:'Reach 5,000 total kills',              tier:'silver',   requirement:{type:'totalKills',value:5_000},       bonus:{attack:50, defense:20} },
  { id:'TK007', name:'Elite Slayer',       flavor:'Reach 10,000 total kills',             tier:'silver',   requirement:{type:'totalKills',value:10_000},      bonus:{attack:72, maxHp:80} },
  { id:'TK008', name:'Annihilator',        flavor:'Reach 25,000 total kills',             tier:'silver',   requirement:{type:'totalKills',value:25_000},      bonus:{attack:100} },
  { id:'TK009', name:'Decimator',          flavor:'Reach 50,000 total kills',             tier:'silver',   requirement:{type:'totalKills',value:50_000},      bonus:{attack:120, xpMult:0.05} },
  { id:'TK010', name:'Obliterator',        flavor:'Reach 100,000 total kills',            tier:'gold',     requirement:{type:'totalKills',value:100_000},     bonus:{attack:120, maxHp:150} },
  { id:'TK011', name:'Destroyer',          flavor:'Reach 250,000 total kills',            tier:'gold',     requirement:{type:'totalKills',value:250_000},     bonus:{attack:150, defense:20} },
  { id:'TK012', name:'Cataclysm',          flavor:'Reach 500,000 total kills',            tier:'gold',     requirement:{type:'totalKills',value:500_000},     bonus:{attack:200, maxHp:300} },
  { id:'TK013', name:'Apocalypse',         flavor:'Reach 1,000,000 total kills',          tier:'platinum', requirement:{type:'totalKills',value:1_000_000},   bonus:{attack:200, goldMult:0.08} },
  { id:'TK014', name:'Void Reaper',        flavor:'Reach 2,500,000 total kills',          tier:'platinum', requirement:{type:'totalKills',value:2_500_000},   bonus:{attack:250, defense:30} },
  { id:'TK015', name:'Eternal Slaughter',  flavor:'Reach 5,000,000 total kills',          tier:'diamond',  requirement:{type:'totalKills',value:5_000_000},   bonus:{attack:260, maxHp:400} },
  { id:'TK016', name:'Cosmic Destroyer',   flavor:'Reach 10,000,000 total kills',         tier:'diamond',  requirement:{type:'totalKills',value:10_000_000},  bonus:{attack:320, defense:30} },
  { id:'TK017', name:'Primordial Killer',  flavor:'Reach 25,000,000 total kills',         tier:'diamond',  requirement:{type:'totalKills',value:25_000_000},  bonus:{attack:400, maxHp:600} },
  { id:'TK018', name:'Omnicide',           flavor:'Reach 50,000,000 total kills',         tier:'diamond',  requirement:{type:'totalKills',value:50_000_000},  bonus:{attack:500, maxHp:1000} },
  { id:'TK019', name:'World Ender',        flavor:'Reach 100,000,000 total kills',        tier:'diamond',  requirement:{type:'totalKills',value:100_000_000}, bonus:{attack:700, defense:40} },
  { id:'TK020', name:'Beyond Counting',    flavor:'Reach 500,000,000 total kills',        tier:'diamond',  requirement:{type:'totalKills',value:500_000_000}, bonus:{attack:1000, maxHp:2000} },

  // ── LEVEL (LV001–LV015) ───────────────────────────────────────
  { id:'LV001', name:'Fledgling',          flavor:'Reach level 5',                        tier:'bronze',   requirement:{type:'level',value:5},       bonus:{maxHp:60} },
  { id:'LV002', name:'Initiate',           flavor:'Reach level 10',                       tier:'bronze',   requirement:{type:'level',value:10},      bonus:{maxHp:100} },
  { id:'LV003', name:'Apprentice',         flavor:'Reach level 25',                       tier:'bronze',   requirement:{type:'level',value:25},      bonus:{maxHp:200} },
  { id:'LV004', name:'Journeyman',         flavor:'Reach level 50',                       tier:'bronze',   requirement:{type:'level',value:50},      bonus:{maxHp:300, attack:10} },
  { id:'LV005', name:'Adept',              flavor:'Reach level 100',                      tier:'silver',   requirement:{type:'level',value:100},     bonus:{maxHp:400, attack:20} },
  { id:'LV006', name:'Seasoned',           flavor:'Reach level 200',                      tier:'silver',   requirement:{type:'level',value:200},     bonus:{maxHp:600, attack:30} },
  { id:'LV007', name:'Master',             flavor:'Reach level 500',                      tier:'silver',   requirement:{type:'level',value:500},     bonus:{maxHp:800, attack:50} },
  { id:'LV008', name:'Grandmaster',        flavor:'Reach level 1,000',                    tier:'gold',     requirement:{type:'level',value:1_000},   bonus:{maxHp:900, attack:60, defense:15} },
  { id:'LV009', name:'Elder',              flavor:'Reach level 2,000',                    tier:'gold',     requirement:{type:'level',value:2_000},   bonus:{maxHp:1500, attack:75, defense:20} },
  { id:'LV010', name:'Ancient Warrior',    flavor:'Reach level 5,000',                    tier:'platinum', requirement:{type:'level',value:5_000},   bonus:{maxHp:2000, attack:100, defense:30} },
  { id:'LV011', name:'Ascendant',          flavor:'Reach level 10,000',                   tier:'platinum', requirement:{type:'level',value:10_000},  bonus:{maxHp:2500, attack:150, defense:40} },
  { id:'LV012', name:'Godlike Warrior',    flavor:'Reach level 25,000',                   tier:'diamond',  requirement:{type:'level',value:25_000},  bonus:{maxHp:3000, attack:200, defense:50} },
  { id:'LV013', name:'Immortal',           flavor:'Reach level 50,000',                   tier:'diamond',  requirement:{type:'level',value:50_000},  bonus:{maxHp:4000, attack:300, defense:70} },
  { id:'LV014', name:'Primordial Being',   flavor:'Reach level 100,000',                  tier:'diamond',  requirement:{type:'level',value:100_000}, bonus:{maxHp:6000, attack:400, defense:100} },
  { id:'LV015', name:'Omnipotent',         flavor:'Reach level 500,000',                  tier:'diamond',  requirement:{type:'level',value:500_000}, bonus:{maxHp:10000, attack:700, defense:180} },

  // ── ZONE PROGRESS (ZN001–ZN010) ──────────────────────────────
  { id:'ZN001', name:'Cave Crawler',       flavor:'Reach Zone 6',                         tier:'bronze',   requirement:{type:'maxZone',value:5},    bonus:{defense:10} },
  { id:'ZN002', name:'Dungeon Explorer',   flavor:'Reach Zone 11',                        tier:'bronze',   requirement:{type:'maxZone',value:10},   bonus:{defense:25, attack:25} },
  { id:'ZN003', name:'Realm Walker',       flavor:'Reach Zone 16',                        tier:'silver',   requirement:{type:'maxZone',value:15},   bonus:{defense:40, attack:50} },
  { id:'ZN004', name:'Shadow Strider',     flavor:'Reach Zone 21',                        tier:'silver',   requirement:{type:'maxZone',value:20},   bonus:{defense:60, attack:75, maxHp:200} },
  { id:'ZN005', name:'Abyss Delver',       flavor:'Reach Zone 26',                        tier:'silver',   requirement:{type:'maxZone',value:25},   bonus:{defense:80, attack:100} },
  { id:'ZN006', name:'Void Strider',       flavor:'Reach Zone 31',                        tier:'gold',     requirement:{type:'maxZone',value:30},   bonus:{defense:100, attack:125, maxHp:400} },
  { id:'ZN007', name:'Chaos Walker',       flavor:'Reach Zone 36',                        tier:'gold',     requirement:{type:'maxZone',value:35},   bonus:{defense:120, attack:150} },
  { id:'ZN008', name:'Dimension Breaker',  flavor:'Reach Zone 41',                        tier:'platinum', requirement:{type:'maxZone',value:40},   bonus:{defense:150, attack:200, maxHp:800} },
  { id:'ZN009', name:'World Conqueror',    flavor:'Reach Zone 46',                        tier:'platinum', requirement:{type:'maxZone',value:45},   bonus:{defense:175, attack:250} },
  { id:'ZN010', name:'Realm Conqueror',    flavor:'Conquer all 51 zones',                 tier:'diamond',  requirement:{type:'maxZone',value:50},   bonus:{defense:300, attack:400, maxHp:2000} },

  // ── TIME PLAYED (TM001–TM010) ─────────────────────────────────
  { id:'TM001', name:'Casual Hero',        flavor:'Play for 1 hour',                      tier:'bronze',   requirement:{type:'timePlayed',value:3_600},       bonus:{maxHp:50} },
  { id:'TM002', name:'Dedicated Fighter',  flavor:'Play for 5 hours',                     tier:'bronze',   requirement:{type:'timePlayed',value:18_000},      bonus:{maxHp:100, attack:10} },
  { id:'TM003', name:'Battle Hardened',    flavor:'Play for 10 hours',                    tier:'bronze',   requirement:{type:'timePlayed',value:36_000},      bonus:{maxHp:200, attack:20, defense:10} },
  { id:'TM004', name:'Iron Will',          flavor:'Play for 25 hours',                    tier:'silver',   requirement:{type:'timePlayed',value:90_000},      bonus:{maxHp:300, attack:30, defense:15} },
  { id:'TM005', name:'Relentless',         flavor:'Play for 50 hours',                    tier:'silver',   requirement:{type:'timePlayed',value:180_000},     bonus:{maxHp:400, attack:50, defense:20} },
  { id:'TM006', name:'Veteran of the Dark',flavor:'Play for 100 hours',                   tier:'gold',     requirement:{type:'timePlayed',value:360_000},     bonus:{maxHp:600, attack:75, defense:30} },
  { id:'TM007', name:'Legend of the Realm',flavor:'Play for 200 hours',                   tier:'gold',     requirement:{type:'timePlayed',value:720_000},     bonus:{maxHp:800, attack:100, defense:40} },
  { id:'TM008', name:'Timeless Warrior',   flavor:'Play for 500 hours',                   tier:'platinum', requirement:{type:'timePlayed',value:1_800_000},   bonus:{maxHp:1200, attack:150, defense:60} },
  { id:'TM009', name:'Eternal Guardian',   flavor:'Play for 750 hours',                   tier:'diamond',  requirement:{type:'timePlayed',value:2_700_000},   bonus:{maxHp:1500, attack:200, defense:80} },
  { id:'TM010', name:'Immortal Champion',  flavor:'Play for 1,000 hours',                 tier:'diamond',  requirement:{type:'timePlayed',value:3_600_000},   bonus:{maxHp:2000, attack:300, defense:120} },

  // ── WEAPON TIER (WP001–WP006) ─────────────────────────────────
  { id:'WP001', name:'Armed',              flavor:'Reach weapon tier 5',                  tier:'bronze',   requirement:{type:'weaponTier',value:5},   bonus:{attack:40} },
  { id:'WP002', name:'Well Armed',         flavor:'Reach weapon tier 10',                 tier:'bronze',   requirement:{type:'weaponTier',value:10},  bonus:{attack:75} },
  { id:'WP003', name:'Skilled Warrior',    flavor:'Reach weapon tier 25',                 tier:'silver',   requirement:{type:'weaponTier',value:25},  bonus:{attack:150} },
  { id:'WP004', name:'Master Weaponsmith', flavor:'Reach weapon tier 50',                 tier:'gold',     requirement:{type:'weaponTier',value:50},  bonus:{attack:200} },
  { id:'WP005', name:'Legendary Blade',    flavor:'Reach weapon tier 75',                 tier:'platinum', requirement:{type:'weaponTier',value:75},  bonus:{attack:280} },
  { id:'WP006', name:'Ultimate Arsenal',   flavor:'Reach weapon tier 100',                tier:'diamond',  requirement:{type:'weaponTier',value:100}, bonus:{attack:350, critChance:0.010} },

  // ── ARMOR TIER (AR001–AR006) ──────────────────────────────────
  { id:'AR001', name:'Armored Up',         flavor:'Reach armor tier 5',                   tier:'bronze',   requirement:{type:'armorTier',value:5},   bonus:{defense:40} },
  { id:'AR002', name:'Fortified',          flavor:'Reach armor tier 10',                  tier:'bronze',   requirement:{type:'armorTier',value:10},  bonus:{defense:75} },
  { id:'AR003', name:'Iron Defense',       flavor:'Reach armor tier 25',                  tier:'silver',   requirement:{type:'armorTier',value:25},  bonus:{defense:150} },
  { id:'AR004', name:'Shield Master',      flavor:'Reach armor tier 50',                  tier:'gold',     requirement:{type:'armorTier',value:50},  bonus:{defense:200} },
  { id:'AR005', name:'Legendary Ward',     flavor:'Reach armor tier 75',                  tier:'platinum', requirement:{type:'armorTier',value:75},  bonus:{defense:280} },
  { id:'AR006', name:'Ultimate Bastion',   flavor:'Reach armor tier 100',                 tier:'diamond',  requirement:{type:'armorTier',value:100}, bonus:{defense:350, maxHp:600} },

  // ── ACCESSORY TIER (AC001–AC005) ─────────────────────────────
  { id:'AC001', name:'Trinket Bearer',     flavor:'Reach accessory tier 5',               tier:'bronze',   requirement:{type:'accessoryTier',value:5},   bonus:{maxHp:300} },
  { id:'AC002', name:'Charm Keeper',       flavor:'Reach accessory tier 10',              tier:'bronze',   requirement:{type:'accessoryTier',value:10},  bonus:{maxHp:600} },
  { id:'AC003', name:'Relic Hunter',       flavor:'Reach accessory tier 25',              tier:'silver',   requirement:{type:'accessoryTier',value:25},  bonus:{maxHp:1200} },
  { id:'AC004', name:'Artifact Master',    flavor:'Reach accessory tier 50',              tier:'gold',     requirement:{type:'accessoryTier',value:50},  bonus:{maxHp:1800} },
  { id:'AC005', name:'Divine Relic',       flavor:'Reach accessory tier 100',             tier:'diamond',  requirement:{type:'accessoryTier',value:100}, bonus:{maxHp:3000} },

  // ── DEATHS (DT001–DT008) ─────────────────────────────────────
  { id:'DT001', name:'First Fall',         flavor:'Die for the first time',               tier:'bronze',   requirement:{type:'deaths',value:1},      bonus:{maxHp:30} },
  { id:'DT002', name:'Stubborn',           flavor:'Survive 10 deaths',                    tier:'bronze',   requirement:{type:'deaths',value:10},     bonus:{maxHp:75} },
  { id:'DT003', name:'Hard to Kill',       flavor:'Survive 50 deaths',                    tier:'bronze',   requirement:{type:'deaths',value:50},     bonus:{attack:25, maxHp:125} },
  { id:'DT004', name:'Death Defier',       flavor:'Survive 100 deaths',                   tier:'silver',   requirement:{type:'deaths',value:100},    bonus:{attack:50, maxHp:250} },
  { id:'DT005', name:"Death's Companion",  flavor:'Survive 500 deaths',                   tier:'silver',   requirement:{type:'deaths',value:500},    bonus:{attack:75, defense:25} },
  { id:'DT006', name:'Unkillable',         flavor:'Survive 1,000 deaths',                 tier:'gold',     requirement:{type:'deaths',value:1_000},  bonus:{attack:120, maxHp:500, defense:25} },
  { id:'DT007', name:'Walking Dead',       flavor:'Survive 5,000 deaths',                 tier:'platinum', requirement:{type:'deaths',value:5_000},  bonus:{attack:200, maxHp:800} },
  { id:'DT008', name:'Beyond Death',       flavor:'Survive 10,000 deaths',                tier:'diamond',  requirement:{type:'deaths',value:10_000}, bonus:{attack:350, maxHp:2000, defense:50} },

  // ── SOULS (SL001–SL006) ───────────────────────────────────────
  { id:'SL001', name:'Soul Touched',       flavor:'Collect 10 souls',                     tier:'bronze',   requirement:{type:'souls',value:10},     bonus:{attack:25} },
  { id:'SL002', name:'Soul Collector',     flavor:'Collect 50 souls',                     tier:'bronze',   requirement:{type:'souls',value:50},     bonus:{attack:50, maxHp:100} },
  { id:'SL003', name:'Soul Hoarder',       flavor:'Collect 100 souls',                    tier:'silver',   requirement:{type:'souls',value:100},    bonus:{attack:80} },
  { id:'SL004', name:'Soul Master',        flavor:'Collect 500 souls',                    tier:'silver',   requirement:{type:'souls',value:500},    bonus:{attack:140, maxHp:200} },
  { id:'SL005', name:'Soul Lord',          flavor:'Collect 1,000 souls',                  tier:'gold',     requirement:{type:'souls',value:1_000},  bonus:{attack:200, maxHp:400} },
  { id:'SL006', name:'Soul God',           flavor:'Collect 5,000 souls',                  tier:'diamond',  requirement:{type:'souls',value:5_000},  bonus:{attack:400, maxHp:800, defense:40} },

  // ── PIT WAVES (PT001–PT006) ───────────────────────────────────
  { id:'PT001', name:'Pit Initiate',       flavor:'Reach Pit wave 10',                    tier:'bronze',   requirement:{type:'pitBestWave',value:10},  bonus:{defense:25} },
  { id:'PT002', name:'Pit Fighter',        flavor:'Reach Pit wave 25',                    tier:'bronze',   requirement:{type:'pitBestWave',value:25},  bonus:{defense:50, attack:25} },
  { id:'PT003', name:'Pit Warrior',        flavor:'Reach Pit wave 50',                    tier:'silver',   requirement:{type:'pitBestWave',value:50},  bonus:{defense:80, attack:50} },
  { id:'PT004', name:'Pit Champion',       flavor:'Reach Pit wave 100',                   tier:'gold',     requirement:{type:'pitBestWave',value:100}, bonus:{defense:120, attack:90, maxHp:400} },
  { id:'PT005', name:'Pit Legend',         flavor:'Reach Pit wave 200',                   tier:'platinum', requirement:{type:'pitBestWave',value:200}, bonus:{defense:175, attack:150, maxHp:700} },
  { id:'PT006', name:'Pit God',            flavor:'Reach Pit wave 500',                   tier:'diamond',  requirement:{type:'pitBestWave',value:500}, bonus:{defense:300, attack:250, maxHp:1500} },

  // ── GOLD ON HAND (GD001–GD006) ───────────────────────────────
  { id:'GD001', name:'Coin Finder',        flavor:'Hold 1,000 gold at once',              tier:'bronze',   requirement:{type:'gold',value:1_000},    bonus:{goldMult:0.04} },
  { id:'GD002', name:'Gold Hoarder',       flavor:'Hold 10,000 gold at once',             tier:'bronze',   requirement:{type:'gold',value:10_000},   bonus:{goldMult:0.06} },
  { id:'GD003', name:'Treasure Hunter',    flavor:'Hold 50,000 gold at once',             tier:'silver',   requirement:{type:'gold',value:50_000},   bonus:{goldMult:0.08} },
  { id:'GD004', name:'Wealth Seeker',      flavor:'Hold 100,000 gold at once',            tier:'silver',   requirement:{type:'gold',value:100_000},  bonus:{goldMult:0.10, attack:25} },
  { id:'GD005', name:'Gold Baron',         flavor:'Hold 500,000 gold at once',            tier:'gold',     requirement:{type:'gold',value:500_000},  bonus:{goldMult:0.12, attack:50} },
  { id:'GD006', name:'Gold Emperor',       flavor:'Hold 1,000,000 gold at once',          tier:'platinum', requirement:{type:'gold',value:1_000_000},bonus:{goldMult:0.18, attack:100} },

  // ── MASTERY MARKS (MM001–MM006) ───────────────────────────────
  { id:'MM001', name:'Mark of the Slayer', flavor:'Earn 1 mastery mark',                  tier:'silver',   requirement:{type:'masteryMarks',value:1},  bonus:{critChance:0.005} },
  { id:'MM002', name:'Battle Master',      flavor:'Earn 3 mastery marks',                 tier:'silver',   requirement:{type:'masteryMarks',value:3},  bonus:{critChance:0.008, attack:50} },
  { id:'MM003', name:'Mastery Seeker',     flavor:'Earn 5 mastery marks',                 tier:'gold',     requirement:{type:'masteryMarks',value:5},  bonus:{critChance:0.012, attack:90} },
  { id:'MM004', name:'Grand Master',       flavor:'Earn 10 mastery marks',                tier:'gold',     requirement:{type:'masteryMarks',value:10}, bonus:{critChance:0.018, attack:130} },
  { id:'MM005', name:'Mastery Lord',       flavor:'Earn 25 mastery marks',                tier:'platinum', requirement:{type:'masteryMarks',value:25}, bonus:{critChance:0.025, attack:200} },
  { id:'MM006', name:'Eternal Mastery',    flavor:'Earn 50 mastery marks',                tier:'diamond',  requirement:{type:'masteryMarks',value:50}, bonus:{critChance:0.040, attack:350, maxHp:1500} },

  // ── RARITY KILLS (RK001–RK007) ───────────────────────────────
  { id:'RK001', name:'Rare Hunter',        flavor:'Slay 1 rare+ enemy',                   tier:'bronze',   requirement:{type:'rarityKills',value:1},     bonus:{attack:15} },
  { id:'RK002', name:'Uncommon Collector', flavor:'Slay 10 rare+ enemies',                tier:'bronze',   requirement:{type:'rarityKills',value:10},    bonus:{attack:25} },
  { id:'RK003', name:'Rarity Seeker',      flavor:'Slay 100 rare+ enemies',               tier:'silver',   requirement:{type:'rarityKills',value:100},   bonus:{attack:50, defense:15} },
  { id:'RK004', name:'Elite Hunter',       flavor:'Slay 500 rare+ enemies',               tier:'gold',     requirement:{type:'rarityKills',value:500},   bonus:{attack:90, defense:25} },
  { id:'RK005', name:'Mythic Slayer',      flavor:'Slay 1,000 rare+ enemies',             tier:'gold',     requirement:{type:'rarityKills',value:1_000},  bonus:{attack:130, maxHp:200} },
  { id:'RK006', name:'Legendary Hunter',   flavor:'Slay 5,000 rare+ enemies',             tier:'platinum', requirement:{type:'rarityKills',value:5_000},  bonus:{attack:200, maxHp:400} },
  { id:'RK007', name:'Cosmic Rarity Slayer',flavor:'Slay 10,000 rare+ enemies',           tier:'diamond',  requirement:{type:'rarityKills',value:10_000}, bonus:{attack:300, maxHp:800, defense:25} },

  // ── CRAFTING LEVEL (CR001–CR006) ──────────────────────────────
  { id:'CR001', name:'Apprentice Smith',   flavor:'Reach crafting level 5',               tier:'bronze',   requirement:{type:'craftingLevel',value:5},   bonus:{attack:50,  defense:20} },
  { id:'CR002', name:'Journeyman Smith',   flavor:'Reach crafting level 10',              tier:'bronze',   requirement:{type:'craftingLevel',value:10},  bonus:{attack:80,  defense:35, maxHp:200} },
  { id:'CR003', name:'Skilled Artisan',    flavor:'Reach crafting level 25',              tier:'silver',   requirement:{type:'craftingLevel',value:25},  bonus:{attack:150, defense:60, maxHp:400} },
  { id:'CR004', name:'Master Artisan',     flavor:'Reach crafting level 50',              tier:'gold',     requirement:{type:'craftingLevel',value:50},  bonus:{attack:250, defense:100, maxHp:700} },
  { id:'CR005', name:'Grandmaster Forger', flavor:'Reach crafting level 100',             tier:'platinum', requirement:{type:'craftingLevel',value:100}, bonus:{attack:400, defense:160, maxHp:1000, xpMult:0.04} },
  { id:'CR006', name:'Legendary Crafter',  flavor:'Reach crafting level 200',             tier:'diamond',  requirement:{type:'craftingLevel',value:200}, bonus:{attack:650, defense:260, maxHp:1800, critChance:0.008} },

  // ── CRAFTED ITEMS TOTAL (CR007–CR012) ─────────────────────────
  { id:'CR007', name:'First Creation',     flavor:'Craft your first piece of gear',        tier:'bronze',   requirement:{type:'craftedItemsTotal',value:1},    bonus:{attack:30,  defense:15} },
  { id:'CR008', name:'Gear Collector',     flavor:'Craft 10 pieces of gear',               tier:'bronze',   requirement:{type:'craftedItemsTotal',value:10},   bonus:{attack:65,  defense:30, maxHp:150} },
  { id:'CR009', name:'Arsenal Builder',    flavor:'Craft 50 pieces of gear',               tier:'silver',   requirement:{type:'craftedItemsTotal',value:50},   bonus:{attack:130, defense:60, maxHp:350} },
  { id:'CR010', name:'Vault Forger',       flavor:'Craft 200 pieces of gear',              tier:'gold',     requirement:{type:'craftedItemsTotal',value:200},  bonus:{attack:240, defense:110, maxHp:700} },
  { id:'CR011', name:'Armory Lord',        flavor:'Craft 500 pieces of gear',              tier:'platinum', requirement:{type:'craftedItemsTotal',value:500},  bonus:{attack:400, defense:180, maxHp:1200, goldMult:0.04} },
  { id:'CR012', name:'Eternal Forge',      flavor:'Craft 1,000 pieces of gear',            tier:'diamond',  requirement:{type:'craftedItemsTotal',value:1_000},bonus:{attack:700, defense:300, maxHp:2200, critChance:0.010} },

  // ── ENEMY-SPECIFIC: ZONE 0 – Goblins & Wolves (E001–E014) ────
  { id:'E001', name:'Goblin Scout Prey',   flavor:'Kill 500 Goblin Scouts',               tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Goblin Scout'},    bonus:{attack:10} },
  { id:'E002', name:'Goblin Scout Nemesis',flavor:'Kill 50,000 Goblin Scouts',            tier:'gold',     requirement:{type:'killsOfEnemy',value:50_000,enemyName:'Goblin Scout'},  bonus:{attack:45} },
  { id:'E003', name:'Goblin Killer',       flavor:'Kill 500 Goblins',                     tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Goblin'},          bonus:{attack:15} },
  { id:'E004', name:'Goblin Exterminator', flavor:'Kill 50,000 Goblins',                  tier:'gold',     requirement:{type:'killsOfEnemy',value:50_000,enemyName:'Goblin'},        bonus:{attack:55} },
  { id:'E005', name:'Wolf Slayer',         flavor:'Kill 500 Forest Wolves',               tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Forest Wolf'},     bonus:{attack:10, defense:5} },
  { id:'E006', name:'Alpha Wolf Hunter',   flavor:'Kill 50,000 Forest Wolves',            tier:'gold',     requirement:{type:'killsOfEnemy',value:50_000,enemyName:'Forest Wolf'},   bonus:{attack:45, defense:15} },
  { id:'E007', name:'Dire Wolf Destroyer', flavor:'Kill 5,000 Dire Wolves',               tier:'silver',   requirement:{type:'killsOfEnemy',value:5_000, enemyName:'Dire Wolf'},      bonus:{attack:35, defense:10} },
  { id:'E008', name:'Dire Wolf Nemesis',   flavor:'Kill 50,000 Dire Wolves',              tier:'gold',     requirement:{type:'killsOfEnemy',value:50_000,enemyName:'Dire Wolf'},     bonus:{attack:65, defense:25} },
  { id:'E009', name:'Goblin Elder Slayer', flavor:'Kill 1,000 Goblin Elders',             tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Goblin Elder'},   bonus:{attack:25} },
  { id:'E010', name:'Pack Destroyer',      flavor:'Kill 5,000 Rabid Wolves',              tier:'silver',   requirement:{type:'killsOfEnemy',value:5_000, enemyName:'Rabid Wolf'},     bonus:{attack:30, defense:5} },
  { id:'E011', name:'Lone Wolf Stalker',   flavor:'Kill 1,000 Lone Wolves',               tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Lone Wolf'},      bonus:{attack:20, defense:5} },
  { id:'E012', name:'Goblin Rogue Bane',   flavor:'Kill 500 Goblin Rogues',               tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Goblin Rogue'},    bonus:{attack:10} },
  { id:'E013', name:'Mystical Wolf Hunter',flavor:'Kill 1,000 Mystical Wolves',           tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Mystical Wolf'},  bonus:{attack:25, defense:5} },
  { id:'E014', name:'Warg Rider Killer',   flavor:'Kill 1,000 Goblin Warg Riders',        tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Goblin Warg Rider'}, bonus:{attack:25} },

  // ── ENEMY-SPECIFIC: ZONE 1 – Bats (E015–E022) ────────────────
  { id:'E015', name:'Bat Hunter',          flavor:'Kill 500 Cave Bats',                   tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Cave Bat'},        bonus:{attack:15} },
  { id:'E016', name:'Bat Nemesis',         flavor:'Kill 50,000 Cave Bats',               tier:'gold',     requirement:{type:'killsOfEnemy',value:50_000,enemyName:'Cave Bat'},      bonus:{attack:50} },
  { id:'E017', name:'Swarm Breaker',       flavor:'Kill 500 Bat Swarms',                 tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Bat Swarm'},       bonus:{attack:15} },
  { id:'E018', name:'Vampire Slayer',      flavor:'Kill 1,000 Vampire Bats',             tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Vampire Bat'},    bonus:{attack:25} },
  { id:'E019', name:'Vampire Nemesis',     flavor:'Kill 50,000 Vampire Bats',            tier:'gold',     requirement:{type:'killsOfEnemy',value:50_000,enemyName:'Vampire Bat'},   bonus:{attack:50} },
  { id:'E020', name:'Were-Bat Hunter',     flavor:'Kill 1,000 Were-Bats',                tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Were-Bat'},       bonus:{attack:25, defense:5} },
  { id:'E021', name:'Crimson Wing Bane',   flavor:'Kill 1,000 Crimson Bats',             tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Crimson Bat'},    bonus:{attack:25} },
  { id:'E022', name:'Frenzied Destroyer',  flavor:'Kill 5,000 Frenzied Bat Swarms',      tier:'silver',   requirement:{type:'killsOfEnemy',value:5_000, enemyName:'Frenzied Bat Swarm'}, bonus:{attack:35} },

  // ── ENEMY-SPECIFIC: ZONE 2 – Undead (E023–E032) ──────────────
  { id:'E023', name:'Skeleton Crusher',    flavor:'Kill 500 Skeletons',                   tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Skeleton'},        bonus:{attack:15} },
  { id:'E024', name:'Skeleton Nemesis',    flavor:'Kill 50,000 Skeletons',               tier:'gold',     requirement:{type:'killsOfEnemy',value:50_000,enemyName:'Skeleton'},      bonus:{attack:50} },
  { id:'E025', name:"Reaper's Prey",       flavor:'Kill 500 Lesser Reapers',             tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Lesser Reaper'},   bonus:{attack:15} },
  { id:'E026', name:'Crimson Reaper Bane', flavor:'Kill 1,000 Crimson Reapers',          tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Crimson Reaper'}, bonus:{attack:28} },
  { id:'E027', name:'Shadow Thief Hunter', flavor:'Kill 500 Shadow Thieves',             tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Shadow Thief'},    bonus:{attack:12} },
  { id:'E028', name:'Bone Treant Destroyer',flavor:'Kill 1,000 Bone Treants',            tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Bone Treant'},    bonus:{attack:25, defense:10} },
  { id:'E029', name:'Gargoyle Breaker',    flavor:'Kill 1,000 Courtyard Gargoyles',      tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Courtyard Gargoyle'}, bonus:{attack:20, defense:15} },
  { id:'E030', name:'Demonic Gargoyle Nemesis',flavor:'Kill 5,000 Demonic Gargoyles',   tier:'gold',     requirement:{type:'killsOfEnemy',value:5_000, enemyName:'Demonic Gargoyle'},bonus:{attack:45, defense:25} },
  { id:'E031', name:'Cursed Soldier Bane', flavor:'Kill 5,000 Cursed Soldiers',          tier:'silver',   requirement:{type:'killsOfEnemy',value:5_000, enemyName:'Cursed Soldier'}, bonus:{attack:32} },
  { id:'E032', name:'Shadow Wrath Hunter', flavor:'Kill 1,000 Shadow Wraths',            tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Shadow Wrath'},   bonus:{attack:25} },

  // ── ENEMY-SPECIFIC: ZONE 3 – Magi & Knights (E033–E042) ──────
  { id:'E033', name:'Mage Slayer',         flavor:'Kill 500 Summoners',                   tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Summoner'},        bonus:{attack:15} },
  { id:'E034', name:'Mage Nemesis',        flavor:'Kill 10,000 Summoners',               tier:'gold',     requirement:{type:'killsOfEnemy',value:10_000,enemyName:'Summoner'},      bonus:{attack:50} },
  { id:'E035', name:'Knight Breaker',      flavor:'Kill 500 Stone Knights',              tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Stone Knight'},    bonus:{attack:10, defense:15} },
  { id:'E036', name:'Knight Nemesis',      flavor:'Kill 10,000 Stone Knights',           tier:'gold',     requirement:{type:'killsOfEnemy',value:10_000,enemyName:'Stone Knight'},  bonus:{attack:45, defense:25} },
  { id:'E037', name:'Dark Arts Destroyer', flavor:'Kill 1,000 Dark Magi',               tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Dark Magi'},      bonus:{attack:28} },
  { id:'E038', name:'Fire Summoner Bane',  flavor:'Kill 1,000 Fire Summoners',           tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Fire Summoner'},  bonus:{attack:25, defense:5} },
  { id:'E039', name:'Rune Breaker',        flavor:'Kill 1,000 Rune Magi',               tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Rune Magi'},      bonus:{attack:25} },
  { id:'E040', name:'Dragon Rider Slayer', flavor:'Kill 1,000 Dragon Knights',           tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Dragon Knight'},  bonus:{attack:28, defense:10} },
  { id:'E041', name:'Dragon Nemesis',      flavor:'Kill 10,000 Dragon Knights',          tier:'gold',     requirement:{type:'killsOfEnemy',value:10_000,enemyName:'Dragon Knight'}, bonus:{attack:60, defense:25} },
  { id:'E042', name:'Water Knight Bane',   flavor:'Kill 1,000 Water Knights',            tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Water Knight'},   bonus:{attack:20, defense:15} },

  // ── ENEMY-SPECIFIC: ZONE 4 – Demons (E043–E052) ──────────────
  { id:'E043', name:'Imp Crusher',         flavor:'Kill 500 Fire Imps',                   tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Fire Imp'},        bonus:{attack:15} },
  { id:'E044', name:'Hellhound Tamer',     flavor:'Kill 500 Hellhounds',                  tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Hellhound'},       bonus:{attack:20} },
  { id:'E045', name:'Hellhound Nemesis',   flavor:'Kill 10,000 Hellhounds',              tier:'gold',     requirement:{type:'killsOfEnemy',value:10_000,enemyName:'Hellhound'},     bonus:{attack:60, defense:15} },
  { id:'E046', name:'Demon Slayer',        flavor:'Kill 1,000 Shadow Fiends',            tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Shadow Fiend'},   bonus:{attack:32} },
  { id:'E047', name:'Lava Golem Breaker',  flavor:'Kill 500 Lava Golems',                tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Lava Golem'},     bonus:{attack:15, defense:10} },
  { id:'E048', name:'Chaos Destroyer',     flavor:'Kill 1,000 Chaos Spawns',             tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Chaos Spawn'},    bonus:{attack:28} },
  { id:'E049', name:'Drake Hunter',        flavor:'Kill 1,000 Infernal Drakes',          tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Infernal Drake'}, bonus:{attack:28} },
  { id:'E050', name:'Pit Fiend Slayer',    flavor:'Kill 1,000 Pit Fiends',               tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Pit Fiend'},      bonus:{attack:32} },
  { id:'E051', name:'Demon Lord Nemesis',  flavor:'Kill 5,000 Demon Lords',              tier:'gold',     requirement:{type:'killsOfEnemy',value:5_000, enemyName:'Demon Lord'},     bonus:{attack:50, defense:15} },
  { id:'E052', name:'Wyvern Destroyer',    flavor:'Kill 1,000 Hell Wyverns',             tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Hell Wyvern'},    bonus:{attack:28} },

  // ── ENEMY-SPECIFIC: ZONE 5 – Frozen Tundra (E053–E060) ───────
  { id:'E053', name:'Frost Wolf Slayer',   flavor:'Kill 500 Frost Wolves',               tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Frost Wolf'},      bonus:{attack:15, defense:5} },
  { id:'E054', name:'Ice Sprite Hunter',   flavor:'Kill 500 Ice Sprites',                tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Ice Sprite'},      bonus:{attack:15} },
  { id:'E055', name:'Snow Troll Breaker',  flavor:'Kill 1,000 Snow Trolls',              tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Snow Troll'},     bonus:{attack:28, defense:10} },
  { id:'E056', name:'Ice Lich Bane',       flavor:'Kill 1,000 Ice Liches',               tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Ice Lich'},       bonus:{attack:32} },
  { id:'E057', name:'Wendigo Slayer',      flavor:'Kill 1,000 Wendigos',                 tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Wendigo'},         bonus:{attack:28, defense:10} },
  { id:'E058', name:'Glacial Drake Hunter',flavor:'Kill 1,000 Glacial Drakes',           tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Glacial Drake'},  bonus:{attack:32} },
  { id:'E059', name:'Yeti Destroyer',      flavor:'Kill 1,000 Yetis',                    tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Yeti'},            bonus:{attack:28, defense:15} },
  { id:'E060', name:'Polar Revenant Nemesis',flavor:'Kill 5,000 Polar Revenants',        tier:'gold',     requirement:{type:'killsOfEnemy',value:5_000, enemyName:'Polar Revenant'}, bonus:{attack:50} },

  // ── ENEMY-SPECIFIC: ZONE 6 – Volcanic Crater (E061–E068) ─────
  { id:'E061', name:'Magma Crab Crusher',  flavor:'Kill 500 Magma Crabs',                tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Magma Crab'},      bonus:{attack:15, defense:10} },
  { id:'E062', name:'Ember Imp Bane',      flavor:'Kill 500 Ember Imps',                 tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Ember Imp'},       bonus:{attack:15} },
  { id:'E063', name:'Lava Serpent Hunter', flavor:'Kill 1,000 Lava Serpents',            tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Lava Serpent'},   bonus:{attack:28} },
  { id:'E064', name:'Fire Elemental Destroyer',flavor:'Kill 1,000 Fire Elementals',      tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Fire Elemental'}, bonus:{attack:32} },
  { id:'E065', name:'Magma Titan Slayer',  flavor:'Kill 1,000 Magma Titans',             tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Magma Titan'},    bonus:{attack:36, defense:10} },
  { id:'E066', name:'Volcanic Hydra Nemesis',flavor:'Kill 5,000 Volcanic Hydras',        tier:'gold',     requirement:{type:'killsOfEnemy',value:5_000, enemyName:'Volcanic Hydra'}, bonus:{attack:55, defense:15} },
  { id:'E067', name:'Ash Wraith Bane',     flavor:'Kill 1,000 Ash Wraiths',              tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Ash Wraith'},     bonus:{attack:28} },
  { id:'E068', name:'Flame Drake Hunter',  flavor:'Kill 1,000 Flame Drakes',             tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Flame Drake'},    bonus:{attack:32} },

  // ── ENEMY-SPECIFIC: ZONE 7 – Sunken Ruins (E069–E076) ────────
  { id:'E069', name:'Sea Serpent Slayer',  flavor:'Kill 500 Sea Serpents',               tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Sea Serpent'},     bonus:{attack:15, defense:5} },
  { id:'E070', name:'Drowned Sailor Bane', flavor:'Kill 500 Drowned Sailors',            tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Drowned Sailor'},  bonus:{attack:15} },
  { id:'E071', name:'Coral Golem Breaker', flavor:'Kill 1,000 Coral Golems',             tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Coral Golem'},    bonus:{attack:25, defense:15} },
  { id:'E072', name:'Kraken Spawn Hunter', flavor:'Kill 1,000 Kraken Spawns',            tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Kraken Spawn'},   bonus:{attack:32} },
  { id:'E073', name:'Deep One Destroyer',  flavor:'Kill 1,000 Deep Ones',                tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Deep One'},        bonus:{attack:28} },
  { id:'E074', name:'Ancient Leviathan Slayer',flavor:'Kill 1,000 Ancient Leviathans',   tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Ancient Leviathan'},bonus:{attack:36, defense:10} },
  { id:'E075', name:'Sunken Lich Nemesis', flavor:'Kill 5,000 Sunken Liches',            tier:'gold',     requirement:{type:'killsOfEnemy',value:5_000, enemyName:'Sunken Lich'},    bonus:{attack:55, defense:15} },
  { id:'E076', name:'Tide Wraith Bane',    flavor:'Kill 1,000 Tide Wraiths',             tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Tide Wraith'},    bonus:{attack:28} },

  // ── ENEMY-SPECIFIC: ZONE 8 – Cursed Swamp (E077–E083) ────────
  { id:'E077', name:'Bog Witch Bane',      flavor:'Kill 500 Bog Witches',                tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Bog Witch'},       bonus:{attack:15} },
  { id:'E078', name:'Swamp Troll Crusher', flavor:'Kill 500 Swamp Trolls',               tier:'bronze',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Swamp Troll'},     bonus:{attack:15, defense:10} },
  { id:'E079', name:'Plague Rat Hunter',   flavor:'Kill 1,000 Plague Rats',              tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Plague Rat'},     bonus:{attack:25} },
  { id:'E080', name:'Venom Hydra Slayer',  flavor:'Kill 1,000 Venom Hydras',             tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Venom Hydra'},    bonus:{attack:32} },
  { id:'E081', name:'Cursed Mage Destroyer',flavor:'Kill 1,000 Cursed Mages',            tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Cursed Mage'},    bonus:{attack:28} },
  { id:'E082', name:'Pestilent Zombie Nemesis',flavor:'Kill 5,000 Pestilent Zombies',    tier:'gold',     requirement:{type:'killsOfEnemy',value:5_000, enemyName:'Pestilent Zombie'},bonus:{attack:50} },
  { id:'E083', name:'Fetid Giant Bane',    flavor:'Kill 1,000 Fetid Giants',             tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Fetid Giant'},    bonus:{attack:32, defense:15} },

  // ── ENEMY-SPECIFIC: ZONE 9 – Shadow Realm (E084–E089) ────────
  { id:'E084', name:'Shadow Walker Hunter',flavor:'Kill 500 Shadow Walkers',             tier:'silver',   requirement:{type:'killsOfEnemy',value:500,  enemyName:'Shadow Walker'},   bonus:{attack:20} },
  { id:'E085', name:'Nightmare Destroyer', flavor:'Kill 1,000 Nightmare Shades',         tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Nightmare Shade'},bonus:{attack:32} },
  { id:'E086', name:'Soul Eater Slayer',   flavor:'Kill 1,000 Soul Eaters',              tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Soul Eater'},     bonus:{attack:36} },
  { id:'E087', name:'Void Stalker Nemesis',flavor:'Kill 5,000 Void Stalkers',            tier:'gold',     requirement:{type:'killsOfEnemy',value:5_000, enemyName:'Void Stalker'},   bonus:{attack:60, defense:15} },
  { id:'E088', name:'Night Terror Bane',   flavor:'Kill 1,000 Night Terrors',            tier:'silver',   requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Night Terror'},   bonus:{attack:32} },
  { id:'E089', name:'Umbra Dragon Slayer', flavor:'Kill 1,000 Umbra Dragons',            tier:'gold',     requirement:{type:'killsOfEnemy',value:1_000, enemyName:'Umbra Dragon'},   bonus:{attack:45, defense:15} },

  // ── BEYOND ARENA # 3J9-H88 (BA001–BA004) ─────────────────────
  { id:'BA001', name:"Renki's Bane",      flavor:'Kill 100,000 Furjo Renki',                        tier:'diamond', requirement:{type:'killsOfEnemy',value:100_000,enemyName:'Furjo Renki'},                         bonus:{attack:50}, bondHours:13 },
  { id:'BA002', name:"Taka's Nemesis",    flavor:'Kill 100,000 Gojentaka',                          tier:'diamond', requirement:{type:'killsOfEnemy',value:100_000,enemyName:'Gojentaka'},                          bonus:{attack:50}, bondHours:13 },
  { id:'BA003', name:"Iserak's Judgment", flavor:'Kill 100,000 Giest Talok, Paliden of Iserak',     tier:'diamond', requirement:{type:'killsOfEnemy',value:100_000,enemyName:'Giest Talok, Paliden of Iserak'},     bonus:{attack:50}, bondHours:13 },
  { id:'BA004', name:'Arena Sovereign',   flavor:'Kill 500,000 each of all three Arena Champions',  tier:'diamond', requirement:{type:'beyondArenaComplete',value:500_000},                                         bonus:{attack:300, goldMult:0.35}, bondHours:13 },

  // ── THE VOID (VD001–VD002) ────────────────────────────────────────
  { id:'VD001', name:'Void Witness',  flavor:'Defeat Tarvokna, the Void Lord, at least once',   tier:'diamond', requirement:{type:'killsOfEnemy',value:1,    enemyName:'Tarvokna, the Void Lord'}, bonus:{defense:60, xpMult:0.25}, bondHours:19 },
  { id:'VD002', name:'Void Sovereign',flavor:'Kill Tarvokna, the Void Lord, 50,000 times',       tier:'diamond', requirement:{type:'killsOfEnemy',value:50_000,enemyName:'Tarvokna, the Void Lord'}, bonus:{attack:80, xpMult:0.40}, bondHours:19 },

  // ── SKY FORTRESS LEVEL (SF001–SF008) ─────────────────────────────
  { id:'SF001', name:'Fortress Unlocked',    flavor:'Raise your Sky Fortress to level 1',       tier:'bronze',   requirement:{type:'skyFortressLevel',value:1},   bonus:{defense:20,  maxHp:100} },
  { id:'SF002', name:'Rising Ramparts',      flavor:'Raise your Sky Fortress to level 5',       tier:'bronze',   requirement:{type:'skyFortressLevel',value:5},   bonus:{defense:35,  maxHp:200} },
  { id:'SF003', name:'Sky Bastion',          flavor:'Raise your Sky Fortress to level 10',      tier:'silver',   requirement:{type:'skyFortressLevel',value:10},  bonus:{defense:60,  maxHp:400} },
  { id:'SF004', name:'Fortified Horizon',    flavor:'Raise your Sky Fortress to level 25',      tier:'silver',   requirement:{type:'skyFortressLevel',value:25},  bonus:{defense:90,  maxHp:700, attack:25} },
  { id:'SF005', name:'High Tower Lord',      flavor:'Raise your Sky Fortress to level 50',      tier:'gold',     requirement:{type:'skyFortressLevel',value:50},  bonus:{defense:120, maxHp:1100, attack:50} },
  { id:'SF006', name:'Sky Sovereign',        flavor:'Raise your Sky Fortress to level 75',      tier:'gold',     requirement:{type:'skyFortressLevel',value:75},  bonus:{defense:165, maxHp:1600, attack:75} },
  { id:'SF007', name:'Fortress Eternal',     flavor:'Raise your Sky Fortress to level 100',     tier:'platinum', requirement:{type:'skyFortressLevel',value:100}, bonus:{defense:220, maxHp:2200, attack:110, goldMult:0.05} },
  { id:'SF008', name:'Keeper of the Skies',  flavor:'Raise your Sky Fortress to level 150',     tier:'diamond',  requirement:{type:'skyFortressLevel',value:150}, bonus:{defense:300, maxHp:3000, attack:160, xpMult:0.08} },

  // ── FOUNDATION STONES BOUGHT (FS001–FS006) ───────────────────────
  { id:'FS001', name:'Layer of Stone',       flavor:'Purchase 10 Foundation Stones',            tier:'bronze',   requirement:{type:'foundationStonesBought',value:10},   bonus:{defense:15,  maxHp:60} },
  { id:'FS002', name:'Foundation Builder',   flavor:'Purchase 50 Foundation Stones',            tier:'bronze',   requirement:{type:'foundationStonesBought',value:50},   bonus:{defense:30,  maxHp:120} },
  { id:'FS003', name:'Mason of the Sky',     flavor:'Purchase 150 Foundation Stones',           tier:'silver',   requirement:{type:'foundationStonesBought',value:150},  bonus:{defense:60,  maxHp:280, attack:15} },
  { id:'FS004', name:'Grand Mason',          flavor:'Purchase 500 Foundation Stones',           tier:'silver',   requirement:{type:'foundationStonesBought',value:500},  bonus:{defense:100, maxHp:550, attack:40} },
  { id:'FS005', name:'Master Builder',       flavor:'Purchase 1,000 Foundation Stones',         tier:'gold',     requirement:{type:'foundationStonesBought',value:1_000},bonus:{defense:160, maxHp:900, attack:80} },
  { id:'FS006', name:'Architect of the Sky', flavor:'Purchase 2,500 Foundation Stones',         tier:'platinum', requirement:{type:'foundationStonesBought',value:2_500},bonus:{defense:250, maxHp:1500, attack:140, goldMult:0.04} },

  // ── MEADOW NODE LEVELS (MD001–MD008) — all four nodes ────────────
  { id:'MD001', name:'Meadow Explorer',      flavor:'Raise all four gathering nodes to level 2',  tier:'bronze',   requirement:{type:'meadowNodeLevel',value:2},  bonus:{agility:2, maxHp:80} },
  { id:'MD002', name:'Gatherer of the Green',flavor:'Raise all four gathering nodes to level 5',  tier:'bronze',   requirement:{type:'meadowNodeLevel',value:5},  bonus:{agility:3, maxHp:160} },
  { id:'MD003', name:'Balanced Forager',     flavor:'Raise all four gathering nodes to level 10', tier:'silver',   requirement:{type:'meadowNodeLevel',value:10}, bonus:{agility:4, maxHp:300} },
  { id:'MD004', name:'Meadow Keeper',        flavor:'Raise all four gathering nodes to level 15', tier:'silver',   requirement:{type:'meadowNodeLevel',value:15}, bonus:{agility:5, maxHp:450, defense:15} },
  { id:'MD005', name:'Resource Master',      flavor:'Raise all four gathering nodes to level 20', tier:'gold',     requirement:{type:'meadowNodeLevel',value:20}, bonus:{agility:7, maxHp:700, defense:30} },
  { id:'MD006', name:"Nature's Warden",      flavor:'Raise all four gathering nodes to level 30', tier:'gold',     requirement:{type:'meadowNodeLevel',value:30}, bonus:{agility:9, maxHp:1000, defense:50, xpMult:0.04} },
  { id:'MD007', name:'Eternal Harvester',    flavor:'Raise all four gathering nodes to level 50', tier:'platinum', requirement:{type:'meadowNodeLevel',value:50}, bonus:{agility:12, maxHp:1500, defense:80, xpMult:0.07} },
  { id:'MD008', name:'Meadow Sovereign',     flavor:'Raise all four gathering nodes to level 75', tier:'diamond',  requirement:{type:'meadowNodeLevel',value:75}, bonus:{agility:18, maxHp:2500, defense:150, xpMult:0.12} },

  // ── GATHERING BOND (GB001–GB006) — +1 base resource per gather tick per bonded title ───
  { id:'GB001', name:'Sprout',             flavor:'Raise all gathering types to level 10',  tier:'bronze',   requirement:{type:'meadowNodeLevel',value:10},  bonus:{gatherYieldBonus:1}, bondHours:24  },
  { id:'GB002', name:'Root-Bound',         flavor:'Raise all gathering types to level 25',  tier:'silver',   requirement:{type:'meadowNodeLevel',value:25},  bonus:{gatherYieldBonus:1}, bondHours:48  },
  { id:'GB003', name:'Grove Tender',       flavor:'Raise all gathering types to level 50',  tier:'gold',     requirement:{type:'meadowNodeLevel',value:50},  bonus:{gatherYieldBonus:1}, bondHours:96  },
  { id:'GB004', name:'Ancient Grove',      flavor:'Raise all gathering types to level 75',  tier:'gold',     requirement:{type:'meadowNodeLevel',value:75},  bonus:{gatherYieldBonus:1}, bondHours:168 },
  { id:'GB005', name:'Earthbound',         flavor:'Raise all gathering types to level 100', tier:'platinum', requirement:{type:'meadowNodeLevel',value:100}, bonus:{gatherYieldBonus:1}, bondHours:240 },
  { id:'GB006', name:'One With the Earth', flavor:'Raise all gathering types to level 500', tier:'diamond',  requirement:{type:'meadowNodeLevel',value:500}, bonus:{gatherYieldBonus:1}, bondHours:480 },

  // ── GOLD ON HAND — EXTENDED (GD007–GD010) ────────────────────────
  { id:'GD007', name:'Merchant Prince',     flavor:'Hold 5,000,000 gold at once',               tier:'platinum', requirement:{type:'gold',value:5_000_000},   bonus:{goldMult:0.22, attack:120} },
  { id:'GD008', name:'Gold Deity',          flavor:'Hold 10,000,000 gold at once',              tier:'diamond',  requirement:{type:'gold',value:10_000_000},  bonus:{goldMult:0.28, attack:200} },
  { id:'GD009', name:'Vault Emperor',       flavor:'Hold 50,000,000 gold at once',              tier:'diamond',  requirement:{type:'gold',value:50_000_000},  bonus:{goldMult:0.36, attack:300, maxHp:800} },
  { id:'GD010', name:'Infinite Coffers',    flavor:'Hold 100,000,000 gold at once',             tier:'diamond',  requirement:{type:'gold',value:100_000_000}, bonus:{goldMult:0.45, attack:450, maxHp:1500} },

  // ── PIT WAVES — EXTENDED (PT007–PT010) ───────────────────────────
  { id:'PT007', name:'Pit Sovereign',       flavor:'Reach Pit wave 750',                        tier:'diamond',  requirement:{type:'pitBestWave',value:750},  bonus:{defense:300, attack:280, maxHp:1800} },
  { id:'PT008', name:'Eternal Pit Dweller', flavor:'Reach Pit wave 1,000',                      tier:'diamond',  requirement:{type:'pitBestWave',value:1_000},bonus:{defense:350, attack:330, maxHp:2200, xpMult:0.08} },
  { id:'PT009', name:'Pit Transcendent',    flavor:'Reach Pit wave 1,500',                      tier:'diamond',  requirement:{type:'pitBestWave',value:1_500},bonus:{defense:440, attack:420, maxHp:3000, goldMult:0.08} },
  { id:'PT010', name:'Pit Omnipotent',      flavor:'Reach Pit wave 2,000',                      tier:'diamond',  requirement:{type:'pitBestWave',value:2_000},bonus:{defense:550, attack:530, maxHp:4500, critChance:0.010} },

  // ── MASTERY MARKS — EXTENDED (MM007–MM009) ───────────────────────
  { id:'MM007', name:'Mastery Overlord',    flavor:'Earn 75 mastery marks',                     tier:'diamond',  requirement:{type:'masteryMarks',value:75},  bonus:{critChance:0.050, attack:400, maxHp:1800} },
  { id:'MM008', name:'Mastery Sovereign',   flavor:'Earn 100 mastery marks',                    tier:'diamond',  requirement:{type:'masteryMarks',value:100}, bonus:{critChance:0.060, attack:500, maxHp:2200} },
  { id:'MM009', name:'Eternal Mastery God', flavor:'Earn 150 mastery marks',                    tier:'diamond',  requirement:{type:'masteryMarks',value:150}, bonus:{critChance:0.080, attack:650, maxHp:3000, goldMult:0.05} },

  // ── WEAPON TIER — EXTENDED (WP007–WP009) ─────────────────────────
  { id:'WP007', name:'Godlike Blade',       flavor:'Reach weapon tier 150',                     tier:'diamond',  requirement:{type:'weaponTier',value:150}, bonus:{attack:450, critChance:0.014} },
  { id:'WP008', name:'Celestial Arsenal',   flavor:'Reach weapon tier 200',                     tier:'diamond',  requirement:{type:'weaponTier',value:200}, bonus:{attack:600, critChance:0.018} },
  { id:'WP009', name:'Omniblade',           flavor:'Reach weapon tier 250',                     tier:'diamond',  requirement:{type:'weaponTier',value:250}, bonus:{attack:850, critChance:0.025, goldMult:0.04} },

  // ── ARMOR TIER — EXTENDED (AR007–AR009) ──────────────────────────
  { id:'AR007', name:'Godlike Ward',        flavor:'Reach armor tier 150',                      tier:'diamond',  requirement:{type:'armorTier',value:150}, bonus:{defense:450, maxHp:1500} },
  { id:'AR008', name:'Celestial Bastion',   flavor:'Reach armor tier 200',                      tier:'diamond',  requirement:{type:'armorTier',value:200}, bonus:{defense:600, maxHp:2200} },
  { id:'AR009', name:'Omni-Armor',          flavor:'Reach armor tier 250',                      tier:'diamond',  requirement:{type:'armorTier',value:250}, bonus:{defense:850, maxHp:3500, dodge:0.010} },

  // ── ACCESSORY TIER — EXTENDED (AC006–AC008) ──────────────────────
  { id:'AC006', name:'Sacred Relic',        flavor:'Reach accessory tier 150',                  tier:'diamond',  requirement:{type:'accessoryTier',value:150}, bonus:{maxHp:4000, defense:30} },
  { id:'AC007', name:'Mythic Talisman',     flavor:'Reach accessory tier 200',                  tier:'diamond',  requirement:{type:'accessoryTier',value:200}, bonus:{maxHp:5500, defense:50, attack:40} },
  { id:'AC008', name:'Eternal Relic',       flavor:'Reach accessory tier 250',                  tier:'diamond',  requirement:{type:'accessoryTier',value:250}, bonus:{maxHp:8000, defense:80, attack:80} },

  // ── SOULS — EXTENDED (SL007–SL008) ───────────────────────────────
  { id:'SL007', name:'Soul Devourer',       flavor:'Collect 10,000 souls',                      tier:'diamond',  requirement:{type:'souls',value:10_000}, bonus:{attack:400, maxHp:1000, xpMult:0.08} },
  { id:'SL008', name:'Soul Omnipotent',     flavor:'Collect 25,000 souls',                      tier:'diamond',  requirement:{type:'souls',value:25_000}, bonus:{attack:600, maxHp:1600, xpMult:0.12} },

  // ── RARITY KILLS — EXTENDED (RK008–RK009) ────────────────────────
  { id:'RK008', name:'Supreme Hunter',      flavor:'Slay 25,000 rare+ enemies',                 tier:'diamond',  requirement:{type:'rarityKills',value:25_000}, bonus:{attack:300, maxHp:800, defense:30} },
  { id:'RK009', name:'Mythic Destroyer',    flavor:'Slay 50,000 rare+ enemies',                 tier:'diamond',  requirement:{type:'rarityKills',value:50_000}, bonus:{attack:450, maxHp:1400, defense:50, critChance:0.010} },
];

// ── Helpers ─────────────────────────────────────────────────────

export function checkTitleRequirement(req: TitleRequirement, state: GameState): boolean {
  switch (req.type) {
    case 'totalKills':    return state.player.totalKills >= req.value;
    case 'level':         return state.player.level >= req.value;
    case 'maxZone':       return state.maxZoneReached >= req.value;
    case 'timePlayed':    return (state.totalTimePlayed ?? 0) >= req.value;
    case 'deaths':        return (state.totalDeaths ?? 0) >= req.value;
    case 'souls':         return (state.souls ?? 0) >= req.value;
    case 'pitBestWave':   return (state.pitBestWave ?? 0) >= req.value;
    case 'weaponTier':    return state.player.equipment.weaponTier >= req.value;
    case 'armorTier':     return state.player.equipment.armorTier >= req.value;
    case 'accessoryTier': return state.player.equipment.accessoryTier >= req.value;
    case 'gold':          return state.player.gold >= req.value;
    case 'killsOfEnemy':  return (state.enemyKillCounts?.[req.enemyName ?? ''] ?? 0) >= req.value;
    case 'beyondArenaComplete': {
      const counts = state.enemyKillCounts ?? {};
      return (counts['Furjo Renki'] ?? 0) >= req.value
          && (counts['Gojentaka'] ?? 0) >= req.value
          && (counts['Giest Talok, Paliden of Iserak'] ?? 0) >= req.value;
    }
    case 'masteryMarks': {
      let total = 0;
      for (const k of Object.values(state.enemyKillCounts ?? {})) {
        total += Math.floor((k as number) / 50_000);
      }
      return total >= req.value;
    }
    case 'rarityKills': {
      let total = 0;
      for (const byTier of Object.values(state.rarityKillCounts ?? {})) {
        for (const count of Object.values(byTier as Record<number, number>)) {
          total += count;
        }
      }
      return total >= req.value;
    }
    case 'skyFortressLevel':       return (state.skyFortressLevel ?? 0) >= req.value;
    case 'foundationStonesBought': return (state.foundationStonesBought ?? 0) >= req.value;
    case 'meadowNodeLevel': {
      const n = state.meadowNodeLevel ?? { forest: 1, mountain: 1, quarry: 1, fishing: 1 };
      return Math.min(n.forest, n.mountain, n.quarry, n.fishing) >= req.value;
    }
    case 'craftingLevel':
      return (state.player.craftingLevel ?? 1) >= req.value;
    case 'craftedItemsTotal': {
      const total = (state.craftedBag ?? []).reduce((s, b) => s + (b.qty ?? 1), 0);
      return total >= req.value;
    }
    default: return false;
  }
}

export function getNewlyEarnedTitles(state: GameState, alreadyEarned: string[]): Title[] {
  const earned = new Set(alreadyEarned);
  return TITLES.filter(t => !earned.has(t.id) && checkTitleRequirement(t.requirement, state));
}

export function getTotalTitleBonuses(earnedIds: string[]): TitleBonus {
  const s = new Set(earnedIds);
  const result: TitleBonus = {};
  for (const t of TITLES) {
    if (!s.has(t.id)) continue;
    const b = t.bonus;
    if (b.attack)     result.attack     = (result.attack     ?? 0) + b.attack     * 3;
    if (b.defense)    result.defense    = (result.defense    ?? 0) + b.defense    * 3;
    if (b.maxHp)      result.maxHp      = (result.maxHp      ?? 0) + b.maxHp      * 3;
    if (b.critChance) result.critChance = (result.critChance ?? 0) + b.critChance * 3;
    if (b.critDamage) result.critDamage = (result.critDamage ?? 0) + b.critDamage * 3;
    if (b.dodge)      result.dodge      = (result.dodge      ?? 0) + b.dodge      * 3;
    if (b.goldMult)   result.goldMult   = (result.goldMult   ?? 0) + b.goldMult   * 3;
    if (b.xpMult)     result.xpMult     = (result.xpMult     ?? 0) + b.xpMult     * 3;
    if (b.agility)            result.agility            = (result.agility            ?? 0) + b.agility            * 3;
    if (b.gatherXpBonus)      result.gatherXpBonus      = (result.gatherXpBonus      ?? 0) + b.gatherXpBonus      * 3;
    // gatherYieldBonus is flat (+1 per title) — never tripled
    if (b.gatherYieldBonus)   result.gatherYieldBonus   = (result.gatherYieldBonus   ?? 0) + b.gatherYieldBonus;
  }
  return result;
}

/** Score a bonus and map to bond hours (10–400h). Stronger bonuses take longer to bond. */
export function getBondHours(bonus: TitleBonus): number {
  let score = 0;
  score += (bonus.attack     ?? 0) * 2;
  score += (bonus.defense    ?? 0) * 2;
  score += (bonus.maxHp      ?? 0) * 0.01;
  score += (bonus.critChance ?? 0) * 500;
  score += (bonus.critDamage ?? 0) * 100;
  score += (bonus.dodge      ?? 0) * 800;
  score += (bonus.goldMult   ?? 0) * 300;
  score += (bonus.xpMult     ?? 0) * 300;
  score += (bonus.agility            ?? 0) * 2;
  score += (bonus.gatherXpBonus      ?? 0) * 50;
  score += (bonus.gatherYieldBonus   ?? 0) * 40;
  const pct = Math.min(1, score / 80);
  return Math.round((24 + pct * 976) * 0.16);
}

export const TIER_COLORS: Record<TitleTier, { text: string; bg: string; border: string; glow: string }> = {
  bronze:   { text:'text-amber-600',   bg:'bg-amber-900/30',   border:'border-amber-700/50',   glow:'rgba(180,83,9,0.4)' },
  silver:   { text:'text-slate-300',   bg:'bg-slate-700/40',   border:'border-slate-400/50',   glow:'rgba(148,163,184,0.4)' },
  gold:     { text:'text-yellow-400',  bg:'bg-yellow-900/30',  border:'border-yellow-500/50',  glow:'rgba(234,179,8,0.5)' },
  platinum: { text:'text-cyan-300',    bg:'bg-cyan-900/30',    border:'border-cyan-400/50',    glow:'rgba(34,211,238,0.5)' },
  diamond:  { text:'text-violet-300',  bg:'bg-violet-900/30',  border:'border-violet-400/50',  glow:'rgba(167,139,250,0.6)' },
};

export const TIER_LABEL: Record<TitleTier, string> = {
  bronze:'Bronze', silver:'Silver', gold:'Gold', platinum:'Platinum', diamond:'Diamond'
};

// ── Special display fonts (≈30% of all titles) ──────────────────
// Font name matches the Google Fonts family name exactly.
export const TITLE_FONTS: Record<string, string> = {
  // Creepster — horror/death/soul
  DT001:'Creepster', DT002:'Creepster', DT003:'Creepster', DT004:'Creepster',
  DT005:'Creepster', DT006:'Creepster', DT007:'Creepster', DT008:'Creepster',
  VD001:'Creepster', VD002:'Creepster',
  SL006:'Creepster', SL007:'Creepster', SL008:'Creepster',

  // Metal Mania — destruction / mass-kill milestones
  TK012:'Metal Mania', TK013:'Metal Mania', TK014:'Metal Mania',
  TK015:'Metal Mania', TK016:'Metal Mania', TK017:'Metal Mania',
  TK018:'Metal Mania', TK019:'Metal Mania', TK020:'Metal Mania',

  // Cinzel Decorative — classical epic / legendary rank
  LV011:'Cinzel Decorative', LV012:'Cinzel Decorative', LV013:'Cinzel Decorative',
  LV014:'Cinzel Decorative', LV015:'Cinzel Decorative',
  ZN009:'Cinzel Decorative', ZN010:'Cinzel Decorative',
  WP008:'Cinzel Decorative', WP009:'Cinzel Decorative',
  AR008:'Cinzel Decorative', AR009:'Cinzel Decorative',

  // UnifrakturMaguntia — medieval blackletter / mastery + arena
  BA001:'UnifrakturMaguntia', BA002:'UnifrakturMaguntia',
  BA003:'UnifrakturMaguntia', BA004:'UnifrakturMaguntia',
  MM001:'UnifrakturMaguntia', MM002:'UnifrakturMaguntia', MM003:'UnifrakturMaguntia',
  MM004:'UnifrakturMaguntia', MM005:'UnifrakturMaguntia', MM006:'UnifrakturMaguntia',
  MM007:'UnifrakturMaguntia', MM008:'UnifrakturMaguntia', MM009:'UnifrakturMaguntia',

  // Pirata One — nautical / sunken ruins zone
  E069:'Pirata One', E070:'Pirata One', E071:'Pirata One', E072:'Pirata One',
  E073:'Pirata One', E074:'Pirata One', E075:'Pirata One', E076:'Pirata One',

  // Press Start 2P — retro pixel / pit combat
  PT004:'Press Start 2P', PT005:'Press Start 2P', PT006:'Press Start 2P',
  PT007:'Press Start 2P', PT008:'Press Start 2P', PT009:'Press Start 2P',
  PT010:'Press Start 2P',

  // Rye — frontier/western / rarity hunter
  RK001:'Rye', RK002:'Rye', RK003:'Rye', RK004:'Rye', RK005:'Rye',
  RK006:'Rye', RK007:'Rye', RK008:'Rye', RK009:'Rye',

  // Special Elite — worn typewriter / time-played veterans
  TM004:'Special Elite', TM005:'Special Elite', TM006:'Special Elite',
  TM007:'Special Elite', TM008:'Special Elite', TM009:'Special Elite',
  TM010:'Special Elite',

  // Audiowide — sci-fi tech / gold economy + sky fortress
  GD007:'Audiowide', GD008:'Audiowide', GD009:'Audiowide', GD010:'Audiowide',
  SF006:'Audiowide', SF007:'Audiowide', SF008:'Audiowide',
};

// Per-font size tweak so every font reads cleanly at the display size
export const TITLE_FONT_SIZES: Record<string, string> = {
  'Press Start 2P':      '0.48rem',
  'UnifrakturMaguntia':  '1.05rem',
  'Metal Mania':         '0.82rem',
  'Cinzel Decorative':   '0.78rem',
  'Creepster':           '1.0rem',
  'Rye':                 '0.85rem',
  'Pirata One':          '0.9rem',
  'Special Elite':       '0.88rem',
  'Audiowide':           '0.72rem',
};
