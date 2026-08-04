import type { ZoneData, EnemyStats, EnemyCategory } from './types';

/* ── Zones ────────────────────────────────────────────────────────── */
export const ZONES: ZoneData[] = [
  { id:  0, name: 'Dark Woods',            difficulty: 'Novice',         desc: 'Goblins and wolves stalk the shadowed trees',          killsToAdvance:    1000, bgGradient: '', borderColor: 'border-emerald-700' },
  { id:  1, name: 'Dark Cave',             difficulty: 'Apprentice',     desc: 'Bats swarm the pitch-black tunnels below',             killsToAdvance:    2000, bgGradient: '', borderColor: 'border-stone-600' },
  { id:  2, name: 'Graveyard',             difficulty: 'Veteran',        desc: 'The undead rise beneath a pale crescent moon',         killsToAdvance:    3000, bgGradient: '', borderColor: 'border-violet-700' },
  { id:  3, name: 'Haunted Castle',        difficulty: 'Sinister',       desc: 'Cursed spirits haunt the crumbling battlements',       killsToAdvance:    4000, bgGradient: '', borderColor: 'border-purple-600' },
  { id:  4, name: 'Demon Realm',           difficulty: 'Nightmare',      desc: 'A hellish plane crawling with demonic horrors',         killsToAdvance:    6000, bgGradient: '', borderColor: 'border-red-700' },
  { id:  5, name: 'Frozen Tundra',         difficulty: 'Perilous',       desc: 'Blizzards rage across a desolate frozen waste',        killsToAdvance:    8000, bgGradient: '', borderColor: 'border-cyan-700' },
  { id:  6, name: 'Volcanic Crater',       difficulty: 'Infernal',       desc: 'Magma beasts lurk amid rivers of molten rock',         killsToAdvance:   10000, bgGradient: '', borderColor: 'border-orange-700' },
  { id:  7, name: 'Sunken Ruins',          difficulty: 'Treacherous',    desc: 'Ancient halls swallowed by the deep ocean',            killsToAdvance:   15000, bgGradient: '', borderColor: 'border-blue-700' },
  { id:  8, name: 'Cursed Swamp',          difficulty: 'Blighted',       desc: 'Toxic fumes and plague creatures haunt the mire',      killsToAdvance:   20000, bgGradient: '', borderColor: 'border-lime-700' },
  { id:  9, name: 'Shadow Realm',          difficulty: 'Obscure',        desc: 'Reality bends in this lightless void of shadows',      killsToAdvance:   25000, bgGradient: '', borderColor: 'border-slate-600' },
  { id: 10, name: 'Crystal Cavern',        difficulty: 'Prismatic',      desc: 'Glowing crystals hide deadly prismatic guardians',     killsToAdvance:   30000, bgGradient: '', borderColor: 'border-teal-600' },
  { id: 11, name: 'Sky Fortress',          difficulty: 'Aerial',         desc: 'A floating citadel defended by storm warriors',        killsToAdvance:   35000, bgGradient: '', borderColor: 'border-sky-600' },
  { id: 12, name: 'Meadow',                difficulty: 'Pastoral',       desc: 'Peaceful beauty concealing ancient corrupted foes',    killsToAdvance:   40000, bgGradient: '', borderColor: 'border-green-600' },
  { id: 13, name: "Dragon's Lair",         difficulty: 'Draconic',       desc: 'Draconic horrors guard their scorched domain',         killsToAdvance:   45000, bgGradient: '', borderColor: 'border-rose-700' },
  { id: 14, name: 'Abyssal Depths',        difficulty: 'Abyssal',        desc: 'Crushing darkness and eldritch things below',          killsToAdvance:   50000, bgGradient: '', borderColor: 'border-indigo-800' },
  { id: 15, name: 'Plague Wastes',         difficulty: 'Pestilent',      desc: 'A rotting land consumed by endless pestilence',        killsToAdvance:   55000, bgGradient: '', borderColor: 'border-green-800' },
  { id: 16, name: 'Ancient Temple',        difficulty: 'Sacred',         desc: 'Forgotten rites guard this divine forbidden vault',    killsToAdvance:   60000, bgGradient: '', borderColor: 'border-yellow-700' },
  { id: 17, name: 'Void Rift',             difficulty: 'Dimensional',    desc: 'A tear in space spilling entities from beyond',        killsToAdvance:   65000, bgGradient: '', borderColor: 'border-purple-800' },
  { id: 18, name: 'Celestial Spire',       difficulty: 'Transcendent',   desc: 'Heavenly spires defended by fallen celestials',        killsToAdvance:   70000, bgGradient: '', borderColor: 'border-amber-500' },
  { id: 19, name: 'Chaos Realm',           difficulty: 'Chaotic',        desc: 'Pure entropy incarnate — nothing holds its form',      killsToAdvance:   75000, bgGradient: '', borderColor: 'border-fuchsia-700' },
  { id: 20, name: 'Infernal Core',         difficulty: 'Catastrophic',   desc: 'The burning heart of a dying world',                  killsToAdvance:   80000, bgGradient: '', borderColor: 'border-red-900' },
  { id: 21, name: 'Astral Wastes',         difficulty: 'Ethereal',       desc: 'Ghostly planes drifting between life and death',       killsToAdvance:   85000, bgGradient: '', borderColor: 'border-violet-500' },
  { id: 22, name: 'Blood Ocean',           difficulty: 'Crimson',        desc: 'Endless crimson seas teeming with ancient horrors',    killsToAdvance:   90000, bgGradient: '', borderColor: 'border-red-800' },
  { id: 23, name: 'Forsaken Nexus',        difficulty: 'Forsaken',       desc: 'A shattered hub of abandoned realities',              killsToAdvance:   95000, bgGradient: '', borderColor: 'border-cyan-600' },
  { id: 24, name: 'Iron Kingdom',          difficulty: 'Iron',           desc: 'An empire of iron ruled by war-forged titans',        killsToAdvance:  100000, bgGradient: '', borderColor: 'border-gray-500' },
  { id: 25, name: 'Burning Purgatory',     difficulty: 'Purgatorial',    desc: 'Souls trapped forever in scorching limbo',            killsToAdvance:  105000, bgGradient: '', borderColor: 'border-orange-800' },
  { id: 26, name: 'Eternal Frost',         difficulty: 'Ancient',        desc: 'Timeless ice imprisons colossal sleeping monsters',   killsToAdvance:  110000, bgGradient: '', borderColor: 'border-blue-400' },
  { id: 27, name: 'Ghost Realm',           difficulty: 'Spectral',       desc: 'A pale mirror world where the dead still wander',     killsToAdvance:  115000, bgGradient: '', borderColor: 'border-slate-400' },
  { id: 28, name: 'Necropolis',            difficulty: 'Deathbound',     desc: 'A vast city of the dead ruled by lich lords',         killsToAdvance:  120000, bgGradient: '', borderColor: 'border-stone-700' },
  { id: 29, name: 'Lava Throne',           difficulty: 'Volcanic',       desc: 'A molten fortress at the core of a dead volcano',     killsToAdvance:  125000, bgGradient: '', borderColor: 'border-orange-900' },
  { id: 30, name: 'Storm Citadel',         difficulty: 'Tempestuous',    desc: 'Eternal lightning crowns this sky-piercing fortress', killsToAdvance:  130000, bgGradient: '', borderColor: 'border-sky-500' },
  { id: 31, name: 'Jungle Ruins',          difficulty: 'Primal',         desc: 'Overgrown temples hiding primal predators',           killsToAdvance:  135000, bgGradient: '', borderColor: 'border-green-600' },
  { id: 32, name: 'Kingdom of Dread',      difficulty: 'Dreadful',       desc: 'A fallen realm where fear itself walks the land',     killsToAdvance:  140000, bgGradient: '', borderColor: 'border-red-900' },
  { id: 33, name: 'Shattered World',       difficulty: 'Fractured',      desc: 'A broken reality drifting in pieces through space',   killsToAdvance:  145000, bgGradient: '', borderColor: 'border-fuchsia-600' },
  { id: 34, name: 'Twilight Abyss',        difficulty: 'Twilight',       desc: 'Where light and darkness wage an eternal war',        killsToAdvance:  150000, bgGradient: '', borderColor: 'border-purple-400' },
  { id: 35, name: 'Underworld Gate',       difficulty: 'Hellbound',      desc: 'The threshold between the living world and hell',     killsToAdvance:  155000, bgGradient: '', borderColor: 'border-yellow-600' },
  { id: 36, name: 'Volcanic Empire',       difficulty: 'Imperial',       desc: 'A fiery empire built on conquest and flame',          killsToAdvance:  160000, bgGradient: '', borderColor: 'border-orange-600' },
  { id: 37, name: 'Warp Rift',             difficulty: 'Warped',         desc: 'Space-time tears open releasing dimensional beasts',  killsToAdvance:  165000, bgGradient: '', borderColor: 'border-pink-600' },
  { id: 38, name: "Titan's Throne",        difficulty: 'Titanic',        desc: 'The seat of power of the last surviving titans',      killsToAdvance:  170000, bgGradient: '', borderColor: 'border-amber-700' },
  { id: 39, name: "God's Domain",          difficulty: 'Divine',         desc: 'A sacred realm where gods once walked the earth',     killsToAdvance:  175000, bgGradient: '', borderColor: 'border-yellow-400' },
  { id: 40, name: 'Omega Wasteland',       difficulty: 'Omega',          desc: 'The end of all things — a universe in ruins',        killsToAdvance:  180000, bgGradient: '', borderColor: 'border-violet-900' },
  { id: 41, name: 'Soul Forges',           difficulty: 'Soulbound',      desc: 'Souls hammered into weapons by dark artificers',      killsToAdvance:  185000, bgGradient: '', borderColor: 'border-amber-600' },
  { id: 42, name: "Demon Emperor's Keep",  difficulty: 'Emperial',       desc: 'The impenetrable fortress of the Demon Emperor',      killsToAdvance:  190000, bgGradient: '', borderColor: 'border-red-700' },
  { id: 43, name: "Void Emperor's Domain", difficulty: 'Voidbound',      desc: 'A kingdom of nothingness ruled by its dark lord',     killsToAdvance:  195000, bgGradient: '', borderColor: 'border-purple-900' },
  { id: 44, name: 'Dimension Break',       difficulty: 'Shattering',     desc: 'Every dimension shatters into one catastrophic plane', killsToAdvance:  200000, bgGradient: '', borderColor: 'border-teal-500' },
  { id: 45, name: "Eternity's End",        difficulty: 'Eternal',        desc: 'Time itself unravels at the edge of forever',        killsToAdvance:  205000, bgGradient: '', borderColor: 'border-blue-300' },
  { id: 46, name: 'Absolute Void',         difficulty: 'Absolute',       desc: 'Pure void — existence itself ceases here',           killsToAdvance:  210000, bgGradient: '', borderColor: 'border-violet-950' },
  { id: 47, name: "Creation's Edge",       difficulty: 'Primordial',     desc: 'The boundary where reality was first born',          killsToAdvance:  215000, bgGradient: '', borderColor: 'border-yellow-300' },
  { id: 48, name: 'Final Abyss',           difficulty: 'Ultimate',       desc: 'The last darkness before oblivion claims all',       killsToAdvance:  220000, bgGradient: '', borderColor: 'border-indigo-900' },
  { id: 49, name: 'The Singularity',       difficulty: 'Singular',       desc: 'One point containing all power in the universe',     killsToAdvance:  225000, bgGradient: '', borderColor: 'border-white' },
  { id: 50, name: 'Origin of All',         difficulty: 'Omnipotent',     desc: 'The source of all creation — and all destruction',   killsToAdvance: Infinity, bgGradient: '', borderColor: 'border-red-950' },
];

/* ── Enemy templates ─────────────────────────────────────────────── */
interface EnemyTemplate {
  name: string; emoji: string; category: EnemyCategory; baseLevel: number; levelVariance: number;
  isBoss?: boolean;
}

export const ZONE_ENEMIES: Record<number, EnemyTemplate[]> = {
  0: [ // Dark Woods (lv 1–6) — all goblin & wolf variants; bosses handled separately
    { name: 'Goblin Scout',    emoji: '👺', category: 'humanoid', baseLevel: 1, levelVariance: 1 },
    { name: 'Goblin',          emoji: '👺', category: 'humanoid', baseLevel: 1, levelVariance: 2 },
    { name: 'Forest Wolf',     emoji: '🐺', category: 'beast',    baseLevel: 1, levelVariance: 2 },
    { name: 'Crazed Goblin',   emoji: '👺', category: 'humanoid', baseLevel: 2, levelVariance: 1 },
    { name: 'Goblin Miner',    emoji: '👺', category: 'humanoid', baseLevel: 2, levelVariance: 1 },
    { name: 'Rabid Wolf',      emoji: '🐺', category: 'beast',    baseLevel: 2, levelVariance: 1 },
    { name: 'Rabid Goblin',    emoji: '👺', category: 'humanoid', baseLevel: 2, levelVariance: 1 },
    { name: 'Lone Wolf',       emoji: '🐺', category: 'beast',    baseLevel: 2, levelVariance: 2 },
    { name: 'Goblin Rogue',    emoji: '👺', category: 'humanoid', baseLevel: 3, levelVariance: 1 },
    { name: 'Goblin Thief',    emoji: '👺', category: 'humanoid', baseLevel: 3, levelVariance: 1 },
    { name: 'Angry Wolf',      emoji: '🐺', category: 'beast',    baseLevel: 3, levelVariance: 1 },
    { name: 'Goblin Hunter',   emoji: '👺', category: 'humanoid', baseLevel: 3, levelVariance: 2 },
    { name: 'Goblin Warrior',  emoji: '👺', category: 'humanoid', baseLevel: 4, levelVariance: 1 },
    { name: 'Amber Wolf',      emoji: '🐺', category: 'beast',    baseLevel: 4, levelVariance: 1 },
    { name: 'Goblin Zerker',   emoji: '👺', category: 'humanoid', baseLevel: 4, levelVariance: 2 },
    { name: 'Mystical Wolf',   emoji: '🐺', category: 'beast',    baseLevel: 4, levelVariance: 1 },
    { name: 'Mystical Wolf Pair', emoji: '🐺', category: 'beast',    baseLevel: 5, levelVariance: 1 },
    { name: 'Goblin Elder',       emoji: '👺', category: 'humanoid', baseLevel: 5, levelVariance: 1 },
    { name: 'Fiery Wolf',         emoji: '🐺', category: 'beast',    baseLevel: 5, levelVariance: 1 },
    { name: 'Dire Wolf',          emoji: '🐺', category: 'beast',    baseLevel: 5, levelVariance: 2 },
    { name: 'Ravaging Wolf Pack', emoji: '🐺', category: 'beast',    baseLevel: 6, levelVariance: 1 },
    { name: 'Dark Goblin',        emoji: '👺', category: 'humanoid', baseLevel: 4, levelVariance: 2 },
    { name: 'Goblin Warg Rider',  emoji: '👺', category: 'humanoid', baseLevel: 5, levelVariance: 1 },
    { name: 'Goblin Wolf Tamer',  emoji: '👺', category: 'humanoid', baseLevel: 4, levelVariance: 1 },
  ],
  1: [ // Dark Cave (bat-themed, lv 5–14)
    { name: 'Bat Swarm',          emoji: '🦇', category: 'beast',  baseLevel:  5, levelVariance: 2 },
    { name: 'Cave Bat',           emoji: '🦇', category: 'beast',  baseLevel:  5, levelVariance: 2 },
    { name: 'Chubby Bat',         emoji: '🦇', category: 'beast',  baseLevel:  6, levelVariance: 1 },
    { name: 'Fox Bat',            emoji: '🦇', category: 'beast',  baseLevel:  7, levelVariance: 2 },
    { name: 'Dark Bat',           emoji: '🦇', category: 'beast',  baseLevel:  7, levelVariance: 1 },
    { name: 'Giant Bat',          emoji: '🦇', category: 'beast',  baseLevel:  8, levelVariance: 2 },
    { name: 'Crimson Bat',        emoji: '🦇', category: 'beast',  baseLevel:  9, levelVariance: 2 },
    { name: 'Zombie Bat',         emoji: '🦇', category: 'undead', baseLevel: 10, levelVariance: 2 },
    { name: 'Frenzied Bat Swarm', emoji: '🦇', category: 'beast',  baseLevel: 11, levelVariance: 2 },
    { name: 'Were-Bat',           emoji: '🦇', category: 'beast',  baseLevel: 12, levelVariance: 2 },
    { name: 'Vampire Bat',        emoji: '🦇', category: 'undead', baseLevel: 13, levelVariance: 1 },
    // Goblin invaders — T6 Epic, T7 Legendary
    { name: 'Goblin Champion',    emoji: '👺', category: 'humanoid', baseLevel:  8, levelVariance: 1 },
    { name: 'Goblin Hexer',       emoji: '👺', category: 'humanoid', baseLevel: 10, levelVariance: 1 },
    { name: 'Goblin Warlord',     emoji: '👺', category: 'humanoid', baseLevel: 12, levelVariance: 1 },
    { name: 'Goblin Shaman',      emoji: '👺', category: 'humanoid', baseLevel: 14, levelVariance: 1 },
  ],
  2: [ // Graveyard (lv 12–22)
    { name: 'Skeleton',           emoji: '💀', category: 'undead', baseLevel: 12, levelVariance: 2 },
    { name: 'Cursed Soldier',     emoji: '💀', category: 'undead', baseLevel: 12, levelVariance: 2 },
    { name: 'Skeleton Archer',    emoji: '🏹', category: 'undead', baseLevel: 13, levelVariance: 2 },
    { name: 'Crawler',            emoji: '🕷️', category: 'beast',  baseLevel: 13, levelVariance: 2 },
    { name: 'Shadow Thief',       emoji: '🌑', category: 'undead', baseLevel: 14, levelVariance: 2 },
    { name: 'Bone Treant',        emoji: '🌳', category: 'undead', baseLevel: 14, levelVariance: 2 },
    { name: 'Courtyard Gargoyle', emoji: '🗿', category: 'beast',  baseLevel: 15, levelVariance: 2 },
    { name: 'Shadow Wrath',       emoji: '👻', category: 'undead', baseLevel: 16, levelVariance: 2 },
    { name: 'Demonic Gargoyle',   emoji: '😈', category: 'beast',  baseLevel: 17, levelVariance: 2 },
    { name: 'Lesser Reaper',      emoji: '☠️', category: 'undead', baseLevel: 18, levelVariance: 2 },
    { name: 'Crimson Reaper',     emoji: '🩸', category: 'undead', baseLevel: 19, levelVariance: 2 },
    { name: 'Necro Reaper',       emoji: '🧙', category: 'undead', baseLevel: 20, levelVariance: 2 },
    // Goblin scavengers — T8 Ancient
    { name: 'Goblin Blood Knight', emoji: '👺', category: 'humanoid', baseLevel: 17, levelVariance: 2 },
    { name: 'Goblin Siege Master', emoji: '👺', category: 'humanoid', baseLevel: 20, levelVariance: 2 },
  ],
  3: [ // Haunted Castle (lv 22–36)
    { name: 'Summoner',             emoji: '🔮', category: 'humanoid', baseLevel: 22, levelVariance: 2 },
    { name: 'Dark Magi',            emoji: '🧙', category: 'humanoid', baseLevel: 24, levelVariance: 2 },
    { name: 'Stone Knight',         emoji: '🛡️', category: 'humanoid', baseLevel: 25, levelVariance: 2 },
    { name: 'Fire Summoner',        emoji: '🔥', category: 'humanoid', baseLevel: 26, levelVariance: 2 },
    { name: 'Water Knight',         emoji: '💧', category: 'humanoid', baseLevel: 27, levelVariance: 2 },
    { name: 'Light Summoner',       emoji: '✨', category: 'humanoid', baseLevel: 28, levelVariance: 2 },
    { name: 'Dark Magic Sorceress', emoji: '🌑', category: 'humanoid', baseLevel: 29, levelVariance: 2 },
    { name: 'Rune Magi',            emoji: '🔮', category: 'humanoid', baseLevel: 30, levelVariance: 2 },
    { name: 'Dragon Knight',        emoji: '🐉', category: 'humanoid', baseLevel: 32, levelVariance: 3 },
    { name: 'Rune Knight Lord',     emoji: '⚔️', category: 'humanoid', baseLevel: 34, levelVariance: 2 },
  ],
  4: [ // Demon Realm (lv 22–36)
    { name: 'Fire Imp',         emoji: '😈', category: 'demon',    baseLevel: 22, levelVariance: 3 },
    { name: 'Hellhound',        emoji: '🐕', category: 'demon',    baseLevel: 24, levelVariance: 3 },
    { name: 'Shadow Fiend',     emoji: '👿', category: 'demon',    baseLevel: 25, levelVariance: 3 },
    { name: 'Lava Golem',       emoji: '🌋', category: 'demon',    baseLevel: 26, levelVariance: 3 },
    { name: 'Succubus',         emoji: '🌹', category: 'demon',    baseLevel: 27, levelVariance: 3 },
    { name: 'Chaos Spawn',      emoji: '🔮', category: 'demon',    baseLevel: 28, levelVariance: 3 },
    { name: 'Infernal Drake',   emoji: '🐉', category: 'demon',    baseLevel: 29, levelVariance: 3 },
    { name: 'Flame Warden',     emoji: '🔥', category: 'demon',    baseLevel: 30, levelVariance: 3 },
    { name: 'Hell Wyvern',      emoji: '🐉', category: 'demon',    baseLevel: 32, levelVariance: 3 },
    { name: 'Pit Fiend',        emoji: '👹', category: 'demon',    baseLevel: 34, levelVariance: 3 },
    { name: 'Demon Lord',       emoji: '👹', category: 'demon',    baseLevel: 36, levelVariance: 3 },
  ],
  5: [ // Frozen Tundra (lv 36–52)
    { name: 'Frost Wolf',       emoji: '🐺', category: 'beast',    baseLevel: 36, levelVariance: 3 },
    { name: 'Ice Sprite',       emoji: '❄️', category: 'beast',    baseLevel: 38, levelVariance: 3 },
    { name: 'Snow Troll',       emoji: '🧌', category: 'humanoid', baseLevel: 39, levelVariance: 3 },
    { name: 'Frost Giant',      emoji: '🏔️', category: 'humanoid', baseLevel: 40, levelVariance: 4 },
    { name: 'Blizzard Imp',     emoji: '🌨️', category: 'demon',    baseLevel: 41, levelVariance: 3 },
    { name: 'Frozen Golem',     emoji: '🗿', category: 'beast',    baseLevel: 42, levelVariance: 3 },
    { name: 'Glacial Drake',    emoji: '🐲', category: 'beast',    baseLevel: 44, levelVariance: 4 },
    { name: 'Wendigo',          emoji: '👹', category: 'humanoid', baseLevel: 46, levelVariance: 4 },
    { name: 'Ice Lich',         emoji: '🧊', category: 'undead',   baseLevel: 48, levelVariance: 3 },
    { name: 'Permafrost Wyrm',  emoji: '🐍', category: 'beast',    baseLevel: 50, levelVariance: 4 },
    { name: 'Yeti',             emoji: '🦣', category: 'beast',    baseLevel: 51, levelVariance: 3 },
    { name: 'Polar Revenant',   emoji: '💀', category: 'undead',   baseLevel: 52, levelVariance: 4 },
    // Goblin raiders — T11 Celestial
    { name: 'Shadow Goblin',    emoji: '👺', category: 'humanoid', baseLevel: 40, levelVariance: 3 },
    { name: 'Dark Goblin Seer', emoji: '👺', category: 'humanoid', baseLevel: 47, levelVariance: 3 },
    // Demon stragglers — T8 Ancient
    { name: 'Hell Archon',      emoji: '😈', category: 'demon',    baseLevel: 43, levelVariance: 3 },
    { name: 'Soul Harvester',   emoji: '👿', category: 'demon',    baseLevel: 49, levelVariance: 3 },
  ],
  6: [ // Volcanic Crater (lv 52–72)
    { name: 'Magma Crab',       emoji: '🦀', category: 'beast',    baseLevel: 52, levelVariance: 4 },
    { name: 'Ember Imp',        emoji: '😈', category: 'demon',    baseLevel: 54, levelVariance: 4 },
    { name: 'Lava Serpent',     emoji: '🐍', category: 'beast',    baseLevel: 56, levelVariance: 4 },
    { name: 'Flame Drake',      emoji: '🔥', category: 'beast',    baseLevel: 58, levelVariance: 4 },
    { name: 'Molten Golem',     emoji: '🌋', category: 'beast',    baseLevel: 59, levelVariance: 4 },
    { name: 'Fire Elemental',   emoji: '🔥', category: 'demon',    baseLevel: 61, levelVariance: 4 },
    { name: 'Inferno Hawk',     emoji: '🦅', category: 'beast',    baseLevel: 62, levelVariance: 4 },
    { name: 'Volcanic Hydra',   emoji: '🐉', category: 'beast',    baseLevel: 64, levelVariance: 5 },
    { name: 'Ash Wraith',       emoji: '👻', category: 'undead',   baseLevel: 66, levelVariance: 4 },
    { name: 'Magma Titan',      emoji: '🌋', category: 'beast',    baseLevel: 68, levelVariance: 5 },
    { name: 'Cinder Fiend',     emoji: '👿', category: 'demon',    baseLevel: 70, levelVariance: 4 },
    // Goblin cultists — T12 Divine
    { name: 'Void Goblin',         emoji: '👺', category: 'humanoid', baseLevel: 57, levelVariance: 4 },
    { name: 'Cursed Goblin Lord',  emoji: '👺', category: 'humanoid', baseLevel: 65, levelVariance: 4 },
    // Demon raiders — T9 Mythic
    { name: 'Demon Overlord',      emoji: '👹', category: 'demon',    baseLevel: 57, levelVariance: 4 },
    { name: 'Void Demon',          emoji: '😈', category: 'demon',    baseLevel: 66, levelVariance: 4 },
  ],
  7: [ // Sunken Ruins (lv 72–94)
    { name: 'Sea Serpent',      emoji: '🐍', category: 'beast',    baseLevel: 72, levelVariance: 4 },
    { name: 'Drowned Sailor',   emoji: '💀', category: 'undead',   baseLevel: 74, levelVariance: 4 },
    { name: 'Coral Golem',      emoji: '🪸', category: 'beast',    baseLevel: 75, levelVariance: 5 },
    { name: 'Kraken Spawn',     emoji: '🐙', category: 'beast',    baseLevel: 77, levelVariance: 5 },
    { name: 'Saltwater Witch',  emoji: '🧙', category: 'humanoid', baseLevel: 79, levelVariance: 5 },
    { name: 'Deep One',         emoji: '🦑', category: 'beast',    baseLevel: 81, levelVariance: 5 },
    { name: 'Ruins Guardian',   emoji: '🗿', category: 'beast',    baseLevel: 83, levelVariance: 5 },
    { name: 'Abyssal Eel',      emoji: '🐠', category: 'beast',    baseLevel: 85, levelVariance: 5 },
    { name: 'Tide Wraith',      emoji: '🌊', category: 'undead',   baseLevel: 88, levelVariance: 5 },
    { name: 'Ancient Leviathan',emoji: '🐋', category: 'beast',    baseLevel: 90, levelVariance: 5 },
    { name: 'Sunken Lich',      emoji: '🧙', category: 'undead',   baseLevel: 93, levelVariance: 4 },
    // Goblin warlords — T13 Ethereal
    { name: 'Chaos Goblin',       emoji: '👺', category: 'humanoid', baseLevel: 77, levelVariance: 4 },
    { name: 'Goblin Rift Walker',  emoji: '👺', category: 'humanoid', baseLevel: 87, levelVariance: 4 },
  ],
  8: [ // Cursed Swamp (lv 94–122)
    { name: 'Bog Witch',        emoji: '🧙', category: 'humanoid', baseLevel:  94, levelVariance: 5 },
    { name: 'Swamp Troll',      emoji: '🧌', category: 'humanoid', baseLevel:  97, levelVariance: 5 },
    { name: 'Plague Rat',       emoji: '🐀', category: 'beast',    baseLevel:  99, levelVariance: 5 },
    { name: 'Venom Hydra',      emoji: '🐍', category: 'beast',    baseLevel: 101, levelVariance: 5 },
    { name: 'Cursed Mage',      emoji: '🧙', category: 'humanoid', baseLevel: 103, levelVariance: 5 },
    { name: 'Pestilent Zombie', emoji: '🧟', category: 'undead',   baseLevel: 106, levelVariance: 5 },
    { name: 'Marsh Wraith',     emoji: '👻', category: 'undead',   baseLevel: 108, levelVariance: 5 },
    { name: 'Fetid Giant',      emoji: '🧌', category: 'humanoid', baseLevel: 111, levelVariance: 6 },
    { name: 'Blighted Drake',   emoji: '🐉', category: 'beast',    baseLevel: 114, levelVariance: 6 },
    { name: 'Swamp Hag',        emoji: '🧙', category: 'humanoid', baseLevel: 117, levelVariance: 6 },
    { name: 'Mire Leviathan',   emoji: '🐋', category: 'beast',    baseLevel: 120, levelVariance: 6 },
    // Goblin plague-bearers — T14 Astral
    { name: 'Plague Goblin Titan', emoji: '👺', category: 'humanoid', baseLevel:  99, levelVariance: 5 },
    { name: 'Goblin Dreadlord',    emoji: '👺', category: 'humanoid', baseLevel: 114, levelVariance: 5 },
    // Demon warlord — T10 Transcendent
    { name: 'Infernal King',       emoji: '👹', category: 'demon',    baseLevel: 104, levelVariance: 5 },
  ],
  9: [ // Shadow Realm (lv 122–158)
    { name: 'Shadow Walker',    emoji: '🌑', category: 'demon',    baseLevel: 122, levelVariance: 6 },
    { name: 'Nightmare Shade',  emoji: '👁️', category: 'demon',    baseLevel: 126, levelVariance: 6 },
    { name: 'Dark Specter',     emoji: '👻', category: 'undead',   baseLevel: 129, levelVariance: 6 },
    { name: 'Void Stalker',     emoji: '🌑', category: 'demon',    baseLevel: 132, levelVariance: 7 },
    { name: 'Soul Eater',       emoji: '👁️', category: 'demon',    baseLevel: 136, levelVariance: 7 },
    { name: 'Eclipse Golem',    emoji: '🗿', category: 'demon',    baseLevel: 139, levelVariance: 7 },
    { name: 'Night Terror',     emoji: '😱', category: 'demon',    baseLevel: 142, levelVariance: 7 },
    { name: 'Shadow Tyrant',    emoji: '👿', category: 'demon',    baseLevel: 146, levelVariance: 7 },
    { name: 'Oblivion Fiend',   emoji: '👹', category: 'demon',    baseLevel: 150, levelVariance: 7 },
    { name: 'Umbra Dragon',     emoji: '🐉', category: 'demon',    baseLevel: 154, levelVariance: 7 },
    { name: 'Shade Colossus',   emoji: '🌑', category: 'demon',    baseLevel: 157, levelVariance: 6 },
    { name: 'Dark God-Spawn',      emoji: '👹', category: 'demon',    baseLevel: 158, levelVariance: 6 },
    // Goblin shadow warriors — T15 Void
    { name: 'Ancient Goblin Warlord', emoji: '👺', category: 'humanoid', baseLevel: 127, levelVariance: 6 },
    { name: 'Goblin Harbinger',    emoji: '👺', category: 'humanoid', baseLevel: 144, levelVariance: 6 },
    // Eclipse Golem variants — T6 Epic, T7 Legendary
    { name: 'Dusk Golem',          emoji: '🗿', category: 'demon',    baseLevel: 143, levelVariance: 6 },
    { name: 'Void Eclipse Golem',  emoji: '🗿', category: 'demon',    baseLevel: 152, levelVariance: 6 },
  ],
  10: [ // Crystal Cavern (lv 158–200)
    { name: 'Crystal Scorpion', emoji: '🦂', category: 'beast',    baseLevel: 158, levelVariance: 7 },
    { name: 'Prism Drake',      emoji: '🐲', category: 'beast',    baseLevel: 162, levelVariance: 7 },
    { name: 'Gem Golem',        emoji: '💎', category: 'beast',    baseLevel: 166, levelVariance: 7 },
    { name: 'Shard Wraith',     emoji: '💎', category: 'undead',   baseLevel: 169, levelVariance: 7 },
    { name: 'Sapphire Basilisk',emoji: '🦎', category: 'beast',    baseLevel: 173, levelVariance: 8 },
    { name: 'Crystal Lich',     emoji: '🧙', category: 'undead',   baseLevel: 177, levelVariance: 8 },
    { name: 'Coral Golem',      emoji: '🪸', category: 'beast',    baseLevel: 180, levelVariance: 8 },
    { name: 'Amethyst Elemental',emoji:'💜', category: 'beast',    baseLevel: 184, levelVariance: 8 },
    { name: 'Diamond Titan',    emoji: '💎', category: 'beast',    baseLevel: 188, levelVariance: 8 },
    { name: 'Quartz Dragon',    emoji: '🐉', category: 'beast',    baseLevel: 194, levelVariance: 8 },
    { name: 'Ruby Colossus',        emoji: '🔴', category: 'beast',    baseLevel: 199, levelVariance: 7 },
    // Goblin gem-hunters — T16 Shadow
    { name: 'Eclipse Goblin',       emoji: '👺', category: 'humanoid', baseLevel: 163, levelVariance: 7 },
    { name: 'Goblin Soul Reaper',   emoji: '👺', category: 'humanoid', baseLevel: 180, levelVariance: 7 },
    // Eclipse Golem variants — T8 Ancient, T9 Mythic
    { name: 'Shadow Eclipse Golem', emoji: '🗿', category: 'demon',    baseLevel: 163, levelVariance: 7 },
    { name: 'Chaos Eclipse Golem',  emoji: '🗿', category: 'demon',    baseLevel: 182, levelVariance: 7 },
  ],
  11: [ // Sky Fortress (lv 200–248)
    { name: 'Storm Eagle',      emoji: '🦅', category: 'beast',    baseLevel: 200, levelVariance: 8 },
    { name: 'Cloud Sentinel',   emoji: '🛡️', category: 'humanoid', baseLevel: 205, levelVariance: 8 },
    { name: 'Thunder Drake',    emoji: '🐲', category: 'beast',    baseLevel: 210, levelVariance: 9 },
    { name: 'Wind Elemental',   emoji: '🌪️', category: 'beast',    baseLevel: 215, levelVariance: 9 },
    { name: 'Sky Knight',       emoji: '⚔️', category: 'humanoid', baseLevel: 219, levelVariance: 9 },
    { name: 'Lightning Djinn',  emoji: '⚡', category: 'demon',    baseLevel: 223, levelVariance: 9 },
    { name: 'Storm Giant',      emoji: '🏔️', category: 'humanoid', baseLevel: 228, levelVariance: 9 },
    { name: 'Tempest Wyvern',   emoji: '🌪️', category: 'beast',    baseLevel: 233, levelVariance: 9 },
    { name: 'Celestial Golem',  emoji: '🗿', category: 'beast',    baseLevel: 238, levelVariance: 9 },
    { name: 'Gale Titan',       emoji: '💨', category: 'beast',    baseLevel: 243, levelVariance: 9 },
    { name: 'Sky Dragon',           emoji: '🐉', category: 'beast',    baseLevel: 248, levelVariance: 9 },
    // Goblin skyborne raiders — T17 Chaos
    { name: 'Omega Goblin',         emoji: '👺', category: 'humanoid', baseLevel: 210, levelVariance: 8 },
    { name: 'Omega Goblin Warlord', emoji: '👺', category: 'humanoid', baseLevel: 235, levelVariance: 8 },
    // Eclipse Golem variant — T10 Transcendent
    { name: 'Ancient Eclipse Golem',emoji: '🗿', category: 'demon',    baseLevel: 220, levelVariance: 8 },
  ],
  12: [ // Meadow (lv 248–305) — Guardians of the Meadows, one per gathering type
    // Forest Guardians
    { name: 'Forest Sprite',           emoji: '🌿', category: 'beast', baseLevel: 248, levelVariance: 10 },
    { name: 'Forest Warden',           emoji: '🌲', category: 'beast', baseLevel: 259, levelVariance: 10 },
    { name: 'Grove Sentinel',          emoji: '🌳', category: 'beast', baseLevel: 270, levelVariance: 10 },
    { name: 'Ancient Forest Guardian', emoji: '🌲', category: 'beast', baseLevel: 281, levelVariance: 10 },
    // Mountain Guardians
    { name: 'Stone Sprite',            emoji: '🪨', category: 'beast', baseLevel: 251, levelVariance: 10 },
    { name: 'Mountain Warden',         emoji: '⛰️', category: 'beast', baseLevel: 262, levelVariance: 10 },
    { name: 'Peak Sentinel',           emoji: '🏔️', category: 'beast', baseLevel: 273, levelVariance: 10 },
    { name: 'Ancient Mountain Guardian', emoji: '⛰️', category: 'beast', baseLevel: 284, levelVariance: 10 },
    // Quarry Guardians
    { name: 'Pebble Sprite',           emoji: '🪨', category: 'beast', baseLevel: 254, levelVariance: 10 },
    { name: 'Quarry Warden',           emoji: '⚒️', category: 'beast', baseLevel: 265, levelVariance: 10 },
    { name: 'Boulder Sentinel',        emoji: '🗿', category: 'beast', baseLevel: 276, levelVariance: 10 },
    { name: 'Ancient Quarry Guardian', emoji: '🪨', category: 'beast', baseLevel: 287, levelVariance: 10 },
    // Fishing Guardians
    { name: 'River Sprite',            emoji: '🐟', category: 'beast', baseLevel: 257, levelVariance: 10 },
    { name: 'Fishing Warden',          emoji: '🎣', category: 'beast', baseLevel: 268, levelVariance: 10 },
    { name: 'Current Sentinel',        emoji: '🌊', category: 'beast', baseLevel: 279, levelVariance: 10 },
    { name: 'Ancient Fishing Guardian', emoji: '🐟', category: 'beast', baseLevel: 290, levelVariance: 10 },
    // Zone capstones
    { name: 'Meadow Colossus',         emoji: '🌾', category: 'beast', baseLevel: 298, levelVariance: 10 },
    { name: 'Ancient Meadow Keeper',   emoji: '🌿', category: 'beast', baseLevel: 305, levelVariance:  9 },
  ],
  13: [ // Dragon's Lair (lv 305–370)
    { name: 'Whelpling',        emoji: '🐲', category: 'beast',    baseLevel: 305, levelVariance: 10 },
    { name: 'Dragonkin',        emoji: '🐲', category: 'humanoid', baseLevel: 313, levelVariance: 10 },
    { name: 'Drake Guard',      emoji: '🐉', category: 'beast',    baseLevel: 320, levelVariance: 10 },
    { name: 'Fire Drake',       emoji: '🔥', category: 'beast',    baseLevel: 328, levelVariance: 10 },
    { name: 'Frost Drake',      emoji: '❄️', category: 'beast',    baseLevel: 334, levelVariance: 10 },
    { name: 'Acid Drake',       emoji: '☠️', category: 'beast',    baseLevel: 340, levelVariance: 11 },
    { name: 'Chaos Drake',      emoji: '🔮', category: 'beast',    baseLevel: 346, levelVariance: 11 },
    { name: 'Dragon Cultist',   emoji: '🧙', category: 'humanoid', baseLevel: 352, levelVariance: 11 },
    { name: 'Dragon Champion',  emoji: '🛡️', category: 'humanoid', baseLevel: 358, levelVariance: 11 },
    { name: 'Ancient Drake',    emoji: '🐉', category: 'beast',    baseLevel: 364, levelVariance: 11 },
    { name: 'Elder Dragon',     emoji: '🐉', category: 'beast',    baseLevel: 370, levelVariance: 11 },
    // Goblin god-slayer — T18 Omega
    { name: 'Goblin God-Slayer', emoji: '👺', category: 'humanoid', baseLevel: 320, levelVariance: 10 },
  ],
  14: [ // Abyssal Depths (lv 370–440)
    { name: 'Abyssal Crab',     emoji: '🦀', category: 'beast',    baseLevel: 370, levelVariance: 11 },
    { name: 'Deep Horror',      emoji: '🦑', category: 'beast',    baseLevel: 381, levelVariance: 11 },
    { name: 'Leviathan Spawn',  emoji: '🌊', category: 'beast',    baseLevel: 390, levelVariance: 11 },
    { name: 'Void Kraken',      emoji: '🐙', category: 'beast',    baseLevel: 398, levelVariance: 12 },
    { name: 'Abyssal Specter',  emoji: '👻', category: 'undead',   baseLevel: 406, levelVariance: 12 },
    { name: 'Titan Cephalopod', emoji: '🦑', category: 'beast',    baseLevel: 413, levelVariance: 12 },
    { name: 'Depth Fiend',      emoji: '👿', category: 'demon',    baseLevel: 420, levelVariance: 12 },
    { name: 'Abyss Walker',     emoji: '🌑', category: 'demon',    baseLevel: 427, levelVariance: 12 },
    { name: 'Void Titan',       emoji: '👹', category: 'demon',    baseLevel: 434, levelVariance: 12 },
    { name: 'Abyssal Dragon',   emoji: '🐉', category: 'demon',    baseLevel: 440, levelVariance: 12 },
  ],
  15: [ // Plague Wastes (lv 440–525)
    { name: 'Plague Zombie',    emoji: '🧟', category: 'undead',   baseLevel: 440, levelVariance: 12 },
    { name: 'Pestilent Fiend',  emoji: '👿', category: 'demon',    baseLevel: 450, levelVariance: 12 },
    { name: 'Blighted Golem',   emoji: '🗿', category: 'beast',    baseLevel: 460, levelVariance: 12 },
    { name: 'Vile Witch',       emoji: '🧙', category: 'humanoid', baseLevel: 468, levelVariance: 12 },
    { name: 'Corrupted Drake',  emoji: '🐉', category: 'beast',    baseLevel: 476, levelVariance: 13 },
    { name: 'Plague Bearer',    emoji: '😷', category: 'humanoid', baseLevel: 484, levelVariance: 13 },
    { name: 'Necrotic Horror',  emoji: '💀', category: 'undead',   baseLevel: 492, levelVariance: 13 },
    { name: 'Contagion Spawn',  emoji: '☠️', category: 'demon',    baseLevel: 500, levelVariance: 13 },
    { name: 'Pestilence Rider', emoji: '🐴', category: 'humanoid', baseLevel: 510, levelVariance: 13 },
    { name: 'Plague Titan',     emoji: '🧟', category: 'undead',   baseLevel: 518, levelVariance: 13 },
    { name: 'Corruption God',   emoji: '👹', category: 'demon',    baseLevel: 525, levelVariance: 12 },
  ],
  16: [ // Ancient Temple (lv 525–620)
    { name: 'Temple Guardian',  emoji: '🗿', category: 'beast',    baseLevel: 525, levelVariance: 13 },
    { name: 'Cursed Monk',      emoji: '🧘', category: 'humanoid', baseLevel: 536, levelVariance: 13 },
    { name: 'Stone Serpent',    emoji: '🐍', category: 'beast',    baseLevel: 547, levelVariance: 13 },
    { name: 'Sacred Golem',     emoji: '🗿', category: 'beast',    baseLevel: 557, levelVariance: 13 },
    { name: 'Ruin Specter',     emoji: '👻', category: 'undead',   baseLevel: 566, levelVariance: 14 },
    { name: 'Fallen Priest',    emoji: '🧙', category: 'humanoid', baseLevel: 575, levelVariance: 14 },
    { name: 'Ancient Warden',   emoji: '⚔️', category: 'humanoid', baseLevel: 584, levelVariance: 14 },
    { name: 'Divine Gargoyle',  emoji: '🦇', category: 'beast',    baseLevel: 593, levelVariance: 14 },
    { name: 'Temple Titan',     emoji: '🗿', category: 'beast',    baseLevel: 602, levelVariance: 14 },
    { name: 'Temple Dragon',    emoji: '🐉', category: 'beast',    baseLevel: 611, levelVariance: 14 },
    { name: 'Arch-Priest',      emoji: '🧙', category: 'humanoid', baseLevel: 618, levelVariance: 13 },
    { name: 'Temple God',       emoji: '🌟', category: 'humanoid', baseLevel: 620, levelVariance: 13 },
  ],
  17: [ // Void Rift (lv 620–720)
    { name: 'Void Sprite',       emoji: '🌑', category: 'demon',   baseLevel: 620, levelVariance: 14 },
    { name: 'Rift Stalker',      emoji: '👁️', category: 'demon',   baseLevel: 632, levelVariance: 14 },
    { name: 'Entropy Golem',     emoji: '🗿', category: 'demon',   baseLevel: 643, levelVariance: 14 },
    { name: 'Dimensional Fiend', emoji: '🔮', category: 'demon',   baseLevel: 654, levelVariance: 15 },
    { name: 'Void Reaper',       emoji: '💀', category: 'demon',   baseLevel: 664, levelVariance: 15 },
    { name: 'Null Fiend',        emoji: '👿', category: 'demon',   baseLevel: 674, levelVariance: 15 },
    { name: 'Reality Shredder',  emoji: '🔮', category: 'demon',   baseLevel: 683, levelVariance: 15 },
    { name: 'Rift Dragon',       emoji: '🐉', category: 'demon',   baseLevel: 693, levelVariance: 15 },
    { name: 'Void Colossus',     emoji: '👹', category: 'demon',   baseLevel: 703, levelVariance: 15 },
    { name: 'Oblivion Drake',    emoji: '🐉', category: 'demon',   baseLevel: 713, levelVariance: 15 },
    { name: 'Null God',              emoji: '👹', category: 'demon',    baseLevel: 720, levelVariance: 14 },
    // Goblin cosmic invader — T19 Cosmic
    { name: 'Cosmic Goblin',         emoji: '👺', category: 'humanoid', baseLevel: 635, levelVariance: 13 },
    // Demon elites — T11 Celestial
    { name: 'Chaos Demon',           emoji: '👿', category: 'demon',    baseLevel: 633, levelVariance: 13 },
    { name: 'Demon War God',         emoji: '👹', category: 'demon',    baseLevel: 655, levelVariance: 13 },
    // Eclipse Golem — T11 Celestial
    { name: 'Astral Eclipse Golem',  emoji: '🗿', category: 'demon',    baseLevel: 640, levelVariance: 13 },
  ],
  18: [ // Celestial Spire (lv 720–830)
    { name: 'Fallen Angel',      emoji: '👼', category: 'humanoid', baseLevel: 720, levelVariance: 15 },
    { name: 'Seraph Guard',      emoji: '🌟', category: 'humanoid', baseLevel: 732, levelVariance: 15 },
    { name: 'Star Serpent',      emoji: '⭐', category: 'beast',    baseLevel: 744, levelVariance: 15 },
    { name: 'Cosmic Wraith',     emoji: '💫', category: 'undead',   baseLevel: 756, levelVariance: 15 },
    { name: 'Holy Tyrant',       emoji: '🌟', category: 'humanoid', baseLevel: 766, levelVariance: 15 },
    { name: 'Astral Horror',     emoji: '👁️', category: 'demon',    baseLevel: 776, levelVariance: 15 },
    { name: 'Nebula Fiend',      emoji: '🌌', category: 'demon',    baseLevel: 786, levelVariance: 16 },
    { name: 'Solar Drake',       emoji: '☀️', category: 'beast',    baseLevel: 796, levelVariance: 16 },
    { name: 'Celestial Dragon',  emoji: '🐉', category: 'beast',    baseLevel: 807, levelVariance: 16 },
    { name: 'Empyrean Titan',    emoji: '🌟', category: 'humanoid', baseLevel: 818, levelVariance: 16 },
    { name: 'Celestial God',         emoji: '✨', category: 'humanoid', baseLevel: 828, levelVariance: 15 },
    // Eclipse Golem — T12 Divine
    { name: 'Celestial Eclipse Golem', emoji: '🗿', category: 'demon',  baseLevel: 739, levelVariance: 14 },
  ],
  19: [ // Chaos Realm (lv 830–960)
    { name: 'Chaos Sprite',      emoji: '🔮', category: 'demon',    baseLevel: 830, levelVariance: 16 },
    { name: 'Anarchy Golem',     emoji: '🗿', category: 'demon',    baseLevel: 843, levelVariance: 16 },
    { name: 'Discord Fiend',     emoji: '👿', category: 'demon',    baseLevel: 856, levelVariance: 16 },
    { name: 'Pandemonium Drake', emoji: '🐉', category: 'demon',    baseLevel: 868, levelVariance: 16 },
    { name: 'Entropy Wraith',    emoji: '👻', category: 'demon',    baseLevel: 880, levelVariance: 17 },
    { name: 'Chaos Knight',      emoji: '⚔️', category: 'demon',    baseLevel: 892, levelVariance: 17 },
    { name: 'Bedlam Titan',      emoji: '👹', category: 'demon',    baseLevel: 905, levelVariance: 17 },
    { name: 'Maelstrom Hydra',   emoji: '🐉', category: 'demon',    baseLevel: 918, levelVariance: 17 },
    { name: 'Chaos Dragon',      emoji: '🐉', category: 'demon',    baseLevel: 932, levelVariance: 17 },
    { name: 'Primordial Horror', emoji: '👹', category: 'demon',    baseLevel: 948, levelVariance: 17 },
    { name: 'Chaos God',             emoji: '🔮', category: 'demon',    baseLevel: 960, levelVariance: 16 },
    // Goblin apocalyptic warrior — T20 Apocalyptic
    { name: 'Apocalyptic Goblin',    emoji: '👺', category: 'humanoid', baseLevel: 845, levelVariance: 15 },
    // Demon lords — T12 Divine, T13 Ethereal
    { name: 'Shadow Demon Lord',     emoji: '👿', category: 'demon',    baseLevel: 843, levelVariance: 15 },
    { name: 'Abyssal Demon',         emoji: '👹', category: 'demon',    baseLevel: 868, levelVariance: 15 },
    { name: 'Rift Demon',            emoji: '😈', category: 'demon',    baseLevel: 893, levelVariance: 15 },
    { name: 'Ancient Demon Warlord', emoji: '👹', category: 'demon',    baseLevel: 930, levelVariance: 16 },
    // Eclipse Golem — T13 Ethereal
    { name: 'Divine Eclipse Golem',  emoji: '🗿', category: 'demon',    baseLevel: 855, levelVariance: 15 },
  ],
  20: [ // Infernal Core (lv 960–1200)
    { name: 'Core Imp',          emoji: '😈', category: 'demon',    baseLevel:  960, levelVariance: 18 },
    { name: 'Hellfire Golem',    emoji: '🔥', category: 'demon',    baseLevel:  980, levelVariance: 18 },
    { name: 'Infernal Stalker',  emoji: '👿', category: 'demon',    baseLevel: 1000, levelVariance: 18 },
    { name: 'Brimstone Serpent', emoji: '🐍', category: 'demon',    baseLevel: 1020, levelVariance: 18 },
    { name: 'Soul Furnace',      emoji: '🔥', category: 'demon',    baseLevel: 1040, levelVariance: 18 },
    { name: 'Eternal Fiend',     emoji: '👹', category: 'demon',    baseLevel: 1060, levelVariance: 20 },
    { name: 'Inferno Drake',     emoji: '🐉', category: 'demon',    baseLevel: 1080, levelVariance: 20 },
    { name: 'Core Titan',        emoji: '🌋', category: 'demon',    baseLevel: 1100, levelVariance: 20 },
    { name: 'Hell Sovereign',    emoji: '👿', category: 'demon',    baseLevel: 1130, levelVariance: 20 },
    { name: 'Infernal God',      emoji: '👹', category: 'demon',    baseLevel: 1160, levelVariance: 22 },
    { name: 'Absolute Evil',         emoji: '😈', category: 'demon',    baseLevel: 1200, levelVariance: 24 },
    // Demon sovereigns — T14 Astral, T15 Void
    { name: 'Cosmic Demon',          emoji: '👿', category: 'demon',    baseLevel:  974, levelVariance: 18 },
    { name: 'Astral Demon Lord',     emoji: '👹', category: 'demon',    baseLevel: 1040, levelVariance: 20 },
    { name: 'Void Demon Sovereign',  emoji: '😈', category: 'demon',    baseLevel: 1100, levelVariance: 22 },
    // Eclipse Golem — T14 Astral
    { name: 'Ethereal Eclipse Golem',emoji: '🗿', category: 'demon',    baseLevel:  975, levelVariance: 18 },
  ],
  21: [ // Astral Wastes (lv 1200–1500)
    { name: 'Astral Wisp',       emoji: '✨', category: 'demon',    baseLevel: 1200, levelVariance: 25 },
    { name: 'Void Specter',      emoji: '👁️', category: 'undead',   baseLevel: 1240, levelVariance: 25 },
    { name: 'Star Phantom',      emoji: '💫', category: 'undead',   baseLevel: 1270, levelVariance: 25 },
    { name: 'Astral Drake',      emoji: '🐉', category: 'beast',    baseLevel: 1300, levelVariance: 30 },
    { name: 'Cosmic Horror',     emoji: '🌌', category: 'demon',    baseLevel: 1330, levelVariance: 30 },
    { name: 'Nebula Wraith',     emoji: '💜', category: 'undead',   baseLevel: 1360, levelVariance: 30 },
    { name: 'Solar Fiend',       emoji: '☀️', category: 'demon',    baseLevel: 1390, levelVariance: 30 },
    { name: 'Astral Titan',      emoji: '🌠', category: 'demon',    baseLevel: 1430, levelVariance: 35 },
    { name: 'Cosmic God-Spawn',  emoji: '🔮', category: 'demon',    baseLevel: 1470, levelVariance: 35 },
  ],
  22: [ // Blood Ocean (lv 1500–1850)
    { name: 'Blood Shark',       emoji: '🦈', category: 'beast',    baseLevel: 1500, levelVariance: 30 },
    { name: 'Crimson Leviathan', emoji: '🌊', category: 'beast',    baseLevel: 1545, levelVariance: 30 },
    { name: 'Blood Wraith',      emoji: '🩸', category: 'undead',   baseLevel: 1585, levelVariance: 30 },
    { name: 'Scarlet Hydra',     emoji: '🐉', category: 'beast',    baseLevel: 1625, levelVariance: 35 },
    { name: 'Blood Titan',       emoji: '👹', category: 'demon',    baseLevel: 1665, levelVariance: 35 },
    { name: 'Crimson Drake',     emoji: '🐲', category: 'beast',    baseLevel: 1705, levelVariance: 35 },
    { name: 'Sanguine Horror',   emoji: '😱', category: 'demon',    baseLevel: 1745, levelVariance: 35 },
    { name: 'Blood God',         emoji: '🩸', category: 'demon',    baseLevel: 1790, levelVariance: 40 },
  ],
  23: [ // Forsaken Nexus (lv 1850–2300)
    { name: 'Nexus Specter',     emoji: '🌀', category: 'demon',    baseLevel: 1850, levelVariance: 35 },
    { name: 'Forsaken Golem',    emoji: '🗿', category: 'beast',    baseLevel: 1910, levelVariance: 40 },
    { name: 'Rift Phantom',      emoji: '👁️', category: 'undead',   baseLevel: 1965, levelVariance: 40 },
    { name: 'Nexus Drake',       emoji: '🐉', category: 'beast',    baseLevel: 2020, levelVariance: 40 },
    { name: 'Forsaken Titan',    emoji: '👹', category: 'demon',    baseLevel: 2075, levelVariance: 45 },
    { name: 'Void Nexus',        emoji: '🌑', category: 'demon',    baseLevel: 2130, levelVariance: 45 },
    { name: 'Nexus Sovereign',   emoji: '🔮', category: 'demon',    baseLevel: 2200, levelVariance: 50 },
    { name: 'Nexus God',         emoji: '💫', category: 'demon',    baseLevel: 2260, levelVariance: 50 },
  ],
  24: [ // Iron Kingdom (lv 2300–2800)
    { name: 'Iron Golem',        emoji: '🗿', category: 'beast',    baseLevel: 2300, levelVariance: 45 },
    { name: 'Steel Knight',      emoji: '⚔️', category: 'humanoid', baseLevel: 2370, levelVariance: 45 },
    { name: 'Iron Drake',        emoji: '🐉', category: 'beast',    baseLevel: 2440, levelVariance: 50 },
    { name: 'Iron Warlord',      emoji: '🛡️', category: 'humanoid', baseLevel: 2510, levelVariance: 50 },
    { name: 'Steel Titan',       emoji: '⚙️', category: 'beast',    baseLevel: 2580, levelVariance: 55 },
    { name: 'Iron Emperor',      emoji: '👑', category: 'humanoid', baseLevel: 2650, levelVariance: 55 },
    { name: 'Forged God',        emoji: '🔩', category: 'demon',    baseLevel: 2730, levelVariance: 60 },
  ],
  25: [ // Burning Purgatory (lv 2800–3400)
    { name: 'Purgatory Imp',     emoji: '😈', category: 'demon',    baseLevel: 2800, levelVariance: 55 },
    { name: 'Hellfire Titan',    emoji: '🔥', category: 'demon',    baseLevel: 2880, levelVariance: 60 },
    { name: 'Purgatory Drake',   emoji: '🐉', category: 'demon',    baseLevel: 2965, levelVariance: 60 },
    { name: 'Infernal Sovereign',emoji: '👿', category: 'demon',    baseLevel: 3050, levelVariance: 65 },
    { name: 'Hellsoul Colossus', emoji: '👹', category: 'demon',    baseLevel: 3135, levelVariance: 70 },
    { name: 'Purgatory God',     emoji: '🌋', category: 'demon',    baseLevel: 3220, levelVariance: 70 },
    { name: 'Purgatory Emperor',     emoji: '☠️', category: 'demon',    baseLevel: 3310, levelVariance: 75 },
    // Demon sovereigns — T16 Shadow, T17 Chaos
    { name: 'Shadow Demon Sovereign',emoji: '👿', category: 'demon',    baseLevel: 2840, levelVariance: 55 },
    { name: 'Chaos Demon Emperor',   emoji: '👹', category: 'demon',    baseLevel: 2960, levelVariance: 60 },
    // Eclipse Golem — T15 Void
    { name: 'Void Eclipse Colossus', emoji: '🗿', category: 'demon',    baseLevel: 2820, levelVariance: 55 },
  ],
  26: [ // Eternal Frost (lv 3400–4100)
    { name: 'Frost Revenant',    emoji: '💀', category: 'undead',   baseLevel: 3400, levelVariance: 70 },
    { name: 'Eternal Ice Drake', emoji: '🐲', category: 'beast',    baseLevel: 3490, levelVariance: 75 },
    { name: 'Glacial Sovereign', emoji: '❄️', category: 'beast',    baseLevel: 3585, levelVariance: 80 },
    { name: 'Frost Colossus',    emoji: '🧊', category: 'beast',    baseLevel: 3680, levelVariance: 80 },
    { name: 'Eternal Lich',      emoji: '🧙', category: 'undead',   baseLevel: 3775, levelVariance: 85 },
    { name: 'Ice Emperor',       emoji: '👑', category: 'undead',   baseLevel: 3870, levelVariance: 90 },
    { name: 'Frost God',         emoji: '🏔️', category: 'beast',    baseLevel: 3960, levelVariance: 90 },
  ],
  27: [ // Ghost Realm (lv 4100–4900)
    { name: 'Phantom Sovereign', emoji: '👻', category: 'undead',   baseLevel: 4100, levelVariance:  90 },
    { name: 'Ghost Titan',       emoji: '💀', category: 'undead',   baseLevel: 4210, levelVariance:  95 },
    { name: 'Spirit Emperor',    emoji: '🌑', category: 'undead',   baseLevel: 4320, levelVariance: 100 },
    { name: 'Wraith Colossus',   emoji: '👁️', category: 'undead',   baseLevel: 4430, levelVariance: 100 },
    { name: 'Phantom God',       emoji: '✨', category: 'undead',   baseLevel: 4540, levelVariance: 110 },
    { name: 'Spirit Sovereign',  emoji: '🌀', category: 'undead',   baseLevel: 4650, levelVariance: 110 },
    { name: 'Ghost Emperor',     emoji: '👻', category: 'undead',   baseLevel: 4770, levelVariance: 110 },
  ],
  28: [ // Necropolis (lv 4900–5800)
    { name: 'Archlich Sovereign',emoji: '🧙', category: 'undead',   baseLevel: 4900, levelVariance: 110 },
    { name: 'Death Titan',       emoji: '💀', category: 'undead',   baseLevel: 5020, levelVariance: 120 },
    { name: 'Lich Emperor',      emoji: '☠️', category: 'undead',   baseLevel: 5140, levelVariance: 120 },
    { name: 'Undead Colossus',   emoji: '🧟', category: 'undead',   baseLevel: 5260, levelVariance: 130 },
    { name: 'Death God Titan',   emoji: '💀', category: 'undead',   baseLevel: 5380, levelVariance: 130 },
    { name: 'Necro Sovereign',   emoji: '🌑', category: 'undead',   baseLevel: 5540, levelVariance: 130 },
    { name: 'Death Emperor',     emoji: '👑', category: 'undead',   baseLevel: 5680, levelVariance: 140 },
  ],
  29: [ // Lava Throne (lv 5800–6800)
    { name: 'Lava Sovereign',    emoji: '🌋', category: 'demon',    baseLevel: 5800, levelVariance: 140 },
    { name: 'Magma Emperor',     emoji: '🔥', category: 'demon',    baseLevel: 5970, levelVariance: 150 },
    { name: 'Volcanic Titan',    emoji: '🐉', category: 'beast',    baseLevel: 6140, levelVariance: 150 },
    { name: 'Inferno Sovereign', emoji: '😈', category: 'demon',    baseLevel: 6300, levelVariance: 165 },
    { name: 'Lava God',          emoji: '🌋', category: 'demon',    baseLevel: 6450, levelVariance: 170 },
    { name: 'Volcanic Emperor',  emoji: '👿', category: 'demon',    baseLevel: 6600, levelVariance: 175 },
    { name: 'Throne Sovereign',      emoji: '👑', category: 'demon',    baseLevel: 6730, levelVariance: 175 },
    // Demon omega — T18 Omega
    { name: 'Omega Demon',           emoji: '👹', category: 'demon',    baseLevel: 5870, levelVariance: 140 },
    // Eclipse Golem — T16 Shadow
    { name: 'Shadow Eclipse Titan',  emoji: '🗿', category: 'demon',    baseLevel: 5840, levelVariance: 140 },
  ],
  30: [ // Storm Citadel (lv 6800–7900)
    { name: 'Storm Sovereign',   emoji: '⛈️', category: 'beast',    baseLevel: 6800, levelVariance: 180 },
    { name: 'Thunder Titan',     emoji: '⚡', category: 'beast',    baseLevel: 6990, levelVariance: 190 },
    { name: 'Lightning Emperor', emoji: '🌩️', category: 'demon',    baseLevel: 7160, levelVariance: 195 },
    { name: 'Tempest Colossus',  emoji: '🌪️', category: 'beast',    baseLevel: 7330, levelVariance: 200 },
    { name: 'Storm God',         emoji: '⚡', category: 'demon',    baseLevel: 7500, levelVariance: 205 },
    { name: 'Thunder Emperor',   emoji: '🌩️', category: 'demon',    baseLevel: 7670, levelVariance: 210 },
    { name: 'Tempest Sovereign', emoji: '🌪️', category: 'demon',    baseLevel: 7820, levelVariance: 215 },
  ],
  31: [ // Jungle Ruins (lv 7900–9100)
    { name: 'Ancient Beast',     emoji: '🦁', category: 'beast',    baseLevel: 7900, levelVariance: 215 },
    { name: 'Primal Titan',      emoji: '🦍', category: 'beast',    baseLevel: 8060, levelVariance: 225 },
    { name: 'Jungle Colossus',   emoji: '🌿', category: 'beast',    baseLevel: 8220, levelVariance: 235 },
    { name: 'Ancient Drake',     emoji: '🐉', category: 'beast',    baseLevel: 8380, levelVariance: 245 },
    { name: 'Primal God',        emoji: '🦣', category: 'beast',    baseLevel: 8540, levelVariance: 255 },
    { name: 'Jungle Sovereign',  emoji: '🌳', category: 'beast',    baseLevel: 8700, levelVariance: 260 },
    { name: 'Ancient Emperor',   emoji: '🦖', category: 'beast',    baseLevel: 8880, levelVariance: 265 },
  ],
  32: [ // Kingdom of Dread (lv 9100–10400)
    { name: 'Dread Knight',      emoji: '⚔️', category: 'humanoid', baseLevel:  9100, levelVariance: 270 },
    { name: 'Dark Emperor',      emoji: '👑', category: 'humanoid', baseLevel:  9290, levelVariance: 280 },
    { name: 'Dread Titan',       emoji: '🛡️', category: 'humanoid', baseLevel:  9470, levelVariance: 285 },
    { name: 'Shadow Colossus',   emoji: '🌑', category: 'demon',    baseLevel:  9660, levelVariance: 295 },
    { name: 'Dread God',         emoji: '😱', category: 'demon',    baseLevel:  9850, levelVariance: 305 },
    { name: 'Dark Sovereign',    emoji: '👿', category: 'demon',    baseLevel: 10040, levelVariance: 310 },
    { name: 'Dread Emperor',     emoji: '👹', category: 'demon',    baseLevel: 10240, levelVariance: 315 },
  ],
  33: [ // Shattered World (lv 10400–11800)
    { name: 'Shard Titan',       emoji: '💎', category: 'beast',    baseLevel: 10400, levelVariance: 330 },
    { name: 'Shattered God',     emoji: '🔮', category: 'demon',    baseLevel: 10620, levelVariance: 340 },
    { name: 'Fracture Colossus', emoji: '🌀', category: 'demon',    baseLevel: 10840, levelVariance: 350 },
    { name: 'Reality Titan',     emoji: '💫', category: 'demon',    baseLevel: 11060, levelVariance: 360 },
    { name: 'Void Shard',        emoji: '🌑', category: 'demon',    baseLevel: 11280, levelVariance: 370 },
    { name: 'Shattered Emperor', emoji: '💥', category: 'demon',    baseLevel: 11500, levelVariance: 375 },
    { name: 'Fracture God',      emoji: '🔮', category: 'demon',    baseLevel: 11700, levelVariance: 375 },
  ],
  34: [ // Twilight Abyss (lv 11800–13300)
    { name: 'Twilight Drake',    emoji: '🐉', category: 'beast',    baseLevel: 11800, levelVariance: 390 },
    { name: 'Dusk Titan',        emoji: '🌆', category: 'demon',    baseLevel: 12030, levelVariance: 400 },
    { name: 'Twilight God',      emoji: '🌇', category: 'demon',    baseLevel: 12250, levelVariance: 415 },
    { name: 'Abyss Sovereign',   emoji: '🌑', category: 'demon',    baseLevel: 12470, levelVariance: 425 },
    { name: 'Dusk Emperor',      emoji: '👑', category: 'demon',    baseLevel: 12680, levelVariance: 440 },
    { name: 'Twilight Colossus', emoji: '🌌', category: 'demon',    baseLevel: 12900, levelVariance: 450 },
    { name: 'Twilight Emperor',  emoji: '🌠', category: 'demon',    baseLevel: 13150, levelVariance: 460 },
  ],
  35: [ // Underworld Gate (lv 13300–14900)
    { name: 'Gate Warden',       emoji: '🗝️', category: 'demon',    baseLevel: 13300, levelVariance: 465 },
    { name: 'Underworld Titan',  emoji: '👹', category: 'demon',    baseLevel: 13530, levelVariance: 480 },
    { name: 'Hell Gate Drake',   emoji: '🐉', category: 'demon',    baseLevel: 13760, levelVariance: 495 },
    { name: 'Underworld God',    emoji: '😈', category: 'demon',    baseLevel: 13990, levelVariance: 510 },
    { name: 'Gate Sovereign',    emoji: '🔥', category: 'demon',    baseLevel: 14210, levelVariance: 520 },
    { name: 'Hell Emperor',      emoji: '👑', category: 'demon',    baseLevel: 14440, levelVariance: 535 },
    { name: 'Underworld Emperor',    emoji: '☠️', category: 'demon',    baseLevel: 14720, levelVariance: 550 },
    // Demon cosmic — T19 Cosmic
    { name: 'Cosmic Demon God',      emoji: '👹', category: 'demon',    baseLevel: 13380, levelVariance: 465 },
    // Eclipse Golem — T17 Chaos
    { name: 'Chaos Eclipse Dragon',  emoji: '🗿', category: 'demon',    baseLevel: 13340, levelVariance: 465 },
  ],
  36: [ // Volcanic Empire (lv 14900–16600)
    { name: 'Empire Drake',      emoji: '🐉', category: 'beast',    baseLevel: 14900, levelVariance: 555 },
    { name: 'Volcanic Sovereign',emoji: '🌋', category: 'demon',    baseLevel: 15120, levelVariance: 570 },
    { name: 'Fire Emperor',      emoji: '🔥', category: 'demon',    baseLevel: 15340, levelVariance: 590 },
    { name: 'Empire Titan',      emoji: '👑', category: 'humanoid', baseLevel: 15560, levelVariance: 605 },
    { name: 'Volcanic God',      emoji: '🌋', category: 'demon',    baseLevel: 15780, levelVariance: 620 },
    { name: 'Fire Sovereign',    emoji: '😈', category: 'demon',    baseLevel: 16000, levelVariance: 635 },
    { name: 'Empire Emperor',    emoji: '👹', category: 'demon',    baseLevel: 16220, levelVariance: 650 },
    { name: 'Volcanic Emperor',  emoji: '🔥', category: 'demon',    baseLevel: 16450, levelVariance: 665 },
  ],
  37: [ // Warp Rift (lv 16600–18400)
    { name: 'Warp Specter',      emoji: '🌀', category: 'demon',    baseLevel: 16600, levelVariance: 670 },
    { name: 'Rift Titan',        emoji: '🔮', category: 'demon',    baseLevel: 16840, levelVariance: 685 },
    { name: 'Warp God',          emoji: '💫', category: 'demon',    baseLevel: 17070, levelVariance: 705 },
    { name: 'Rift Emperor',      emoji: '👁️', category: 'demon',    baseLevel: 17310, levelVariance: 720 },
    { name: 'Warp Sovereign',    emoji: '🌌', category: 'demon',    baseLevel: 17580, levelVariance: 735 },
    { name: 'Rift Colossus',     emoji: '🌀', category: 'demon',    baseLevel: 17820, levelVariance: 750 },
    { name: 'Warp Emperor',      emoji: '🔮', category: 'demon',    baseLevel: 18060, levelVariance: 760 },
    { name: 'Rift God',          emoji: '👹', category: 'demon',    baseLevel: 18270, levelVariance: 775 },
  ],
  38: [ // Titan's Throne (lv 18400–20300)
    { name: 'Titan Warlord',     emoji: '🏔️', category: 'beast',    baseLevel: 18400, levelVariance: 785 },
    { name: 'Throne Colossus',   emoji: '🗿', category: 'beast',    baseLevel: 18650, levelVariance: 800 },
    { name: 'Titan Sovereign',   emoji: '⛰️', category: 'beast',    baseLevel: 18920, levelVariance: 820 },
    { name: 'Throne God',        emoji: '🦣', category: 'beast',    baseLevel: 19180, levelVariance: 840 },
    { name: 'Titan Emperor',     emoji: '👑', category: 'humanoid', baseLevel: 19450, levelVariance: 860 },
    { name: 'Throne Sovereign',  emoji: '🏔️', category: 'beast',    baseLevel: 19730, levelVariance: 875 },
    { name: 'Titan God',         emoji: '🌋', category: 'beast',    baseLevel: 20000, levelVariance: 890 },
    { name: 'Throne Emperor',        emoji: '👹', category: 'demon',    baseLevel: 20200, levelVariance: 910 },
    // Eclipse Golem — T18 Omega
    { name: 'Omega Eclipse Golem',   emoji: '🗿', category: 'demon',    baseLevel: 18450, levelVariance: 785 },
  ],
  39: [ // God's Domain (lv 20300–22300)
    { name: 'God Warden',        emoji: '🌟', category: 'humanoid', baseLevel: 20300, levelVariance:  920 },
    { name: 'Divine Colossus',   emoji: '✨', category: 'humanoid', baseLevel: 20600, levelVariance:  940 },
    { name: 'God Sovereign',     emoji: '🌠', category: 'demon',    baseLevel: 20920, levelVariance:  960 },
    { name: 'Divine Emperor',    emoji: '💫', category: 'humanoid', baseLevel: 21230, levelVariance:  980 },
    { name: 'God Titan',         emoji: '🌟', category: 'demon',    baseLevel: 21550, levelVariance: 1000 },
    { name: 'Divine Sovereign',  emoji: '✨', category: 'humanoid', baseLevel: 21870, levelVariance: 1020 },
    { name: 'God Emperor',       emoji: '👑', category: 'humanoid', baseLevel: 22150, levelVariance: 1025 },
    { name: 'Divine God',        emoji: '🌟', category: 'demon',    baseLevel: 22260, levelVariance: 1025 },
  ],
  40: [ // Omega Wasteland (lv 22300–24400)
    { name: 'Omega Specter',     emoji: '🌑', category: 'demon',    baseLevel: 22300, levelVariance: 1025 },
    { name: 'Omega Titan',       emoji: '👹', category: 'demon',    baseLevel: 22740, levelVariance: 1050 },
    { name: 'Omega Drake',       emoji: '🐉', category: 'demon',    baseLevel: 23150, levelVariance: 1075 },
    { name: 'Omega Colossus',    emoji: '🔮', category: 'demon',    baseLevel: 23570, levelVariance: 1100 },
    { name: 'Omega Sovereign',   emoji: '🌀', category: 'demon',    baseLevel: 23980, levelVariance: 1110 },
    { name: 'Omega God',         emoji: '💫', category: 'demon',    baseLevel: 24200, levelVariance: 1120 },
    { name: 'Omega Emperor',     emoji: '👑', category: 'demon',    baseLevel: 24320, levelVariance: 1125 },
  ],
  41: [ // Soul Forges (lv 24400–26600)
    { name: 'Soul Warden',       emoji: '🔥', category: 'demon',    baseLevel: 24400, levelVariance: 1130 },
    { name: 'Forge Titan',       emoji: '⚙️', category: 'beast',    baseLevel: 24720, levelVariance: 1150 },
    { name: 'Soul Sovereign',    emoji: '💀', category: 'undead',   baseLevel: 25050, levelVariance: 1175 },
    { name: 'Forge God',         emoji: '🔩', category: 'beast',    baseLevel: 25380, levelVariance: 1200 },
    { name: 'Soul Emperor',      emoji: '☠️', category: 'undead',   baseLevel: 25720, levelVariance: 1220 },
    { name: 'Forge Colossus',    emoji: '🌋', category: 'beast',    baseLevel: 26060, levelVariance: 1240 },
    { name: 'Soul God',          emoji: '👻', category: 'undead',   baseLevel: 26380, levelVariance: 1260 },
    { name: 'Forge Emperor',     emoji: '🔥', category: 'demon',    baseLevel: 26560, levelVariance: 1265 },
  ],
  42: [ // Demon Emperor's Keep (lv 26600–28900)
    { name: 'Demon Vanguard',    emoji: '😈', category: 'demon',    baseLevel: 26600, levelVariance: 1275 },
    { name: "Emperor's Drake",   emoji: '🐉', category: 'demon',    baseLevel: 26940, levelVariance: 1300 },
    { name: 'Demon Sovereign',   emoji: '👿', category: 'demon',    baseLevel: 27280, levelVariance: 1325 },
    { name: "Emperor's Titan",   emoji: '👹', category: 'demon',    baseLevel: 27620, levelVariance: 1350 },
    { name: 'Demon God',         emoji: '😈', category: 'demon',    baseLevel: 27960, levelVariance: 1375 },
    { name: "Emperor's Colossus",emoji: '🌋', category: 'demon',    baseLevel: 28300, levelVariance: 1400 },
    { name: 'Demon Emperor',     emoji: '👑', category: 'demon',    baseLevel: 28600, levelVariance: 1415 },
    { name: "Emperor's God",         emoji: '👹', category: 'demon',    baseLevel: 28800, levelVariance: 1430 },
    // Demon apocalyptic — T20 Apocalyptic
    { name: 'Apocalyptic Demon',     emoji: '👹', category: 'demon',    baseLevel: 26680, levelVariance: 1275 },
    // Eclipse Golem — T19 Cosmic
    { name: 'Cosmic Eclipse Golem',  emoji: '🗿', category: 'demon',    baseLevel: 26650, levelVariance: 1275 },
  ],
  43: [ // Void Emperor's Domain (lv 28900–31300)
    { name: 'Void Vanguard',     emoji: '🌑', category: 'demon',    baseLevel: 28900, levelVariance: 1435 },
    { name: "Emperor's Specter", emoji: '👁️', category: 'demon',    baseLevel: 29240, levelVariance: 1460 },
    { name: 'Void Sovereign',    emoji: '🌀', category: 'demon',    baseLevel: 29590, levelVariance: 1490 },
    { name: 'Void Colossus',     emoji: '💜', category: 'demon',    baseLevel: 29940, levelVariance: 1520 },
    { name: 'Void God',          emoji: '🔮', category: 'demon',    baseLevel: 30290, levelVariance: 1545 },
    { name: "Emperor's Titan",   emoji: '👹', category: 'demon',    baseLevel: 30650, levelVariance: 1570 },
    { name: 'Void Emperor Titan',emoji: '🌑', category: 'demon',    baseLevel: 30990, levelVariance: 1590 },
    { name: "Emperor's God",     emoji: '👑', category: 'demon',    baseLevel: 31160, levelVariance: 1600 },
  ],
  44: [ // Dimension Break (lv 31300–33800)
    { name: 'Dimension Warden',  emoji: '🌀', category: 'demon',    baseLevel: 31300, levelVariance: 1610 },
    { name: 'Shatter Titan',     emoji: '💥', category: 'demon',    baseLevel: 31740, levelVariance: 1640 },
    { name: 'Dimension Sovereign',emoji:'🔮', category: 'demon',    baseLevel: 32160, levelVariance: 1665 },
    { name: 'Break God',         emoji: '💫', category: 'demon',    baseLevel: 32590, levelVariance: 1690 },
    { name: 'Dimension Emperor', emoji: '👁️', category: 'demon',    baseLevel: 33020, levelVariance: 1720 },
    { name: 'Shatter Sovereign', emoji: '🌌', category: 'demon',    baseLevel: 33440, levelVariance: 1740 },
    { name: 'Dimension God',     emoji: '🌀', category: 'demon',    baseLevel: 33700, levelVariance: 1760 },
    { name: 'Break Emperor',     emoji: '💥', category: 'demon',    baseLevel: 33760, levelVariance: 1765 },
  ],
  45: [ // Eternity's End (lv 33800–36400)
    { name: 'Eternity Warden',   emoji: '⏳', category: 'demon',    baseLevel: 33800, levelVariance: 1775 },
    { name: 'Time Titan',        emoji: '⌛', category: 'demon',    baseLevel: 34260, levelVariance: 1800 },
    { name: 'Eternity God',      emoji: '♾️', category: 'demon',    baseLevel: 34720, levelVariance: 1825 },
    { name: 'Time Emperor',      emoji: '🌌', category: 'demon',    baseLevel: 35190, levelVariance: 1855 },
    { name: 'Eternity Sovereign',emoji: '✨', category: 'demon',    baseLevel: 35660, levelVariance: 1880 },
    { name: 'Time Colossus',     emoji: '🔮', category: 'demon',    baseLevel: 36130, levelVariance: 1905 },
    { name: 'Eternity Emperor',  emoji: '👑', category: 'demon',    baseLevel: 36300, levelVariance: 1920 },
    { name: 'Time God',          emoji: '⏳', category: 'demon',    baseLevel: 36360, levelVariance: 1925 },
  ],
  46: [ // Absolute Void (lv 36400–39100)
    { name: 'Void Absolute',     emoji: '🌑', category: 'demon',    baseLevel: 36400, levelVariance: 1930 },
    { name: 'Null Titan',        emoji: '👁️', category: 'demon',    baseLevel: 36870, levelVariance: 1960 },
    { name: 'Absolute God',      emoji: '🔮', category: 'demon',    baseLevel: 37330, levelVariance: 1990 },
    { name: 'Null Emperor',      emoji: '💀', category: 'demon',    baseLevel: 37800, levelVariance: 2020 },
    { name: 'Void Absolute Emperor',emoji:'🌑',category: 'demon',   baseLevel: 38270, levelVariance: 2040 },
    { name: 'Null Sovereign',    emoji: '👹', category: 'demon',    baseLevel: 38730, levelVariance: 2065 },
    { name: 'Absolute Null',             emoji: '☠️', category: 'demon',    baseLevel: 39000, levelVariance: 2100 },
    // Eclipse Golem — T20 Apocalyptic
    { name: 'Apocalyptic Eclipse Golem', emoji: '🗿', category: 'demon',    baseLevel: 36450, levelVariance: 1930 },
  ],
  47: [ // Creation's Edge (lv 39100–41900)
    { name: 'Creation Warden',   emoji: '🌟', category: 'humanoid', baseLevel: 39100, levelVariance: 2110 },
    { name: 'Edge Titan',        emoji: '✨', category: 'humanoid', baseLevel: 39560, levelVariance: 2145 },
    { name: 'Creation Sovereign',emoji: '💫', category: 'humanoid', baseLevel: 40020, levelVariance: 2175 },
    { name: 'Edge God',          emoji: '🌠', category: 'humanoid', baseLevel: 40490, levelVariance: 2205 },
    { name: 'Creation Emperor',  emoji: '👑', category: 'humanoid', baseLevel: 40960, levelVariance: 2235 },
    { name: 'Edge Sovereign',    emoji: '🌟', category: 'humanoid', baseLevel: 41440, levelVariance: 2260 },
    { name: 'Creation God',      emoji: '✨', category: 'humanoid', baseLevel: 41700, levelVariance: 2275 },
    { name: 'Edge Emperor',      emoji: '💫', category: 'humanoid', baseLevel: 41820, levelVariance: 2280 },
  ],
  48: [ // Final Abyss (lv 41900–44800)
    { name: 'Final Warden',      emoji: '☠️', category: 'demon',    baseLevel: 41900, levelVariance: 2290 },
    { name: 'Abyss Titan',       emoji: '🌑', category: 'demon',    baseLevel: 42380, levelVariance: 2320 },
    { name: 'Final Sovereign',   emoji: '👿', category: 'demon',    baseLevel: 42860, levelVariance: 2355 },
    { name: 'Abyss God',         emoji: '🔮', category: 'demon',    baseLevel: 43340, levelVariance: 2390 },
    { name: 'Final Emperor',     emoji: '👑', category: 'demon',    baseLevel: 43830, levelVariance: 2420 },
    { name: 'Abyss Sovereign',   emoji: '💀', category: 'demon',    baseLevel: 44310, levelVariance: 2455 },
    { name: 'Final God',         emoji: '👹', category: 'demon',    baseLevel: 44620, levelVariance: 2480 },
    { name: 'Abyss Emperor',     emoji: '🌑', category: 'demon',    baseLevel: 44750, levelVariance: 2490 },
  ],
  49: [ // The Singularity (lv 44800–47800)
    { name: 'Singular Warden',   emoji: '🌟', category: 'demon',    baseLevel: 44800, levelVariance: 2500 },
    { name: 'Apex Titan',        emoji: '✨', category: 'demon',    baseLevel: 45280, levelVariance: 2540 },
    { name: 'Singular Sovereign',emoji: '💫', category: 'demon',    baseLevel: 45760, levelVariance: 2575 },
    { name: 'Apex God',          emoji: '🌠', category: 'demon',    baseLevel: 46250, levelVariance: 2610 },
    { name: 'Singular Emperor',  emoji: '🔮', category: 'demon',    baseLevel: 46730, levelVariance: 2645 },
    { name: 'Apex Sovereign',    emoji: '👁️', category: 'demon',    baseLevel: 47220, levelVariance: 2675 },
    { name: 'Singular God',      emoji: '🌌', category: 'demon',    baseLevel: 47520, levelVariance: 2710 },
    { name: 'Apex Emperor',      emoji: '💜', category: 'demon',    baseLevel: 47680, levelVariance: 2720 },
    { name: 'The Singular',      emoji: '⚡', category: 'demon',    baseLevel: 47780, levelVariance: 2725 },
  ],
  50: [ // Origin of All (lv 47800+, infinite)
    { name: 'Origin Spawn',      emoji: '🌌', category: 'demon',    baseLevel: 47800, levelVariance: 2730 },
    { name: 'Primal Sovereign',  emoji: '🌟', category: 'demon',    baseLevel: 48300, levelVariance: 2760 },
    { name: 'Origin Drake',      emoji: '🐉', category: 'demon',    baseLevel: 48900, levelVariance: 2800 },
    { name: 'Primal Colossus',   emoji: '🏔️', category: 'demon',    baseLevel: 49500, levelVariance: 2840 },
    { name: 'Origin God',        emoji: '✨', category: 'demon',    baseLevel: 50200, levelVariance: 2880 },
    { name: 'Primal Emperor',    emoji: '👑', category: 'demon',    baseLevel: 51000, levelVariance: 2920 },
    { name: 'Origin Titan',      emoji: '🌋', category: 'demon',    baseLevel: 51900, levelVariance: 2960 },
    { name: 'Primal God Titan',  emoji: '🌠', category: 'demon',    baseLevel: 52900, levelVariance: 3000 },
    { name: 'Absolute Origin',   emoji: '💫', category: 'demon',    baseLevel: 54000, levelVariance: 3050 },
    { name: 'The Primordial',    emoji: '🔥', category: 'demon',    baseLevel: 55500, levelVariance: 3100 },
    { name: 'Origin of All',     emoji: '🌌', category: 'demon',    baseLevel: 57000, levelVariance: 3150 },
  ],
};

const DARK_WOODS_BOSS_TEMPLATES: EnemyTemplate[] = [
  { name: 'Goblin Wolf Rider Mid',  emoji: '🐺', category: 'humanoid', baseLevel: 3, levelVariance: 0, isBoss: true },
  { name: 'Goblin Wolf Rider Boss', emoji: '🐺', category: 'humanoid', baseLevel: 5, levelVariance: 0, isBoss: true },
];

const DARK_CAVE_BOSS_TEMPLATES: EnemyTemplate[] = [
  { name: 'Crimson Bat Mid',  emoji: '🦇', category: 'beast',  baseLevel: 10, levelVariance: 0, isBoss: true },
  { name: 'Bat Goddess Mid',  emoji: '🦇', category: 'beast',  baseLevel: 10, levelVariance: 0, isBoss: true },
  { name: 'Bat Goddess Boss', emoji: '🦇', category: 'beast',  baseLevel: 13, levelVariance: 0, isBoss: true },
];

const HAUNTED_CASTLE_BOSS_TEMPLATES: EnemyTemplate[] = [
  { name: 'Lightning Master Mid', emoji: '⚡', category: 'humanoid', baseLevel: 30, levelVariance: 0, isBoss: true },
  { name: 'Water Summoner Mid',   emoji: '💧', category: 'humanoid', baseLevel: 30, levelVariance: 0, isBoss: true },
  { name: 'Dragon Lord Boss',     emoji: '🐉', category: 'humanoid', baseLevel: 36, levelVariance: 0, isBoss: true },
];

const GRAVEYARD_BOSS_TEMPLATES: EnemyTemplate[] = [
  { name: 'Bone Priest Mid',    emoji: '💀', category: 'undead', baseLevel: 18, levelVariance: 0, isBoss: true },
  { name: 'Reaper Mid',         emoji: '☠️', category: 'undead', baseLevel: 18, levelVariance: 0, isBoss: true },
  { name: 'Skeletal Mage Boss', emoji: '🧙', category: 'undead', baseLevel: 22, levelVariance: 0, isBoss: true },
];

const DEMON_REALM_BOSS_TEMPLATES: EnemyTemplate[] = [
  { name: 'Greater Hellhound',      emoji: '🐕', category: 'demon', baseLevel: 26, levelVariance: 0, isBoss: true },
  { name: 'Greater Hell Wyvern',    emoji: '🐉', category: 'demon', baseLevel: 30, levelVariance: 0, isBoss: true },
  { name: 'Infernal Drake Enraged', emoji: '🐉', category: 'demon', baseLevel: 32, levelVariance: 0, isBoss: true },
  { name: 'Succubus Coven',         emoji: '🌹', category: 'demon', baseLevel: 28, levelVariance: 0, isBoss: true },
  { name: 'Greater Chaos Spawn',    emoji: '🔮', category: 'demon', baseLevel: 36, levelVariance: 0, isBoss: true },
];

const FROZEN_TUNDRA_BOSS_TEMPLATES: EnemyTemplate[] = [
  { name: 'Zombie Polar Bear',       emoji: '🐻', category: 'undead', baseLevel: 40, levelVariance: 0, isBoss: true },
  { name: 'Greater Ice Sprite',      emoji: '❄️', category: 'beast',  baseLevel: 44, levelVariance: 0, isBoss: true },
  { name: 'Polar Revenant Mid',      emoji: '💀', category: 'undead', baseLevel: 48, levelVariance: 0, isBoss: true },
  { name: 'Undead Dragon',           emoji: '🐉', category: 'undead', baseLevel: 50, levelVariance: 0, isBoss: true },
  { name: 'Greater Permafrost Wyrm', emoji: '🐍', category: 'beast',  baseLevel: 52, levelVariance: 0, isBoss: true },
];

const SUNKEN_RUINS_BOSS_TEMPLATES: EnemyTemplate[] = [
  { name: 'Deep One Mystic Mid', emoji: '🦑', category: 'beast',  baseLevel: 83, levelVariance: 0, isBoss: true },
  { name: 'Deep Reaper Boss',    emoji: '💀', category: 'undead', baseLevel: 93, levelVariance: 0, isBoss: true },
];

const CURSED_SWAMP_BOSS_TEMPLATES: EnemyTemplate[] = [
  { name: 'Cursed Turtle Mid', emoji: '🐢', category: 'beast',    baseLevel: 108, levelVariance: 0, isBoss: true },
  { name: 'Swamp Witch Boss',  emoji: '🧙', category: 'humanoid', baseLevel: 122, levelVariance: 0, isBoss: true },
];

const SHADOW_REALM_BOSS_TEMPLATES: EnemyTemplate[] = [
  { name: 'Umbra Dragon Mid',         emoji: '🐉', category: 'demon', baseLevel: 142, levelVariance: 0, isBoss: true },
  { name: 'Oblivion Fiend Lord Boss', emoji: '👹', category: 'demon', baseLevel: 158, levelVariance: 0, isBoss: true },
];

const CRYSTAL_CAVERN_BOSS_TEMPLATES: EnemyTemplate[] = [
  { name: 'Ruby Colossus Mid',  emoji: '🔴', category: 'beast', baseLevel: 185, levelVariance: 0, isBoss: true },
  { name: 'Diamond Titan Boss', emoji: '💎', category: 'beast', baseLevel: 200, levelVariance: 0, isBoss: true },
];

const SKY_FORTRESS_BOSS_TEMPLATES: EnemyTemplate[] = [
  { name: 'Lightning Dragon Mid', emoji: '🐉', category: 'beast', baseLevel: 230, levelVariance: 0, isBoss: true },
  { name: 'Wind Djinn Boss',      emoji: '⚡', category: 'demon', baseLevel: 248, levelVariance: 0, isBoss: true },
];

/* ── The Void ────────────────────────────────────────────────────── */
export const VOID_ZONE_ID = 101;
export const TRAINING_DUMMY_ZONE_ID = 102;
export const VOID_BOSS: EnemyTemplate = {
  name: 'Tarvokna, the Void Lord', emoji: '👁️', category: 'demon', baseLevel: 10_000, levelVariance: 0,
};

/* ── Beyond Arena # 3J9-H88 ─────────────────────────────────────── */
export const BEYOND_ARENA_ID = 100;
export const BEYOND_ARENA_FIGHTERS: EnemyTemplate[] = [
  { name: 'Furjo Renki',                    emoji: '⚔️', category: 'humanoid', baseLevel: 500, levelVariance: 0 },
  { name: 'Gojentaka',                      emoji: '🔮', category: 'humanoid', baseLevel: 600, levelVariance: 0 },
  { name: 'Giest Talok, Paliden of Iserak', emoji: '🛡️', category: 'humanoid', baseLevel: 700, levelVariance: 0 },
];

/* ── Portal Costs (zones 13–50) ─────────────────────────────────── */
export interface PortalCost {
  zoneId: number;
  sfLvReq: number;
  sfMats: number;
  mats: Record<string, number>;
  gold: number;
  souls: number;
}

const _T1  = ['rough_lumber',     'iron_chunk',      'common_stone',   'river_fish']       as const;
const _T2  = ['forest_herb',      'coal_seam',       'flint_shard',    'marsh_shrimp']     as const;
const _T3  = ['dusk_mushroom',    'steel_scrap',     'amber_chunk',    'deepwater_fish']   as const;
const _T4  = ['bloodbloom',       'frost_vein',      'sapphire_dust',  'dark_squid']       as const;
const _T5  = ['beast_claw',       'thunder_ore',     'shattered_prism','abyssal_crawler']  as const;
const _T6  = ['ancient_bark',     'mana_stone',      'void_quartz',    'tidal_rune']       as const;
const _T7  = ['wisp_essence',     'gold_nugget',     'star_crystal',   'pearl_shell']      as const;
const _T8  = ['bone_fungus',      'silver_dust',     'blood_ruby',     'void_shark_fin']   as const;
const _T9  = ['shadowwood_heart', 'dragonsteel_ore', 'titan_gem',      'sea_dragon_scale'] as const;
const _T10 = ['forest_god_tear',  'volcano_core',    'world_stone',    'leviathan_tooth']  as const;

function _mkMats(...tiers: [readonly string[], number][]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [keys, qty] of tiers) for (const k of keys) out[k] = qty;
  return out;
}

export const PORTAL_COSTS: PortalCost[] = [
  // ── Zones 13–16: T1 materials, small T2 intro ──────────────────────
  { zoneId: 13, sfLvReq:  2, sfMats:       5_000, gold:          50_000_000, souls:            50_000, mats: _mkMats([_T1,  5_000]) },
  { zoneId: 14, sfLvReq:  4, sfMats:      10_000, gold:         150_000_000, souls:           100_000, mats: _mkMats([_T1, 15_000], [_T2,    10]) },
  { zoneId: 15, sfLvReq:  6, sfMats:      25_000, gold:         400_000_000, souls:           250_000, mats: _mkMats([_T1, 30_000], [_T2,    25]) },
  { zoneId: 16, sfLvReq:  8, sfMats:      50_000, gold:       1_000_000_000, souls:           500_000, mats: _mkMats([_T1, 60_000], [_T2,    50]) },
  // ── Zones 17–20: T2 heavy, T3 intro ────────────────────────────────
  { zoneId: 17, sfLvReq: 10, sfMats:     100_000, gold:       2_500_000_000, souls:         1_000_000, mats: _mkMats([_T2,    100], [_T3,     5]) },
  { zoneId: 18, sfLvReq: 14, sfMats:     150_000, gold:       5_000_000_000, souls:         2_000_000, mats: _mkMats([_T2,    200], [_T3,    15]) },
  { zoneId: 19, sfLvReq: 18, sfMats:     200_000, gold:      10_000_000_000, souls:         4_000_000, mats: _mkMats([_T2,    350], [_T3,    30]) },
  { zoneId: 20, sfLvReq: 22, sfMats:     300_000, gold:      20_000_000_000, souls:         8_000_000, mats: _mkMats([_T2,    500], [_T3,    50]) },
  // ── Zones 21–24: T3 heavy, T4 intro ────────────────────────────────
  { zoneId: 21, sfLvReq: 26, sfMats:     400_000, gold:      40_000_000_000, souls:        15_000_000, mats: _mkMats([_T3,     75], [_T4,     5]) },
  { zoneId: 22, sfLvReq: 30, sfMats:     500_000, gold:      80_000_000_000, souls:        25_000_000, mats: _mkMats([_T3,    125], [_T4,    15]) },
  { zoneId: 23, sfLvReq: 35, sfMats:     750_000, gold:     150_000_000_000, souls:        50_000_000, mats: _mkMats([_T3,    200], [_T4,    25]) },
  { zoneId: 24, sfLvReq: 40, sfMats:   1_000_000, gold:     250_000_000_000, souls:        80_000_000, mats: _mkMats([_T3,    300], [_T4,    40]) },
  // ── Zones 25–28: T4 heavy, T5 intro ────────────────────────────────
  { zoneId: 25, sfLvReq: 46, sfMats:   1_500_000, gold:     500_000_000_000, souls:       150_000_000, mats: _mkMats([_T4,     60], [_T5,     5]) },
  { zoneId: 26, sfLvReq: 52, sfMats:   2_000_000, gold:     800_000_000_000, souls:       250_000_000, mats: _mkMats([_T4,    100], [_T5,    12]) },
  { zoneId: 27, sfLvReq: 58, sfMats:   3_000_000, gold:   1_500_000_000_000, souls:       400_000_000, mats: _mkMats([_T4,    150], [_T5,    20]) },
  { zoneId: 28, sfLvReq: 64, sfMats:   4_000_000, gold:   2_500_000_000_000, souls:       650_000_000, mats: _mkMats([_T4,    200], [_T5,    30]) },
  // ── Zones 29–32: T5 heavy, T6 intro ────────────────────────────────
  { zoneId: 29, sfLvReq: 70, sfMats:   6_000_000, gold:   4_000_000_000_000, souls:     1_000_000_000, mats: _mkMats([_T5,     40], [_T6,     3]) },
  { zoneId: 30, sfLvReq: 76, sfMats:   8_000_000, gold:   6_000_000_000_000, souls:     1_500_000_000, mats: _mkMats([_T5,     75], [_T6,     8]) },
  { zoneId: 31, sfLvReq: 82, sfMats:  10_000_000, gold:   9_000_000_000_000, souls:     2_000_000_000, mats: _mkMats([_T5,    120], [_T6,    15]) },
  { zoneId: 32, sfLvReq: 88, sfMats:  15_000_000, gold:  13_000_000_000_000, souls:     3_000_000_000, mats: _mkMats([_T5,    175], [_T6,    25]) },
  // ── Zones 33–36: T6 heavy, T7 intro ────────────────────────────────
  { zoneId: 33, sfLvReq: 94, sfMats:  20_000_000, gold:  18_000_000_000_000, souls:     4_000_000_000, mats: _mkMats([_T6,     30], [_T7,     3]) },
  { zoneId: 34, sfLvReq:100, sfMats:  25_000_000, gold:  25_000_000_000_000, souls:     6_000_000_000, mats: _mkMats([_T6,     60], [_T7,     8]) },
  { zoneId: 35, sfLvReq:110, sfMats:  35_000_000, gold:  35_000_000_000_000, souls:     9_000_000_000, mats: _mkMats([_T6,    100], [_T7,    15]) },
  { zoneId: 36, sfLvReq:120, sfMats:  50_000_000, gold:  50_000_000_000_000, souls:    13_000_000_000, mats: _mkMats([_T6,    150], [_T7,    25]) },
  // ── Zones 37–40: T7 heavy, T8 intro ────────────────────────────────
  { zoneId: 37, sfLvReq:130, sfMats:  65_000_000, gold:  70_000_000_000_000, souls:    18_000_000_000, mats: _mkMats([_T7,     20], [_T8,     2]) },
  { zoneId: 38, sfLvReq:145, sfMats:  85_000_000, gold: 100_000_000_000_000, souls:    25_000_000_000, mats: _mkMats([_T7,     40], [_T8,     5]) },
  { zoneId: 39, sfLvReq:160, sfMats: 110_000_000, gold: 140_000_000_000_000, souls:    35_000_000_000, mats: _mkMats([_T7,     70], [_T8,    10]) },
  { zoneId: 40, sfLvReq:180, sfMats: 150_000_000, gold: 200_000_000_000_000, souls:    50_000_000_000, mats: _mkMats([_T7,    100], [_T8,    18]) },
  // ── Zones 41–44: T8 heavy, T9 intro ────────────────────────────────
  { zoneId: 41, sfLvReq:200, sfMats: 200_000_000, gold: 280_000_000_000_000, souls:    70_000_000_000, mats: _mkMats([_T8,     25], [_T9,     2]) },
  { zoneId: 42, sfLvReq:225, sfMats: 260_000_000, gold: 380_000_000_000_000, souls:    95_000_000_000, mats: _mkMats([_T8,     50], [_T9,     5]) },
  { zoneId: 43, sfLvReq:255, sfMats: 340_000_000, gold: 520_000_000_000_000, souls:   130_000_000_000, mats: _mkMats([_T8,     80], [_T9,    10]) },
  { zoneId: 44, sfLvReq:290, sfMats: 450_000_000, gold: 700_000_000_000_000, souls:   180_000_000_000, mats: _mkMats([_T8,    120], [_T9,    18]) },
  // ── Zones 45–47: T9 heavy, T10 intro ───────────────────────────────
  { zoneId: 45, sfLvReq:330, sfMats: 600_000_000, gold: 950_000_000_000_000, souls:   250_000_000_000, mats: _mkMats([_T9,     20], [_T10,    2]) },
  { zoneId: 46, sfLvReq:380, sfMats: 800_000_000, gold:1_300_000_000_000_000, souls:  350_000_000_000, mats: _mkMats([_T9,     40], [_T10,    5]) },
  { zoneId: 47, sfLvReq:440, sfMats:1_000_000_000, gold:1_800_000_000_000_000, souls: 500_000_000_000, mats: _mkMats([_T9,     70], [_T10,   10]) },
  // ── Zones 48–50: Legendary T10 only ────────────────────────────────
  { zoneId: 48, sfLvReq:500, sfMats:1_500_000_000, gold:2_500_000_000_000_000, souls: 700_000_000_000,   mats: _mkMats([_T10,   10]) },
  { zoneId: 49, sfLvReq:600, sfMats:2_000_000_000, gold:4_000_000_000_000_000, souls:1_000_000_000_000,  mats: _mkMats([_T10,   20]) },
  { zoneId: 50, sfLvReq:750, sfMats:3_000_000_000, gold:8_000_000_000_000_000, souls:2_000_000_000_000,  mats: _mkMats([_T10,   50]) },
];

export const ALL_ENEMY_TEMPLATES = [
  ...Object.values(ZONE_ENEMIES).flat(),
  ...DARK_WOODS_BOSS_TEMPLATES,
  ...DARK_CAVE_BOSS_TEMPLATES,
  ...GRAVEYARD_BOSS_TEMPLATES,
  ...HAUNTED_CASTLE_BOSS_TEMPLATES,
  ...DEMON_REALM_BOSS_TEMPLATES,
  ...FROZEN_TUNDRA_BOSS_TEMPLATES,
  ...SUNKEN_RUINS_BOSS_TEMPLATES,
  ...CURSED_SWAMP_BOSS_TEMPLATES,
  ...SHADOW_REALM_BOSS_TEMPLATES,
  ...CRYSTAL_CAVERN_BOSS_TEMPLATES,
  ...SKY_FORTRESS_BOSS_TEMPLATES,
  ...BEYOND_ARENA_FIGHTERS,
  VOID_BOSS,
];

export const ENEMY_REWARD_BONUS: Record<string, { mult: number; label: string; color: string }> = (() => {
  const map: Record<string, { mult: number; label: string; color: string }> = {};
  Object.values(ZONE_ENEMIES).forEach(enemies => {
    const nonBoss = enemies.filter(e => !e.isBoss);
    nonBoss.forEach((e, i) => {
      if (i < 3)       map[e.name] = { mult: 1.00, label: '+0%',  color: 'text-slate-300' };
      else if (i < 6)  map[e.name] = { mult: 1.09, label: '+9%',  color: 'text-yellow-300' };
      else             map[e.name] = { mult: 1.19, label: '+19%', color: 'text-amber-400' };
    });
  });
  return map;
})();

/* ── Enemy images ────────────────────────────────────────────────────
 * To add an image for an enemy, drop the file into:
 *   public/enemies/<filename>
 * then add the enemy name and path here, e.g.:
 *   'Goblin': '/enemies/goblin.png',
 * Supported formats: png, jpg, webp, gif
 * ──────────────────────────────────────────────────────────────────── */
export const ENEMY_IMAGES: Record<string, string> = {
  'Training Dummy':          '/enemies/training dummy.jpg',
  'Goblin':                  '/enemies/goblin.jpg',
  'Dark Goblin':             '/enemies/dark goblin.jpg',
  'Goblin Warg Rider':       '/enemies/goblin dark warg mount.jpg',
  'Goblin Wolf Tamer':       '/enemies/goblin dark w wolf pet.jpg',
  'Forest Wolf':             '/enemies/forest wolf.jpg',
  'Giant Spider':            '/enemies/giant spider.jpg',
  'Cave Bat':                '/enemies/cave bat.jpg',
  'Shadow Rat':              '/enemies/shadow rat.jpg',
  'Rock Golem':              '/enemies/stone golem.jpg',
  'Cursed Soldier':          '/enemies/cursed soldier.jpg',
  'Skeleton Archer':         '/enemies/skeleton archer.jpg',
  'Goblin Scout':            '/enemies/goblin scout.jpg',
  'Crazed Goblin':           '/enemies/crazed goblin.jpg',
  'Goblin Miner':            '/enemies/goblin miner.jpg',
  'Rabid Wolf':              '/enemies/rabid wolf.jpg',
  'Rabid Goblin':            '/enemies/rabid goblin.jpg',
  'Lone Wolf':               '/enemies/lone wolf.jpg',
  'Goblin Rogue':            '/enemies/goblin rogue.jpg',
  'Goblin Thief':            '/enemies/goblin thief.jpg',
  'Angry Wolf':              '/enemies/angry wolf.jpg',
  'Goblin Hunter':           '/enemies/goblin hunter.jpg',
  'Goblin Warrior':          '/enemies/goblin warrior.jpg',
  'Amber Wolf':              '/enemies/amber wolf.jpg',
  'Goblin Zerker':           '/enemies/goblin zerker.jpg',
  'Mystical Wolf':           '/enemies/mystical wolf.jpg',
  'Mystical Wolf Pair':      '/enemies/mystical wolf pair.jpg',
  'Ravaging Wolf Pack':      '/enemies/ravaging wolf pack.jpg',
  'Goblin Elder':            '/enemies/goblin elder.jpg',
  'Fiery Wolf':              '/enemies/fiery wolf.jpg',
  'Dire Wolf':               '/enemies/dire wolf.jpg',
  'Goblin Wolf Rider Mid':   '/enemies/goblin wolf rider mid boss.jpg',
  'Goblin Wolf Rider Boss':  '/enemies/goblin wolf rider boss.jpg',
  // Dark Woods — secret
  'Void Shade of DracSinisteR': '/enemies/Void shade of DracSinisteR.jpg',
  // Dark Cave — goblin invaders
  'Goblin Champion':         '/enemies/goblin champion.jpg',
  'Goblin Hexer':            '/enemies/goblin hexer.jpg',
  'Goblin Warlord':          '/enemies/goblin warlord.jpg',
  'Goblin Shaman':           '/enemies/goblin shaman.jpg',
  // Dark Cave — bats
  'Bat Swarm':               '/enemies/bat swarm.webp',
  'Chubby Bat':              '/enemies/chuby bat.webp',
  'Fox Bat':                 '/enemies/fox bat.webp',
  'Dark Bat':                '/enemies/dark bat.png',
  'Giant Bat':               '/enemies/giant bat.jpg',
  'Crimson Bat':             '/enemies/crimson bat.webp',
  'Zombie Bat':              '/enemies/zombie bat.png',
  'Frenzied Bat Swarm':      '/enemies/bat swarm2.jpg',
  'Were-Bat':                '/enemies/were-bat.jpg',
  'Vampire Bat':             '/enemies/crimson bat.webp',
  // Haunted Castle — regular
  'Summoner':               '/enemies/summoner.jpg',
  'Dark Magi':              '/enemies/dark magi.jpg',
  'Stone Knight':           '/enemies/stone knight.jpg',
  'Fire Summoner':          '/enemies/fire summoner.jpg',
  'Water Knight':           '/enemies/water knight.jpg',
  'Light Summoner':         '/enemies/light summoner.jpg',
  'Dark Magic Sorceress':   '/enemies/dark magic sorceress.jpg',
  'Rune Magi':              '/enemies/rune magi.jpg',
  'Dragon Knight':          '/enemies/dragon knight.jpg',
  'Rune Knight Lord':       '/enemies/rune knight lord.jpg',
  // Haunted Castle — bosses
  'Lightning Master Mid':   '/enemies/lightning master mid boss.jpg',
  'Water Summoner Mid':     '/enemies/water summoner mid boss.jpg',
  'Dragon Lord Boss':       '/enemies/dragon lord boss.jpg',
  // Graveyard — regular
  'Skeleton':                '/enemies/skeleton.jpg',
  'Crawler':                 '/enemies/crawler.jpg',
  'Shadow Thief':            '/enemies/shadow thief.webp',
  'Bone Treant':             '/enemies/bone tree-o.jpg',
  'Courtyard Gargoyle':      '/enemies/courtyard gargoyle.jpg',
  'Shadow Wrath':            '/enemies/shadow wrath.jpg',
  'Demonic Gargoyle':        '/enemies/demonic gargoyle.jpg',
  'Lesser Reaper':           '/enemies/lessor reaper.jpg',
  'Crimson Reaper':          '/enemies/crimson reaper.jpg',
  'Necro Reaper':            '/enemies/necro reaper.jpg',
  // Graveyard — goblin scavengers
  'Goblin Blood Knight':     '/enemies/Goblin Blood Knight.jpg',
  'Goblin Siege Master':     '/enemies/Goblin Siege Master.jpg',
  // Graveyard — bosses
  'Bone Priest Mid':         '/enemies/bone priest mid boss.jpg',
  'Reaper Mid':              '/enemies/reaper mid boss.jpg',
  'Skeletal Mage Boss':      '/enemies/skeltal mage boss.jpg',
  // Dark Cave — bosses
  'Crimson Bat Mid':         '/enemies/crimson bat mid boss.webp',
  'Bat Goddess Mid':         '/enemies/bat goddess mid boss.webp',
  'Bat Goddess Boss':        '/enemies/bat goddess boss.jpg',
  // Demon Realm — regular
  'Fire Imp':                '/enemies/fire imp.jpg',
  'Hellhound':               '/enemies/hellhound.jpg',
  'Shadow Fiend':            '/enemies/shadow fiend.jpg',
  'Lava Golem':              '/enemies/lava golem.jpg',
  'Succubus':                '/enemies/succubus.jpg',
  'Chaos Spawn':             '/enemies/chaos spawn.jpg',
  'Infernal Drake':          '/enemies/infernal drake.jpg',
  'Flame Warden':            '/enemies/flame warden.jpg',
  'Hell Wyvern':             '/enemies/hell wyvern.jpg',
  'Pit Fiend':               '/enemies/pit fiend.jpg',
  'Demon Lord':              '/enemies/demon lord.jpg',
  // Demon Realm — bosses
  'Greater Hellhound':       '/enemies/greater hellhound mid boss.jpg',
  'Greater Hell Wyvern':     '/enemies/greater hell wyvern mid boss.jpg',
  'Infernal Drake Enraged':  '/enemies/infernal drake enraged.jpg',
  'Succubus Coven':          '/enemies/succubus party.jpg',
  'Greater Chaos Spawn':     '/enemies/greater chaos spawn boss.jpg',
  // Frozen Tundra — regular
  'Frost Wolf':              '/enemies/frost wolf.jpg',
  'Ice Sprite':              '/enemies/ice sprite.jpg',
  'Snow Troll':              '/enemies/snow troll.jpg',
  'Frost Giant':             '/enemies/frost giant.jpg',
  'Blizzard Imp':            '/enemies/blizzard imp.jpg',
  'Frozen Golem':            '/enemies/frozen golem.jpg',
  'Glacial Drake':           '/enemies/glacial drake.jpg',
  'Wendigo':                 '/enemies/wendigo.jpg',
  'Ice Lich':                '/enemies/ice lich.jpg',
  'Permafrost Wyrm':         '/enemies/permafrost wyrm.jpg',
  'Yeti':                    '/enemies/yeti.jpg',
  'Polar Revenant':          '/enemies/polar revenant.jpg',
  // Frozen Tundra — goblin raiders & demon stragglers
  'Shadow Goblin':           '/enemies/Shadow Goblin.jpg',
  'Dark Goblin Seer':        '/enemies/dark goblin seer.jpg',
  'Hell Archon':             '/enemies/Hell Archon.jpg',
  'Soul Harvester':          '/enemies/soul harvester.jpg',
  // Frozen Tundra — bosses
  'Zombie Polar Bear':       '/enemies/zombie polar bear mid boss.jpg',
  'Greater Ice Sprite':      '/enemies/greater ice sprite.jpg',
  'Polar Revenant Mid':      '/enemies/polar revenant mid boss.jpg',
  'Undead Dragon':           '/enemies/undead dragon boss.jpg',
  'Greater Permafrost Wyrm': '/enemies/greater permafrost wyrm boss.jpg',
  // Volcanic Crater — regular
  'Magma Crab':              '/enemies/magma crab.jpg',
  'Ember Imp':               '/enemies/ember imp.jpg',
  'Lava Serpent':            '/enemies/lava serpent.jpg',
  'Flame Drake':             '/enemies/flame drake.jpg',
  'Molten Golem':            '/enemies/molten golem.jpg',
  'Fire Elemental':          '/enemies/fire elemental.jpg',
  'Inferno Hawk':            '/enemies/inferno hawk.jpg',
  'Volcanic Hydra':          '/enemies/volcanic hydra boss.jpg',
  'Ash Wraith':              '/enemies/ash wraith.jpg',
  'Magma Titan':             '/enemies/magma titan.jpg',
  'Cinder Fiend':            '/enemies/cinder fiend.jpg',
  // Volcanic Crater — goblin cultists & demon raiders
  'Void Goblin':             '/enemies/void goblin.jpg',
  'Cursed Goblin Lord':      '/enemies/Cursed Goblin Lord.jpg',
  'Demon Overlord':          '/enemies/Demon Overlord.jpg',
  'Void Demon':              '/enemies/Void Demon.jpg',
  // Volcanic Crater — bosses
  'Volcanic Hydra Mid':      '/enemies/volcanic hydra mid boss.jpg',
  'Volcanic Hydra Boss':     '/enemies/volcanic hydra boss.jpg',
  // Sunken Ruins — regular
  'Sea Serpent':             '/enemies/sea serpent.jpg',
  'Drowned Sailor':          '/enemies/drowned sailor.png',
  'Coral Golem':             '/enemies/coral golem.jpg',
  'Kraken Spawn':            '/enemies/kraken spawn.jpg',
  'Saltwater Witch':         '/enemies/saltwater witch.jpg',
  'Deep One':                '/enemies/deep one.jpg',
  'Ruins Guardian':          '/enemies/ruins guardian.jpg',
  'Abyssal Eel':             '/enemies/abyssal eel.jpg',
  'Tide Wraith':             '/enemies/tide wraith.jpg',
  'Ancient Leviathan':       '/enemies/ancient leviathan.jpg',
  'Sunken Lich':             '/enemies/sunken lich.jpg',
  // Sunken Ruins — goblin invaders
  'Chaos Goblin':            '/enemies/Chaos Goblin.jpg',
  'Goblin Rift Walker':      '/enemies/Goblin Rift Walker.jpg',
  // Sunken Ruins — bosses
  'Deep One Mystic Mid':     '/enemies/deep one mystic mid boss.jpg',
  'Deep Reaper Boss':        '/enemies/deep reaper boss.jpg',
  // Cursed Swamp — regular
  'Bog Witch':               '/enemies/bog witch.jpg',
  'Swamp Troll':             '/enemies/swamp troll.jpg',
  'Plague Rat':              '/enemies/plague rat.jpg',
  'Venom Hydra':             '/enemies/venom hydra.png',
  'Cursed Mage':             '/enemies/cursed mage.jpg',
  'Pestilent Zombie':        '/enemies/pestilent zombie.jpg',
  'Marsh Wraith':            '/enemies/marsh wraith.jpg',
  'Fetid Giant':             '/enemies/fetid giant.jpg',
  'Blighted Drake':          '/enemies/blighted drake.jpg',
  'Swamp Hag':               '/enemies/swamp hag.jpg',
  'Mire Leviathan':          '/enemies/mire leviiathan.jpg',
  // Cursed Swamp — invaders
  'Plague Goblin Titan':     '/enemies/Plague Goblin Titan.jpg',
  'Goblin Dreadlord':        '/enemies/Goblin Dreadlord.jpg',
  'Infernal King':           '/enemies/Infernal King.jpg',
  // Cursed Swamp — bosses
  'Cursed Turtle Mid':       '/enemies/cursed turtle mid boss.jpg',
  'Swamp Witch Boss':        '/enemies/swamp witch boss.jpg',
  // Shadow Realm — regular
  'Shadow Walker':           '/enemies/shadow walker.jpg',
  'Nightmare Shade':         '/enemies/nightmare shade.jpg',
  'Dark Specter':            '/enemies/dark specter.jpg',
  'Void Stalker':            '/enemies/void stalker.jpg',
  'Soul Eater':              '/enemies/soul eater.jpg',
  'Eclipse Golem':           '/enemies/eclipse golem.jpg',
  'Night Terror':            '/enemies/night terror.jpg',
  'Shadow Tyrant':           '/enemies/shadow tyrant.jpg',
  'Oblivion Fiend':          '/enemies/oblivion fiend.jpg',
  'Umbra Dragon':            '/enemies/umbra dragon.jpg',
  'Shade Colossus':          '/enemies/shade colossus.jpg',
  'Dark God-Spawn':          '/enemies/dark god spawn.jpg',
  // Shadow Realm — invaders & golem variants
  'Ancient Goblin Warlord':  '/enemies/Ancient Goblin Warlord.jpg',
  'Goblin Harbinger':        '/enemies/Goblin Harbinger.jpg',
  'Dusk Golem':              '/enemies/Dusk Golem.jpg',
  'Void Eclipse Golem':      '/enemies/Void Eclipse Golem.jpg',
  // Shadow Realm — bosses
  'Umbra Dragon Mid':        '/enemies/umbra dragon mid boss.jpg',
  'Oblivion Fiend Lord Boss':'/enemies/oblivion fiend lord boss.jpg',
  // Crystal Cavern — regular
  'Crystal Scorpion':        '/enemies/crystal scorpion.jpg',
  'Prism Drake':             '/enemies/prism drake.jpg',
  'Gem Golem':               '/enemies/gem golem.jpg',
  'Shard Wraith':            '/enemies/shard wraith.jpg',
  'Sapphire Basilisk':       '/enemies/sapphire basilisk.jpg',
  'Crystal Lich':            '/enemies/crystal lich.jpg',
  'Amethyst Elemental':      '/enemies/amethyst elemental.jpg',
  'Diamond Titan':           '/enemies/diamond titan.jpg',
  'Quartz Dragon':           '/enemies/quartz_dragon.webp',
  'Ruby Colossus':           '/enemies/ruby_colossus.webp',
  // Crystal Cavern — invaders & golem variants
  'Eclipse Goblin':          '/enemies/Eclipse Goblin.jpg',
  'Goblin Soul Reaper':      '/enemies/Goblin Soul Reaper.jpg',
  'Shadow Eclipse Golem':    '/enemies/Shadow Eclipse Golem.jpg',
  'Chaos Eclipse Golem':     '/enemies/Chaos Eclipse Golem.jpg',
  // Crystal Cavern — bosses
  'Ruby Colossus Mid':       '/enemies/ruby_colossus_mid_boss.webp',
  'Diamond Titan Boss':      '/enemies/diamond titan boss.jpg',
  // Sky Fortress — regular
  'Storm Eagle':             '/enemies/storm_eagle.webp',
  'Cloud Sentinel':          '/enemies/cloud_sentinel.webp',
  'Thunder Drake':           '/enemies/thunder_drake.webp',
  'Wind Elemental':          '/enemies/wind_elemental.webp',
  'Sky Knight':              '/enemies/sky_knight.webp',
  'Lightning Djinn':         '/enemies/lightning_djinn.webp',
  'Storm Giant':             '/enemies/storm_giant.webp',
  'Tempest Wyvern':          '/enemies/tempest_wyvern.webp',
  'Celestial Golem':         '/enemies/celestial_golem.webp',
  'Gale Titan':              '/enemies/gale_titan.webp',
  'Sky Dragon':              '/enemies/sky_dragon.webp',
  // Sky Fortress — invaders & golem variants
  'Omega Goblin':            '/enemies/omega goblin.jpg',
  'Omega Goblin Warlord':    '/enemies/Omega Goblin Warlord.jpg',
  'Ancient Eclipse Golem':   '/enemies/Ancient Eclipse Golem.jpg',
  // Sky Fortress — bosses
  'Lightning Dragon Mid':    '/enemies/lightning_dragon_mid_boss.webp',
  'Wind Djinn Boss':         '/enemies/wind_djinn_boss.webp',
  // Meadow — Forest Guardians
  'Forest Sprite':              '/enemies/Forest Sprite.jpg',
  'Forest Warden':              '/enemies/Forest Warden.jpg',
  'Grove Sentinel':             '/enemies/Grove Sentinel.jpg',
  'Ancient Forest Guardian':    '/enemies/Ancient Forest Guardian.jpg',
  // Meadow — Mountain Guardians
  'Stone Sprite':               '/enemies/Stone Sprite.jpg',
  'Mountain Warden':            '/enemies/Mountain Warden.jpg',
  'Peak Sentinel':              '/enemies/Peak Sentinel.jpg',
  'Ancient Mountain Guardian':  '/enemies/Ancient Mountain Guardian.jpg',
  // Meadow — Quarry Guardians
  'Pebble Sprite':              '/enemies/Pebble Sprite.jpg',
  'Quarry Warden':              '/enemies/Quarry Warden.jpg',
  'Boulder Sentinel':           '/enemies/Boulder Sentinel.jpg',
  'Ancient Quarry Guardian':    '/enemies/Ancient Quarry Guardian.jpg',
  // Meadow — Fishing Guardians
  'River Sprite':               '/enemies/River Sprite.jpg',
  'Fishing Warden':             '/enemies/Fishing Warden.jpg',
  'Current Sentinel':           '/enemies/Current Sentinel.jpg',
  'Ancient Fishing Guardian':   '/enemies/Ancient Fishing Guardian.jpg',
  // Meadow — Capstones
  'Meadow Colossus':            '/enemies/Meadow Colossus.jpg',
  'Ancient Meadow Keeper':      '/enemies/Ancient Meadow keeper.jpg',
  // Dragon's Lair (Zone 13)
  'Whelpling':                  '/enemies/Whelpling.jpg',
  'Dragonkin':                  '/enemies/Dragonkin.jpg',
  'Drake Guard':                '/enemies/Drake Guard.jpg',
  'Fire Drake':                 '/enemies/Fire Drake.jpg',
  'Frost Drake':                '/enemies/Frost Drake.jpg',
  'Acid Drake':                 '/enemies/Acid Drake.jpg',
  'Chaos Drake':                '/enemies/Chaos Drake.jpg',
  'Dragon Cultist':             '/enemies/Dragon Cultist.jpg',
  'Dragon Champion':            '/enemies/Dragon Champion.jpg',
  'Ancient Drake':              '/enemies/Ancient Drake.jpg',
  'Elder Dragon':               '/enemies/Elder Dragon.jpg',
  'Goblin God-Slayer':          '/enemies/Goblin God-Slayer.jpg',
  // Beyond — Combat Arena # 3J9-H88
  'Furjo Renki':                     '/enemies/Furjo renki.png',
  'Gojentaka':                       '/enemies/gojentaka.png',
  'Giest Talok, Paliden of Iserak':  '/enemies/giest talok paliden of iserak.png',
  // Beyond — The Void
  'Tarvokna, the Void Lord':         '/enemies/tarvokna the void lord.png',
};

/* ── Rarity tiers ────────────────────────────────────────────────── */
export interface RarityTier {
  name: string;
  hpMult: number;
  atkMult: number;
  defMult: number;
  rewardMult: number;
  textColor: string;
  bgColor: string;
  borderColor: string;
  glowColor: string;
  emoji: string;
}

export const RARITY_TIERS: RarityTier[] = [
  { name: 'Uncommon',     hpMult:  1.3,  atkMult:  1.3,  defMult:  1.1,  rewardMult:   1.5, textColor: 'text-slate-200',   bgColor: 'bg-slate-600/70',   borderColor: 'border-slate-400',   glowColor: 'rgba(148,163,184,0.5)', emoji: '✦'  },
  { name: 'Rare',         hpMult:  1.6,  atkMult:  1.5,  defMult:  1.2,  rewardMult:   2,   textColor: 'text-blue-300',    bgColor: 'bg-blue-800/70',    borderColor: 'border-blue-400',    glowColor: 'rgba(96,165,250,0.6)',  emoji: '✦'  },
  { name: 'Elite',        hpMult:  2.0,  atkMult:  1.8,  defMult:  1.3,  rewardMult:   2.5, textColor: 'text-green-300',   bgColor: 'bg-green-800/70',   borderColor: 'border-green-400',   glowColor: 'rgba(74,222,128,0.6)',  emoji: '⬟'  },
  { name: 'Champion',     hpMult:  2.5,  atkMult:  2.2,  defMult:  1.5,  rewardMult:   3,   textColor: 'text-teal-300',    bgColor: 'bg-teal-800/70',    borderColor: 'border-teal-400',    glowColor: 'rgba(45,212,191,0.6)',  emoji: '⬟'  },
  { name: 'Heroic',       hpMult:  3.0,  atkMult:  2.7,  defMult:  1.7,  rewardMult:   4,   textColor: 'text-cyan-300',    bgColor: 'bg-cyan-800/70',    borderColor: 'border-cyan-400',    glowColor: 'rgba(34,211,238,0.6)',  emoji: '★'  },
  { name: 'Epic',         hpMult:  4.0,  atkMult:  3.5,  defMult:  2.0,  rewardMult:   5,   textColor: 'text-purple-300',  bgColor: 'bg-purple-800/70',  borderColor: 'border-purple-400',  glowColor: 'rgba(192,132,252,0.6)', emoji: '★'  },
  { name: 'Legendary',    hpMult:  5.5,  atkMult:  4.8,  defMult:  2.4,  rewardMult:   7,   textColor: 'text-orange-300',  bgColor: 'bg-orange-800/70',  borderColor: 'border-orange-400',  glowColor: 'rgba(251,146,60,0.7)',  emoji: '★'  },
  { name: 'Mythic',       hpMult:  7.0,  atkMult:  6.2,  defMult:  2.8,  rewardMult:   9,   textColor: 'text-pink-300',    bgColor: 'bg-pink-800/70',    borderColor: 'border-pink-400',    glowColor: 'rgba(244,114,182,0.7)', emoji: '⬡'  },
  { name: 'Ancient',      hpMult:  9.0,  atkMult:  8.0,  defMult:  3.3,  rewardMult:  12,   textColor: 'text-amber-300',   bgColor: 'bg-amber-800/70',   borderColor: 'border-amber-400',   glowColor: 'rgba(251,191,36,0.7)',  emoji: '⬡'  },
  { name: 'Celestial',    hpMult: 11.0,  atkMult: 10.0,  defMult:  4.0,  rewardMult:  15,   textColor: 'text-yellow-200',  bgColor: 'bg-yellow-800/70',  borderColor: 'border-yellow-300',  glowColor: 'rgba(253,224,71,0.8)',  emoji: '✸'  },
  { name: 'Infernal',     hpMult: 14.0,  atkMult: 13.0,  defMult:  5.0,  rewardMult:  18,   textColor: 'text-red-300',     bgColor: 'bg-red-800/70',     borderColor: 'border-red-400',     glowColor: 'rgba(248,113,113,0.8)', emoji: '✸'  },
  { name: 'Abyssal',      hpMult: 17.0,  atkMult: 16.0,  defMult:  6.0,  rewardMult:  22,   textColor: 'text-indigo-300',  bgColor: 'bg-indigo-800/70',  borderColor: 'border-indigo-400',  glowColor: 'rgba(129,140,248,0.8)', emoji: '✸'  },
  { name: 'Eternal',      hpMult: 21.0,  atkMult: 20.0,  defMult:  7.5,  rewardMult:  28,   textColor: 'text-emerald-300', bgColor: 'bg-emerald-800/70', borderColor: 'border-emerald-400', glowColor: 'rgba(52,211,153,0.8)',  emoji: '✺'  },
  { name: 'Divine',       hpMult: 26.0,  atkMult: 25.0,  defMult:  9.0,  rewardMult:  35,   textColor: 'text-yellow-100',  bgColor: 'bg-yellow-700/70',  borderColor: 'border-yellow-200',  glowColor: 'rgba(254,249,195,0.9)', emoji: '✺'  },
  { name: 'Cosmic',       hpMult: 32.0,  atkMult: 30.0,  defMult: 11.0,  rewardMult:  45,   textColor: 'text-violet-200',  bgColor: 'bg-violet-800/70',  borderColor: 'border-violet-300',  glowColor: 'rgba(167,139,250,0.9)', emoji: '✺'  },
  { name: 'Primordial',   hpMult: 40.0,  atkMult: 38.0,  defMult: 13.0,  rewardMult:  55,   textColor: 'text-rose-200',    bgColor: 'bg-rose-800/70',    borderColor: 'border-rose-300',    glowColor: 'rgba(253,164,175,0.9)', emoji: '⚝'  },
  { name: 'Transcendent', hpMult: 50.0,  atkMult: 47.0,  defMult: 16.0,  rewardMult:  70,   textColor: 'text-sky-200',     bgColor: 'bg-sky-700/70',     borderColor: 'border-sky-300',     glowColor: 'rgba(125,211,252,0.9)', emoji: '⚝'  },
  { name: 'Godlike',      hpMult: 62.0,  atkMult: 58.0,  defMult: 20.0,  rewardMult:  90,   textColor: 'text-lime-200',    bgColor: 'bg-lime-700/70',    borderColor: 'border-lime-300',    glowColor: 'rgba(163,230,53,0.9)',  emoji: '⚝'  },
  { name: 'Omnipotent',   hpMult: 78.0,  atkMult: 73.0,  defMult: 25.0,  rewardMult: 120,   textColor: 'text-fuchsia-200', bgColor: 'bg-fuchsia-800/70', borderColor: 'border-fuchsia-300', glowColor: 'rgba(240,171,252,1.0)', emoji: '◈'  },
  { name: 'Apocalyptic',  hpMult: 100.0, atkMult: 95.0,  defMult: 30.0,  rewardMult: 200,   textColor: 'text-red-200',     bgColor: 'bg-red-950/90',     borderColor: 'border-red-300',     glowColor: 'rgba(254,202,202,1.0)', emoji: '◈'  },
];

// Weighted spawn chances per tier — each step roughly halves the odds.
// Total weight ~10002; overall spawn rate is 5%.
const RARITY_WEIGHTS = [5000, 2500, 1250, 625, 310, 155, 78, 39, 20, 10, 5, 3, 2, 1, 1, 1, 1, 1, 1];
const RARITY_WEIGHT_TOTAL = RARITY_WEIGHTS.reduce((a, b) => a + b, 0);

function applyRarity(enemy: EnemyStats, zoneId = 0): EnemyStats {
  if (Math.random() >= 0.05) {
    // Common enemy — apply +20% atk bonus past zone 6
    if (zoneId > 6) return { ...enemy, attack: Math.round(enemy.attack * 1.2) };
    return enemy;
  }
  let roll = Math.random() * RARITY_WEIGHT_TOTAL;
  let tierIdx = 0;
  for (let i = 0; i < RARITY_WEIGHTS.length; i++) {
    roll -= RARITY_WEIGHTS[i];
    if (roll <= 0) { tierIdx = i; break; }
  }
  const tier = RARITY_TIERS[tierIdx];
  const hp = Math.round(enemy.maxHp * tier.hpMult);
  const shieldAmt = tierIdx >= 8 ? Math.round(hp * 0.25) : undefined;
  return {
    ...enemy,
    hp,
    maxHp: hp,
    attack:  Math.round(enemy.attack  * tier.atkMult),
    defense: Math.round(enemy.defense * tier.defMult),
    rarityTier: tierIdx,
    rewardMult: tier.rewardMult,
    // Special abilities — cumulative by tier
    deflectChance: 0.15,                             // Tier 0+  Hardened: 15% deflect per hit
    canEnrage:     tierIdx >= 2 ? true : undefined,  // Tier 2+  Enrage: ×1.5 atk at ≤50% HP
    counterChance: tierIdx >= 4 ? 0.30 : undefined,  // Tier 4+  Counterattack: 30% riposte
    armorPierce:   tierIdx >= 6 ? 0.50 : undefined,  // Tier 6+  Armor Pierce: bypass 50% defense
    shield:        shieldAmt,                         // Tier 8+  Fortified Shield: absorbs 25% maxHp
    maxShield:     shieldAmt,
  };
}

export function getZoneName(zoneId: number): string {
  if (zoneId === BEYOND_ARENA_ID) return 'Combat Arena # 3J9-H88';
  if (zoneId === VOID_ZONE_ID) return 'The Void';
  if (zoneId === TRAINING_DUMMY_ZONE_ID) return 'Training Ground';
  return ZONES[zoneId]?.name ?? 'Unknown';
}

export function zoneBaseLevel(zoneId: number): number {
  if (zoneId === 0) return 0;
  if (zoneId === 100) return 0; // Beyond Arena — baseLevel IS the level
  if (zoneId === TRAINING_DUMMY_ZONE_ID) return 0;
  if (zoneId <= 6) return Math.round(25 * Math.pow(2, zoneId - 1));
  // After zone 6 (base 800), grow linearly by +250 per zone for a gradual arc
  return 800 + (zoneId - 6) * 250;
}

/** +9% HP per level above 1000 */
function hpLevelMult(level: number): number {
  return 1 + Math.max(0, level - 1000) * 0.09;
}

function zoneAtkMult(zoneId: number): number {
  if (zoneId <= 0)  return 3.85;
  if (zoneId <= 2)  return 5.5;
  if (zoneId <= 5)  return 7.7;
  if (zoneId <= 10) return 11.5;
  return 15.73;
}

/** Zone HP multiplier — makes enemies progressively tankier so fights last multiple hits */
function zoneHpMult(zoneId: number): number {
  if (zoneId <= 0)  return 1.0;
  if (zoneId <= 2)  return 1.8;
  if (zoneId <= 5)  return 3.0;
  if (zoneId <= 10) return 5.0;
  return 8.0;
}

const VOID_SHADE_NAME = 'Void Shade of DracSinisteR';

function spawnVoidShade(): EnemyStats {
  const level = 4 + Math.floor(Math.random() * 4); // 4–7, same tier as Dark Woods
  const hp = Math.round((15 + level * 5 + Math.random() * 5) * 1.05 * 3);
  return {
    name: VOID_SHADE_NAME,
    emoji: '👤',
    category: 'humanoid',
    level,
    hp, maxHp: hp,
    attack:  Math.round((6 + level * 3) * 2.75),
    defense: Math.round(2 + level * 0.6),
    rewardMult: 100,
  };
}

export function spawnPitEnemy(wave: number, killedEnemyNames: string[]): EnemyStats {
  const eligible = killedEnemyNames.filter(n => n !== VOID_SHADE_NAME);
  const pool = eligible.length > 0 ? eligible : [ALL_ENEMY_TEMPLATES[0].name];
  const name = pool[Math.floor(Math.random() * pool.length)];
  const template = ALL_ENEMY_TEMPLATES.find(t => t.name === name) ?? ALL_ENEMY_TEMPLATES[0];
  const level = Math.max(1, wave);
  const hp = Math.round((15 + level * 5) * 1.05 * 3 * hpLevelMult(level));
  return {
    name: template.name,
    emoji: template.emoji,
    category: template.category,
    level,
    hp,
    maxHp: hp,
    attack: Math.round((6 + level * 3) * 5.0),
    defense: Math.round(2 + level * 0.6),
  };
}

export function spawnEnemyByName(name: string, killCounts: Record<string, number> = {}, zoneId = 0): EnemyStats {
  const template = ALL_ENEMY_TEMPLATES.find(t => t.name === name) ?? ALL_ENEMY_TEMPLATES[0];
  const variance = Math.floor(Math.random() * (template.levelVariance + 1));
  const killBonus = Math.floor((killCounts[template.name] ?? 0) / 500);
  const level = zoneBaseLevel(zoneId) + template.baseLevel + variance + killBonus;
  const hp = Math.round((15 + level * 5 + Math.random() * 5) * 1.05 * 3 * hpLevelMult(level) * zoneHpMult(zoneId));
  return applyRarity({
    name: template.name, emoji: template.emoji, category: template.category, level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * zoneAtkMult(zoneId)),
    defense: Math.round(2 + level * 0.6),
  }, zoneId);
}

function spawnHauntedCastleMidBoss(name: 'Lightning Master Mid' | 'Water Summoner Mid'): EnemyStats {
  const level = 30;
  const baseHp = Math.round((15 + level * 5 + 2.5) * 1.05 * 3);
  const hp = baseHp * 100;
  return {
    name, emoji: name === 'Lightning Master Mid' ? '⚡' : '💧', category: 'humanoid', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 4.0),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '⚔ MID BOSS', rewardMult: 50,
  };
}

function spawnHauntedCastleBoss(): EnemyStats {
  const level = 150;
  const hp = 300_000;
  return {
    name: 'Dragon Lord Boss', emoji: '🐉', category: 'humanoid', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 4.0),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '💀 ZONE BOSS', rewardMult: 200,
  };
}

function spawnGraveyardMidBoss(name: 'Bone Priest Mid' | 'Reaper Mid'): EnemyStats {
  const level = 18;
  const baseHp = Math.round((15 + level * 5 + 2.5) * 1.05 * 3);
  const hp = baseHp * 100;
  return {
    name, emoji: name === 'Bone Priest Mid' ? '💀' : '☠️', category: 'undead', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 3.5),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '⚔ MID BOSS', rewardMult: 50,
  };
}

function spawnGraveyardBoss(): EnemyStats {
  const level = 85;
  const hp = 100_000;
  return {
    name: 'Skeletal Mage Boss', emoji: '🧙', category: 'undead', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 3.5),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '💀 ZONE BOSS', rewardMult: 200,
  };
}

function spawnDarkCaveMidBoss(name: 'Crimson Bat Mid' | 'Bat Goddess Mid'): EnemyStats {
  const level = 10;
  const baseHp = Math.round((15 + level * 5 + 2.5) * 1.05 * 3);
  const hp = baseHp * 100;
  return {
    name, emoji: '🦇', category: 'beast', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 3.5),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '⚔ MID BOSS', rewardMult: 50,
  };
}

function spawnDarkCaveBoss(): EnemyStats {
  const level = 33;
  const hp = 50_000;
  return {
    name: 'Bat Goddess Boss', emoji: '🦇', category: 'beast', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 3.5),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '💀 ZONE BOSS', rewardMult: 200,
  };
}

function spawnDarkWoodsMidBoss(): EnemyStats {
  const name = 'Goblin Wolf Rider Mid';
  const level = 3;
  const baseHp = Math.round((15 + level * 5 + 2.5) * 1.05 * 3);
  const hp = baseHp * 100;
  return {
    name, emoji: '🐺', category: 'humanoid', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 2.5),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '⚔ MID BOSS', rewardMult: 50,
  };
}

function spawnDarkWoodsFinalBoss(): EnemyStats {
  const level = 20;
  const hp = 10_000;
  return {
    name: 'Goblin Wolf Rider Boss', emoji: '🐺', category: 'humanoid', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 2.5),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '💀 ZONE BOSS', rewardMult: 200,
  };
}

type DemonRealmMidName = 'Greater Hellhound' | 'Greater Hell Wyvern' | 'Infernal Drake Enraged' | 'Succubus Coven';

function spawnDemonRealmMidBoss(name: DemonRealmMidName): EnemyStats {
  const levelMap: Record<DemonRealmMidName, number> = {
    'Greater Hellhound':      26,
    'Succubus Coven':         28,
    'Greater Hell Wyvern':    30,
    'Infernal Drake Enraged': 32,
  };
  const emojiMap: Record<DemonRealmMidName, string> = {
    'Greater Hellhound':      '🐕',
    'Succubus Coven':         '🌹',
    'Greater Hell Wyvern':    '🐉',
    'Infernal Drake Enraged': '🐉',
  };
  const level = levelMap[name];
  const baseHp = Math.round((15 + level * 5 + 2.5) * 1.05 * 3);
  const hp = baseHp * 100;
  return {
    name, emoji: emojiMap[name], category: 'demon', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 4.0),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '⚔ MID BOSS', rewardMult: 50,
  };
}

function spawnDemonRealmBoss(): EnemyStats {
  const level = 200;
  const hp = 450_000;
  return {
    name: 'Greater Chaos Spawn', emoji: '🔮', category: 'demon', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 4.0),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '💀 ZONE BOSS', rewardMult: 200,
  };
}

type FrozenTundraMidName = 'Zombie Polar Bear' | 'Greater Ice Sprite' | 'Polar Revenant Mid' | 'Undead Dragon';

function spawnFrozenTundraMidBoss(name: FrozenTundraMidName): EnemyStats {
  const levelMap: Record<FrozenTundraMidName, number> = {
    'Zombie Polar Bear':  40,
    'Greater Ice Sprite': 44,
    'Polar Revenant Mid': 48,
    'Undead Dragon':      50,
  };
  const emojiMap: Record<FrozenTundraMidName, string> = {
    'Zombie Polar Bear':  '🐻',
    'Greater Ice Sprite': '❄️',
    'Polar Revenant Mid': '💀',
    'Undead Dragon':      '🐉',
  };
  const catMap: Record<FrozenTundraMidName, string> = {
    'Zombie Polar Bear':  'undead',
    'Greater Ice Sprite': 'beast',
    'Polar Revenant Mid': 'undead',
    'Undead Dragon':      'undead',
  };
  const level = levelMap[name];
  const baseHp = Math.round((15 + level * 5 + 2.5) * 1.05 * 3);
  const hp = baseHp * 100;
  return {
    name, emoji: emojiMap[name], category: catMap[name] as 'undead' | 'beast', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 4.0),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '⚔ MID BOSS', rewardMult: 50,
  };
}

function spawnFrozenTundraBoss(): EnemyStats {
  const level = 350;
  const hp = 600_000;
  return {
    name: 'Greater Permafrost Wyrm', emoji: '🐍', category: 'beast', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 4.0),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '💀 ZONE BOSS', rewardMult: 200,
  };
}

function spawnVolcanicCraterMidBoss(): EnemyStats {
  const level = 64;
  const baseHp = Math.round((15 + level * 5 + 2.5) * 1.05 * 3);
  const hp = baseHp * 100;
  return {
    name: 'Volcanic Hydra Mid', emoji: '🐉', category: 'beast', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 4.5),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '⚔ MID BOSS', rewardMult: 50,
  };
}

function spawnVolcanicCraterBoss(): EnemyStats {
  const level = 500;
  const hp = 750_000;
  return {
    name: 'Volcanic Hydra Boss', emoji: '🐉', category: 'beast', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 4.5),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '💀 ZONE BOSS', rewardMult: 200,
  };
}

function spawnSunkenRuinsMidBoss(): EnemyStats {
  const level = 83;
  const baseHp = Math.round((15 + level * 5 + 2.5) * 1.05 * 3);
  const hp = baseHp * 100;
  return {
    name: 'Deep One Mystic Mid', emoji: '🦑', category: 'beast', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 4.5),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '⚔ MID BOSS', rewardMult: 50,
  };
}

function spawnSunkenRuinsBoss(): EnemyStats {
  const level = 650;
  const hp = 900_000;
  return {
    name: 'Deep Reaper Boss', emoji: '💀', category: 'undead', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 4.5),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '💀 ZONE BOSS', rewardMult: 200,
  };
}

function spawnCursedSwampMidBoss(): EnemyStats {
  const level = 108;
  const baseHp = Math.round((15 + level * 5 + 2.5) * 1.05 * 3);
  const hp = baseHp * 100;
  return {
    name: 'Cursed Turtle Mid', emoji: '🐢', category: 'beast', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 4.5),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '⚔ MID BOSS', rewardMult: 50,
  };
}

function spawnCursedSwampBoss(): EnemyStats {
  const level = 800;
  const hp = 1_100_000;
  return {
    name: 'Swamp Witch Boss', emoji: '🧙', category: 'humanoid', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 4.5),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '💀 ZONE BOSS', rewardMult: 200,
  };
}

function spawnSkyFortressMidBoss(): EnemyStats {
  const level = 230;
  const baseHp = Math.round((15 + level * 5 + 2.5) * 1.05 * 3);
  const hp = baseHp * 100;
  return {
    name: 'Lightning Dragon Mid', emoji: '🐉', category: 'beast', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 5.0),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '⚔ MID BOSS', rewardMult: 50,
  };
}

function spawnSkyFortressBoss(): EnemyStats {
  const level = 1250;
  const hp = 1_700_000;
  return {
    name: 'Wind Djinn Boss', emoji: '⚡', category: 'demon', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 5.0),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '💀 ZONE BOSS', rewardMult: 200,
  };
}

function spawnCrystalCavernMidBoss(): EnemyStats {
  const level = 185;
  const baseHp = Math.round((15 + level * 5 + 2.5) * 1.05 * 3);
  const hp = baseHp * 100;
  return {
    name: 'Ruby Colossus Mid', emoji: '🔴', category: 'beast', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 4.5),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '⚔ MID BOSS', rewardMult: 50,
  };
}

function spawnCrystalCavernBoss(): EnemyStats {
  const level = 1100;
  const hp = 1_500_000;
  return {
    name: 'Diamond Titan Boss', emoji: '💎', category: 'beast', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 4.5),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '💀 ZONE BOSS', rewardMult: 200,
  };
}

function spawnShadowRealmMidBoss(): EnemyStats {
  const level = 142;
  const baseHp = Math.round((15 + level * 5 + 2.5) * 1.05 * 3);
  const hp = baseHp * 100;
  return {
    name: 'Umbra Dragon Mid', emoji: '🐉', category: 'demon', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 4.5),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '⚔ MID BOSS', rewardMult: 50,
  };
}

function spawnShadowRealmBoss(): EnemyStats {
  const level = 950;
  const hp = 1_300_000;
  return {
    name: 'Oblivion Fiend Lord Boss', emoji: '👹', category: 'demon', level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * 4.5),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '💀 ZONE BOSS', rewardMult: 200,
  };
}

function spawnGenericZoneBoss(zoneId: number): EnemyStats {
  const templates = ZONE_ENEMIES[zoneId] ?? ZONE_ENEMIES[20];
  const template = templates[Math.floor(Math.random() * templates.length)];
  const level = zoneBaseLevel(zoneId) + template.baseLevel + 5;
  const baseHp = Math.round((15 + level * 5 + 2.5) * 1.05 * 3);
  const hp = baseHp * 500;
  return {
    name: `${template.name} Lord`, emoji: template.emoji, category: template.category, level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * zoneAtkMult(zoneId)),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '💀 ZONE BOSS', rewardMult: 200,
  };
}

function spawnGenericMidBoss(zoneId: number): EnemyStats {
  const templates = ZONE_ENEMIES[zoneId] ?? ZONE_ENEMIES[20];
  const template = templates[Math.floor(Math.random() * templates.length)];
  const level = zoneBaseLevel(zoneId) + template.baseLevel + 2;
  const baseHp = Math.round((15 + level * 5 + 2.5) * 1.05 * 3);
  const hp = baseHp * 100;
  return {
    name: `${template.name} Champion`, emoji: template.emoji, category: template.category, level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * zoneAtkMult(zoneId)),
    defense: Math.round(2 + level * 0.6),
    isBoss: true, bossLabel: '⚔ MID BOSS', rewardMult: 50,
  };
}

export function spawnEnemy(zoneId: number, killsInZone: number, killCounts: Record<string, number> = {}, levelOverride?: number): EnemyStats {
  const killsToAdvance = ZONES[zoneId]?.killsToAdvance ?? Infinity;

  // Zone boss: always the very last enemy of the zone (must be defeated to advance)
  if (isFinite(killsToAdvance) && killsInZone >= killsToAdvance - 1) {
    if (zoneId === 0) return spawnDarkWoodsFinalBoss();
    if (zoneId === 1) return spawnDarkCaveBoss();
    if (zoneId === 2) return spawnGraveyardBoss();
    if (zoneId === 3) return spawnHauntedCastleBoss();
    if (zoneId === 4) return spawnDemonRealmBoss();
    if (zoneId === 5) return spawnFrozenTundraBoss();
    if (zoneId === 6) return spawnVolcanicCraterBoss();
    if (zoneId === 7) return spawnSunkenRuinsBoss();
    if (zoneId === 8) return spawnCursedSwampBoss();
    if (zoneId === 9)  return spawnShadowRealmBoss();
    if (zoneId === 10) return spawnCrystalCavernBoss();
    if (zoneId === 11) return spawnSkyFortressBoss();
    return spawnGenericZoneBoss(zoneId);
  }

  // Mid-boss: 0.01% chance on any normal kill
  if (Math.random() < 0.0001) {
    if (zoneId === 0) return spawnDarkWoodsMidBoss();
    if (zoneId === 1) return spawnDarkCaveMidBoss(Math.random() < 0.5 ? 'Crimson Bat Mid' : 'Bat Goddess Mid');
    if (zoneId === 2) return spawnGraveyardMidBoss(Math.random() < 0.5 ? 'Bone Priest Mid' : 'Reaper Mid');
    if (zoneId === 3) return spawnHauntedCastleMidBoss(Math.random() < 0.5 ? 'Lightning Master Mid' : 'Water Summoner Mid');
    if (zoneId === 4) {
      const midNames: DemonRealmMidName[] = ['Greater Hellhound', 'Greater Hell Wyvern', 'Infernal Drake Enraged', 'Succubus Coven'];
      return spawnDemonRealmMidBoss(midNames[Math.floor(Math.random() * 4)]);
    }
    if (zoneId === 5) {
      const midNames: FrozenTundraMidName[] = ['Zombie Polar Bear', 'Greater Ice Sprite', 'Polar Revenant Mid', 'Undead Dragon'];
      return spawnFrozenTundraMidBoss(midNames[Math.floor(Math.random() * 4)]);
    }
    if (zoneId === 6) return spawnVolcanicCraterMidBoss();
    if (zoneId === 7) return spawnSunkenRuinsMidBoss();
    if (zoneId === 8) return spawnCursedSwampMidBoss();
    if (zoneId === 9)  return spawnShadowRealmMidBoss();
    if (zoneId === 10) return spawnCrystalCavernMidBoss();
    if (zoneId === 11) return spawnSkyFortressMidBoss();
    return spawnGenericMidBoss(zoneId);
  }

  // Normal enemy
  if (zoneId === 0) {
    // 0.0001% chance: secret Void Shade of DracSinisteR
    if (Math.random() < 0.000001) return spawnVoidShade();
    const pool = ZONE_ENEMIES[0];
    const template = pool[Math.floor(Math.random() * pool.length)];
    const killBonus = Math.floor((killCounts[template.name] ?? 0) / 500);
    const level = zoneBaseLevel(0) + template.baseLevel + Math.floor(Math.random() * (template.levelVariance + 1)) + killBonus;
    const hp = Math.round((15 + level * 5 + Math.random() * 5) * 1.05 * 3 * hpLevelMult(level) * zoneHpMult(0));
    return applyRarity({
      name: template.name, emoji: template.emoji, category: template.category, level,
      hp, maxHp: hp,
      attack: Math.round((6 + level * 3) * zoneAtkMult(0)),
      defense: Math.round(2 + level * 0.6),
    }, 0);
  }
  // Training Ground — Training Dummy
  if (zoneId === TRAINING_DUMMY_ZONE_ID) {
    const kills = killCounts['Training Dummy'] ?? 0;
    const level = 1 + Math.floor(kills / 500);
    return {
      name: 'Training Dummy',
      emoji: '🪆',
      category: 'humanoid',
      level,
      hp: level,
      maxHp: level,
      attack: 1,
      defense: 1,
      noAttack: true,
    };
  }

  // The Void — always Tarvokna
  if (zoneId === VOID_ZONE_ID) {
    const level = VOID_BOSS.baseLevel;
    const hp = Math.round((15 + level * 5 + Math.random() * 5) * 1.05 * 3 * hpLevelMult(level));
    return applyRarity({
      name: VOID_BOSS.name, emoji: VOID_BOSS.emoji, category: VOID_BOSS.category, level,
      hp, maxHp: hp,
      attack: Math.round((6 + level * 3) * 5.0),
      defense: Math.round(2 + level * 0.6),
    }, zoneId);
  }

  // Beyond Arena — random fighter, fixed level
  if (zoneId === BEYOND_ARENA_ID) {
    const fighter = BEYOND_ARENA_FIGHTERS[Math.floor(Math.random() * BEYOND_ARENA_FIGHTERS.length)];
    const level = fighter.baseLevel;
    const hp = Math.round((15 + level * 5 + Math.random() * 5) * 1.05 * 3 * hpLevelMult(level));
    return applyRarity({
      name: fighter.name, emoji: fighter.emoji, category: fighter.category, level,
      hp, maxHp: hp,
      attack: Math.round((6 + level * 3) * 5.0),
      defense: Math.round(2 + level * 0.6),
    }, zoneId);
  }

  const templates = ZONE_ENEMIES[zoneId] ?? ZONE_ENEMIES[20];
  const template = templates[Math.floor(Math.random() * templates.length)];
  const variance = Math.floor(Math.random() * (template.levelVariance + 1));
  const killBonus = Math.floor((killCounts[template.name] ?? 0) / 500);
  const level = levelOverride ?? (zoneBaseLevel(zoneId) + template.baseLevel + variance + killBonus);
  const hp = Math.round((15 + level * 5 + Math.random() * 5) * 1.05 * 3 * hpLevelMult(level) * zoneHpMult(zoneId));
  return applyRarity({
    name: template.name, emoji: template.emoji, category: template.category, level,
    hp, maxHp: hp,
    attack: Math.round((6 + level * 3) * zoneAtkMult(zoneId)),
    defense: Math.round(2 + level * 0.6),
  }, zoneId);
}

/* ── Gear tiers (0–1000) ────────────────────────────────────────── */
export interface WeaponInfo    { tier: number; name: string; emoji: string; attackBonus: number; cost: number; matCost?: number; goldCost?: number; }
export interface ArmorInfo     { tier: number; name: string; emoji: string; defenseBonus: number; cost: number; matCost?: number; goldCost?: number; }
export interface AccessoryInfo { tier: number; name: string; emoji: string; hpBonus: number; cost: number; matCost?: number; goldCost?: number; }

const WPN_PFX  = ['Wooden','Stone','Iron','Steel','Silver','Enchanted','Mithril','Eldritch','Flame','Frost','Thunder','Dragon','Ancient','Legendary','Celestial','Divine','Transcendent','Omnipotent','Void','Omega'];
const WPN_SFX  = ['Club','Blade','Sword','Axe','Lance','Dagger','Scimitar','Mace','Halberd','Spear'];
const WPN_EMO  = ['🪵','🗡️','⚔️','🪓','✨','🔥','❄️','⚡','🌑','🏆'];

const ARM_PFX  = ['Tattered','Rough','Leather','Chain','Scale','Silver','Mithril','Shadow','Flame','Frost','Thunder','Dragon','Ancient','Legendary','Celestial','Divine','Transcendent','Omnipotent','Void','Omega'];
const ARM_SFX  = ['Vest','Mail','Armor','Plate','Scale','Coat','Hide','Robe','Shell','Mantle'];
const ARM_EMO  = ['🧶','🦺','🔗','🛡️','🐲','❄️','🔥','💫','🌑','⭐'];

const ACC_PFX  = ['Health','Iron','Silver','Mithril','Gold','Enchanted','Ancient','Shadow','Flame','Frost','Thunder','Dragon','Legendary','Celestial','Divine','Transcendent','Void','Chaos','Omega','Absolute'];
const ACC_SFX  = ['Charm','Amulet','Pendant','Talisman','Stone','Crystal','Orb','Ring','Gem','Core'];
const ACC_EMO  = ['○','🔴','🪬','💎','🏮','⭐','🌟','💫','🔮','🌈'];

// Sky Forge names — tiers 101-1000 (s = tier - 100, range 1-900)
const SKY_WPN_PFX = ['Sky','Storm','Astral','Cosmic','Nova','Solar','Lunar','Ethereal','Radiant','Arcane','Rune','Prime','Apex','Zenith','Ultra','Hyper','Titan','Celestial','Empyrean','Absolute'];
const SKY_ARM_PFX = ['Sky','Astral','Storm','Cosmic','Solar','Lunar','Radiant','Ethereal','Sacred','Arcane','Divine','Prime','Apex','Zenith','Ultra','Hyper','Titan','Celestial','Empyrean','Absolute'];
const SKY_ACC_PFX = ['Sky','Astral','Storm','Cosmic','Solar','Nova','Radiant','Ethereal','Sacred','Arcane','Rune','Prime','Apex','Zenith','Ultra','Hyper','Titan','Celestial','Empyrean','Absolute'];
const SKY_EMO_WPN = ['✨','⭐','🌟','💫','🌠','☄️','🔮','💥','🌌','🏆'];
const SKY_EMO_ARM = ['✨','⭐','🌟','💫','🌠','☄️','🔮','💥','🌌','🛡️'];
const SKY_EMO_ACC = ['✨','⭐','🌟','💫','🌠','☄️','🔮','💥','🌌','🌈'];

function itemCost(t: number): number { return Math.round((25 * t + 5 * t * t) * 100); }
function skyMatCost(s: number): number { return Math.min(Number.MAX_SAFE_INTEGER, Math.round(100 * Math.pow(2, s - 1))); }
function skyGoldCost(s: number): number { return Math.min(Number.MAX_SAFE_INTEGER, Math.round(1_000_000 * Math.pow(2, s - 1))); }

function genWeapon(t: number): WeaponInfo {
  if (t === 0) return { tier: 0, name: 'Bare Hands', emoji: '✊', attackBonus: 0, cost: 0 };
  if (t <= 100) {
    const i = t - 1;
    return {
      tier: t,
      name: `${WPN_PFX[Math.floor(i / 5)]} ${WPN_SFX[i % 10]}`,
      emoji: WPN_EMO[Math.floor(i / 10) % 10],
      attackBonus: Math.round(t * 4 + Math.pow(t, 1.6) * 0.5),
      cost: itemCost(t),
    };
  }
  const s = t - 100;
  return {
    tier: t,
    name: `${SKY_WPN_PFX[Math.floor((s - 1) / 45)]} ${WPN_SFX[(s - 1) % 10]}`,
    emoji: SKY_EMO_WPN[Math.floor((s - 1) / 90) % 10],
    attackBonus: Math.round((t * 4 + Math.pow(t, 1.6) * 0.5) * 10),
    cost: 0, matCost: skyMatCost(s), goldCost: skyGoldCost(s),
  };
}

function genArmor(t: number): ArmorInfo {
  if (t === 0) return { tier: 0, name: 'Rags', emoji: '🧶', defenseBonus: 0, cost: 0 };
  if (t <= 100) {
    const i = t - 1;
    return {
      tier: t,
      name: `${ARM_PFX[Math.floor(i / 5)]} ${ARM_SFX[i % 10]}`,
      emoji: ARM_EMO[Math.floor(i / 10) % 10],
      defenseBonus: Math.round(t * 3 + Math.pow(t, 1.6) * 0.3),
      cost: itemCost(t),
    };
  }
  const s = t - 100;
  return {
    tier: t,
    name: `${SKY_ARM_PFX[Math.floor((s - 1) / 45)]} ${ARM_SFX[(s - 1) % 10]}`,
    emoji: SKY_EMO_ARM[Math.floor((s - 1) / 90) % 10],
    defenseBonus: Math.round((t * 3 + Math.pow(t, 1.6) * 0.3) * 10),
    cost: 0, matCost: skyMatCost(s), goldCost: skyGoldCost(s),
  };
}

function genAccessory(t: number): AccessoryInfo {
  if (t === 0) return { tier: 0, name: 'None', emoji: '○', hpBonus: 0, cost: 0 };
  if (t <= 100) {
    const i = t - 1;
    return {
      tier: t,
      name: `${ACC_PFX[Math.floor(i / 5)]} ${ACC_SFX[i % 10]}`,
      emoji: ACC_EMO[Math.floor(i / 10) % 10],
      hpBonus: Math.round(t * 12 + Math.pow(t, 1.5) * 1.5),
      cost: itemCost(t),
    };
  }
  const s = t - 100;
  return {
    tier: t,
    name: `${SKY_ACC_PFX[Math.floor((s - 1) / 45)]} ${ACC_SFX[(s - 1) % 10]}`,
    emoji: SKY_EMO_ACC[Math.floor((s - 1) / 90) % 10],
    hpBonus: Math.round((t * 12 + Math.pow(t, 1.5) * 1.5) * 10),
    cost: 0, matCost: skyMatCost(s), goldCost: skyGoldCost(s),
  };
}

export const WEAPONS:     WeaponInfo[]    = Array.from({ length: 1001 }, (_, i) => genWeapon(i));
export const ARMORS:      ArmorInfo[]     = Array.from({ length: 1001 }, (_, i) => genArmor(i));
export const ACCESSORIES: AccessoryInfo[] = Array.from({ length: 1001 }, (_, i) => genAccessory(i));

export const MAX_POTIONS = 3;

export interface PotionTier { tier: number; restore: number; cost: number; label: string; emoji: string; minLevel: number; upgradeFrom: number; }
export const POTION_TIERS: PotionTier[] = [
  { tier: 1, label: 'HP Potion',       emoji: '🧪', restore:    500, cost:    50, minLevel:    1, upgradeFrom:   0 },
  { tier: 2, label: 'Mid HP Potion',   emoji: '🍶', restore:   2500, cost:  1000, minLevel:  300, upgradeFrom: 100 },
  { tier: 3, label: 'Large HP Potion', emoji: '⚗️',  restore:  10000, cost: 10000, minLevel: 1001, upgradeFrom: 100 },
  { tier: 4, label: 'Super HP Potion', emoji: '🔮', restore: 100000, cost: 100000, minLevel: 5000, upgradeFrom: 100 },
];
export function getPotionTier(playerLevel: number): PotionTier {
  if (playerLevel >= 5000) return POTION_TIERS[3];
  if (playerLevel >= 1001) return POTION_TIERS[2];
  if (playerLevel >= 300)  return POTION_TIERS[1];
  return                          POTION_TIERS[0];
}
export function getPotionCount(player: { potions: number; midPotions?: number; largePotions?: number; superPotions?: number }, tier: number): number {
  if (tier === 4) return player.superPotions ?? 0;
  if (tier === 3) return player.largePotions ?? 0;
  if (tier === 2) return player.midPotions ?? 0;
  return player.potions;
}

export const POTION_COST    = 50;
export const POTION_RESTORE = 500;

/* ── Field Gathering Nodes ─────────────────────────────────────────── */
export type GatherNodeKey = 'forest' | 'mountain' | 'quarry' | 'fishing';

export const GATHER_NODE_INFO: Record<GatherNodeKey, { label: string; resource: string; emoji: string; color: string; glow: string }> = {
  forest:   { label: 'Forest',   resource: 'Wood',   emoji: '🌲', color: '#4ade80', glow: 'rgba(74,222,128,0.6)'  },
  mountain: { label: 'Mountain', resource: 'Ore',    emoji: '⛰️', color: '#94a3b8', glow: 'rgba(148,163,184,0.6)' },
  quarry:   { label: 'Quarry',   resource: 'Stone',  emoji: '🪨', color: '#fb923c', glow: 'rgba(251,146,60,0.6)'  },
  fishing:  { label: 'Fishing',  resource: 'Fish',   emoji: '🐟', color: '#38bdf8', glow: 'rgba(56,189,248,0.6)'  },
};

export const FIELD_NODE_TIERS = [
  { tier: 1,  min:   5, max:  11, label: 'Crude',     color: '#94a3b8' },
  { tier: 2,  min:  10, max:  21, label: 'Rough',     color: '#4ade80' },
  { tier: 3,  min:  16, max:  29, label: 'Common',    color: '#60a5fa' },
  { tier: 4,  min:  21, max:  37, label: 'Sturdy',    color: '#a78bfa' },
  { tier: 5,  min:  29, max:  46, label: 'Fine',      color: '#f59e0b' },
  { tier: 6,  min:  37, max:  59, label: 'Rich',      color: '#fb923c' },
  { tier: 7,  min:  46, max:  78, label: 'Prime',     color: '#e879f9' },
  { tier: 8,  min:  62, max: 104, label: 'Legendary', color: '#fde047' },
  { tier: 9,  min:  83, max: 144, label: 'Ancient',   color: '#fde047' },
  { tier: 10, min: 117, max: 195, label: 'Mythic',    color: '#f1f5f9' },
];

export function rollFieldNodeTier(gatherLevel: number = 1, rarityBonus: number = 0): number {
  // rarityBonus (decimal) shifts the roll downward so higher tiers become more likely
  const r = Math.max(0, Math.random() - rarityBonus);
  let base: number;
  if (r < 0.0002) base = 8;
  else if (r < 0.001)  base = 7;
  else if (r < 0.003)  base = 6;
  else if (r < 0.010)  base = 5;
  else if (r < 0.030)  base = 4;
  else if (r < 0.070)  base = 3;
  else if (r < 0.150)  base = 2;
  else base = 1;
  // Every 10 gathering levels shifts the tier floor up by 1 (capped at 10)
  const levelBonus = Math.floor((gatherLevel - 1) / 10);
  return Math.min(10, base + levelBonus);
}

export interface FieldDropItem {
  key: string;
  label: string;
  emoji: string;
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'very_rare' | 'scarce' | 'ultra_rare' | 'mythic' | 'ancient' | 'legendary';
  color: string;
  weight: number;
  minQty: number;
  maxQty: number;
}

export const FIELD_DROP_RARITY_COLORS: Record<string, string> = {
  common:     '#94a3b8',
  uncommon:   '#4ade80',
  rare:       '#60a5fa',
  epic:       '#a78bfa',
  very_rare:  '#e879f9',
  scarce:     '#f59e0b',
  ultra_rare: '#fb923c',
  mythic:     '#f87171',
  ancient:    '#fde047',
  legendary:  '#f1f5f9',
};

// Display drop rate label per rarity tier
// T1=99% · T2-T10 share the remaining 1%, increasingly rare
// Last 3 tiers (mythic/ancient/legendary) are super super rare
export const FIELD_DROP_RATES: Record<string, string> = {
  common:      '99%',
  uncommon:   '0.50%',
  rare:       '0.25%',
  epic:       '0.12%',
  very_rare:  '0.07%',
  scarce:     '0.035%',
  ultra_rare: '0.015%',
  mythic:     '0.005%',
  ancient:    '0.003%',
  legendary:  '0.002%',
};

// 10 items per node — T1 (wood/ore/stone/fish) = exactly 99%, T2-T10 share remaining 1%
// New distribution: T2-T7 share 0.9975%, T8-T10 are super super rare (0.0025% total)
// Cumulative weights: 0.99000 | 0.99500 | 0.99750 | 0.99870 | 0.99940 | 0.99975
//                     0.99990 | 0.99995 | 0.99998 | 1.00000
// T2+ trigger a popup; T5+ (very_rare and above) announce to world chat
export const FIELD_NODE_DROPS: Record<GatherNodeKey, FieldDropItem[]> = {
  forest: [
    { key: 'rough_lumber',     label: 'Wood',              emoji: '🪵', rarity: 'common',     color: '#94a3b8', weight: 0.99000, minQty: 8, maxQty: 20 },
    { key: 'forest_herb',      label: 'Forest Herb',       emoji: '🌿', rarity: 'uncommon',   color: '#4ade80', weight: 0.99500, minQty: 2, maxQty: 5  },
    { key: 'dusk_mushroom',    label: 'Dusk Mushroom',     emoji: '🍄', rarity: 'rare',       color: '#60a5fa', weight: 0.99750, minQty: 1, maxQty: 3  },
    { key: 'bloodbloom',       label: 'Bloodbloom',        emoji: '🌸', rarity: 'epic',       color: '#a78bfa', weight: 0.99870, minQty: 1, maxQty: 2  },
    { key: 'beast_claw',       label: 'Beast Claw',        emoji: '🐾', rarity: 'very_rare',  color: '#e879f9', weight: 0.99940, minQty: 1, maxQty: 1  },
    { key: 'ancient_bark',     label: 'Ancient Bark',      emoji: '🌳', rarity: 'scarce',     color: '#f59e0b', weight: 0.99975, minQty: 1, maxQty: 1  },
    { key: 'wisp_essence',     label: 'Wisp Essence',      emoji: '💫', rarity: 'ultra_rare', color: '#fb923c', weight: 0.99990, minQty: 1, maxQty: 1  },
    { key: 'bone_fungus',      label: 'Bone Fungus',       emoji: '🦴', rarity: 'mythic',     color: '#f87171', weight: 0.99995, minQty: 1, maxQty: 1  },
    { key: 'shadowwood_heart', label: 'Shadowwood Heart',  emoji: '🌑', rarity: 'ancient',    color: '#fde047', weight: 0.99998, minQty: 1, maxQty: 1  },
    { key: 'forest_god_tear',  label: "Forest God's Tear", emoji: '☄️', rarity: 'legendary',  color: '#f1f5f9', weight: 1.00000, minQty: 1, maxQty: 1  },
  ],
  mountain: [
    { key: 'iron_chunk',       label: 'Ore',               emoji: '🪨', rarity: 'common',     color: '#94a3b8', weight: 0.99000, minQty: 8, maxQty: 20 },
    { key: 'coal_seam',        label: 'Coal Seam',         emoji: '⚫', rarity: 'uncommon',   color: '#4ade80', weight: 0.99500, minQty: 2, maxQty: 5  },
    { key: 'steel_scrap',      label: 'Steel Scrap',       emoji: '🔩', rarity: 'rare',       color: '#60a5fa', weight: 0.99750, minQty: 1, maxQty: 3  },
    { key: 'frost_vein',       label: 'Frost Vein',        emoji: '❄️', rarity: 'epic',       color: '#a78bfa', weight: 0.99870, minQty: 1, maxQty: 2  },
    { key: 'thunder_ore',      label: 'Thunder Ore',       emoji: '⚡', rarity: 'very_rare',  color: '#e879f9', weight: 0.99940, minQty: 1, maxQty: 1  },
    { key: 'mana_stone',       label: 'Mana Stone',        emoji: '🔮', rarity: 'scarce',     color: '#f59e0b', weight: 0.99975, minQty: 1, maxQty: 1  },
    { key: 'gold_nugget',      label: 'Gold Nugget',       emoji: '🥇', rarity: 'ultra_rare', color: '#fb923c', weight: 0.99990, minQty: 1, maxQty: 1  },
    { key: 'silver_dust',      label: 'Silver Dust',       emoji: '✨', rarity: 'mythic',     color: '#f87171', weight: 0.99995, minQty: 1, maxQty: 1  },
    { key: 'dragonsteel_ore',  label: 'Dragonsteel Ore',   emoji: '💎', rarity: 'ancient',    color: '#fde047', weight: 0.99998, minQty: 1, maxQty: 1  },
    { key: 'volcano_core',     label: 'Volcano Core',      emoji: '🌋', rarity: 'legendary',  color: '#f1f5f9', weight: 1.00000, minQty: 1, maxQty: 1  },
  ],
  quarry: [
    { key: 'common_stone',    label: 'Stone',               emoji: '🧱', rarity: 'common',     color: '#94a3b8', weight: 0.99000, minQty: 8, maxQty: 20 },
    { key: 'flint_shard',     label: 'Flint Shard',         emoji: '🔸', rarity: 'uncommon',   color: '#4ade80', weight: 0.99500, minQty: 2, maxQty: 5  },
    { key: 'amber_chunk',     label: 'Amber Chunk',         emoji: '🟠', rarity: 'rare',       color: '#60a5fa', weight: 0.99750, minQty: 1, maxQty: 3  },
    { key: 'sapphire_dust',   label: 'Sapphire Dust',       emoji: '💙', rarity: 'epic',       color: '#a78bfa', weight: 0.99870, minQty: 1, maxQty: 2  },
    { key: 'shattered_prism', label: 'Shattered Prism',     emoji: '🌟', rarity: 'very_rare',  color: '#e879f9', weight: 0.99940, minQty: 1, maxQty: 1  },
    { key: 'void_quartz',     label: 'Void Quartz',         emoji: '💜', rarity: 'scarce',     color: '#f59e0b', weight: 0.99975, minQty: 1, maxQty: 1  },
    { key: 'star_crystal',    label: 'Star Crystal',        emoji: '⭐', rarity: 'ultra_rare', color: '#fb923c', weight: 0.99990, minQty: 1, maxQty: 1  },
    { key: 'blood_ruby',      label: 'Blood Ruby',          emoji: '🔴', rarity: 'mythic',     color: '#f87171', weight: 0.99995, minQty: 1, maxQty: 1  },
    { key: 'titan_gem',       label: 'Titan Gem',           emoji: '💠', rarity: 'ancient',    color: '#fde047', weight: 0.99998, minQty: 1, maxQty: 1  },
    { key: 'world_stone',     label: 'World Stone',         emoji: '🔱', rarity: 'legendary',  color: '#f1f5f9', weight: 1.00000, minQty: 1, maxQty: 1  },
  ],
  fishing: [
    { key: 'river_fish',       label: 'Fish',               emoji: '🐟', rarity: 'common',     color: '#94a3b8', weight: 0.99000, minQty: 8, maxQty: 20 },
    { key: 'marsh_shrimp',     label: 'Marsh Shrimp',       emoji: '🦐', rarity: 'uncommon',   color: '#4ade80', weight: 0.99500, minQty: 2, maxQty: 5  },
    { key: 'deepwater_fish',   label: 'Deepwater Fish',     emoji: '🐠', rarity: 'rare',       color: '#60a5fa', weight: 0.99750, minQty: 1, maxQty: 3  },
    { key: 'dark_squid',       label: 'Dark Squid',         emoji: '🦑', rarity: 'epic',       color: '#a78bfa', weight: 0.99870, minQty: 1, maxQty: 2  },
    { key: 'abyssal_crawler',  label: 'Abyssal Crawler',    emoji: '🐙', rarity: 'very_rare',  color: '#e879f9', weight: 0.99940, minQty: 1, maxQty: 1  },
    { key: 'tidal_rune',       label: 'Tidal Rune',         emoji: '🌊', rarity: 'scarce',     color: '#f59e0b', weight: 0.99975, minQty: 1, maxQty: 1  },
    { key: 'pearl_shell',      label: 'Pearl Shell',        emoji: '🐚', rarity: 'ultra_rare', color: '#fb923c', weight: 0.99990, minQty: 1, maxQty: 1  },
    { key: 'void_shark_fin',   label: 'Void Shark Fin',     emoji: '🦈', rarity: 'mythic',     color: '#f87171', weight: 0.99995, minQty: 1, maxQty: 1  },
    { key: 'sea_dragon_scale', label: 'Sea Dragon Scale',   emoji: '🐉', rarity: 'ancient',    color: '#fde047', weight: 0.99998, minQty: 1, maxQty: 1  },
    { key: 'leviathan_tooth',  label: 'Leviathan Tooth',    emoji: '⚓', rarity: 'legendary',  color: '#f1f5f9', weight: 1.00000, minQty: 1, maxQty: 1  },
  ],
};

export function rollFieldDrop(nodeType: GatherNodeKey): FieldDropItem {
  const drops = FIELD_NODE_DROPS[nodeType];
  const r = Math.random();
  return drops.find(d => r < d.weight) ?? drops[drops.length - 1];
}

export const FIELD_DROP_BY_KEY: Record<string, FieldDropItem> = Object.fromEntries(
  Object.values(FIELD_NODE_DROPS).flat().map(item => [item.key, item])
);

export const RARE_DROP_XP_BONUS: Record<string, number> = {
  uncommon:    5,
  rare:       15,
  epic:       30,
  very_rare:  50,
  scarce:     75,
  ultra_rare: 100,
  mythic:     200,
  ancient:    500,
  legendary: 1000,
};

// ── Goblin Blood — zone drop from T5+ goblins (5% chance per kill) ────────
export const GOBLIN_BASE_LEVELS: Record<string, number> = {
  // T1 — Common
  'Goblin Scout':              1,
  'Goblin':                    1,
  // T2 — Uncommon
  'Crazed Goblin':             2,
  'Goblin Miner':              2,
  'Rabid Goblin':              2,
  // T3 — Scarce
  'Goblin Rogue':              3,
  'Goblin Thief':              3,
  'Goblin Hunter':             3,
  // T4 — Rare
  'Goblin Warrior':            4,
  'Goblin Zerker':             4,
  'Dark Goblin':               4,
  'Goblin Wolf Tamer':         4,
  // T5 — Elite
  'Goblin Elder':              5,
  'Goblin Warg Rider':         5,
  'Goblin Wolf Rider Mid':     5,
  'Goblin Wolf Rider Boss':    5,
  // T6 — Epic
  'Goblin Champion':           6,
  'Goblin Hexer':              6,
  // T7 — Legendary
  'Goblin Warlord':            7,
  'Goblin Shaman':             7,
  // T8 — Ancient
  'Goblin Blood Knight':       8,
  'Goblin Siege Master':       8,
  // T11 — Celestial
  'Shadow Goblin':            11,
  'Dark Goblin Seer':         11,
  // T12 — Divine
  'Void Goblin':              12,
  'Cursed Goblin Lord':       12,
  // T13 — Ethereal
  'Chaos Goblin':             13,
  'Goblin Rift Walker':       13,
  // T14 — Astral
  'Plague Goblin Titan':      14,
  'Goblin Dreadlord':         14,
  // T15 — Void
  'Ancient Goblin Warlord':   15,
  'Goblin Harbinger':         15,
  // T16 — Shadow
  'Eclipse Goblin':           16,
  'Goblin Soul Reaper':       16,
  // T17 — Chaos
  'Omega Goblin':             17,
  'Omega Goblin Warlord':     17,
  // T18 — Omega
  'Goblin God-Slayer':        18,
  // T19 — Cosmic
  'Cosmic Goblin':            19,
  // T20 — Apocalyptic
  'Apocalyptic Goblin':       20,
};

export interface GoblinBloodItem {
  key: string;
  label: string;
  emoji: string;
  rarity: string;
  color: string;
  dropNote: string;
}

export const GOBLIN_BLOOD_BY_TIER: Record<number, GoblinBloodItem> = {
  5:  { key: 'goblin_blood_t5',  label: 'Goblin Blood T5',  emoji: '🩸', rarity: 'elite',       color: '#ef4444', dropNote: 'T5 Elite Goblin (5% chance)' },
  6:  { key: 'goblin_blood_t6',  label: 'Goblin Blood T6',  emoji: '🩸', rarity: 'epic',        color: '#f97316', dropNote: 'T6 Epic Goblin (5% chance)' },
  7:  { key: 'goblin_blood_t7',  label: 'Goblin Blood T7',  emoji: '🩸', rarity: 'legendary',   color: '#a855f7', dropNote: 'T7 Legendary Goblin (5% chance)' },
  8:  { key: 'goblin_blood_t8',  label: 'Goblin Blood T8',  emoji: '🩸', rarity: 'ancient',     color: '#7c3aed', dropNote: 'T8 Ancient Goblin (5% chance)' },
  9:  { key: 'goblin_blood_t9',  label: 'Goblin Blood T9',  emoji: '🩸', rarity: 'mythic',      color: '#4f46e5', dropNote: 'T9 Mythic Goblin (5% chance)' },
  10: { key: 'goblin_blood_t10', label: 'Goblin Blood T10', emoji: '🩸', rarity: 'transcendent',color: '#f59e0b', dropNote: 'T10 Transcendent Goblin (5% chance)' },
  11: { key: 'goblin_blood_t11', label: 'Goblin Blood T11', emoji: '🩸', rarity: 'celestial',   color: '#d4af37', dropNote: 'T11 Celestial Goblin (5% chance)' },
  12: { key: 'goblin_blood_t12', label: 'Goblin Blood T12', emoji: '🩸', rarity: 'divine',      color: '#c0c0c0', dropNote: 'T12 Divine Goblin (5% chance)' },
  13: { key: 'goblin_blood_t13', label: 'Goblin Blood T13', emoji: '🩸', rarity: 'ethereal',    color: '#9f9fff', dropNote: 'T13 Ethereal Goblin (5% chance)' },
  14: { key: 'goblin_blood_t14', label: 'Goblin Blood T14', emoji: '🩸', rarity: 'astral',      color: '#5bc0eb', dropNote: 'T14 Astral Goblin (5% chance)' },
  15: { key: 'goblin_blood_t15', label: 'Goblin Blood T15', emoji: '🩸', rarity: 'void',        color: '#8b00ff', dropNote: 'T15 Void Goblin (5% chance)' },
  16: { key: 'goblin_blood_t16', label: 'Goblin Blood T16', emoji: '🩸', rarity: 'shadow',      color: '#6366f1', dropNote: 'T16 Shadow Goblin (5% chance)' },
  17: { key: 'goblin_blood_t17', label: 'Goblin Blood T17', emoji: '🩸', rarity: 'chaos',       color: '#ff4500', dropNote: 'T17 Chaos Goblin (5% chance)' },
  18: { key: 'goblin_blood_t18', label: 'Goblin Blood T18', emoji: '🩸', rarity: 'omega',       color: '#6a0dad', dropNote: 'T18 Omega Goblin (5% chance)' },
  19: { key: 'goblin_blood_t19', label: 'Goblin Blood T19', emoji: '🩸', rarity: 'cosmic',      color: '#00bcd4', dropNote: 'T19 Cosmic Goblin (5% chance)' },
  20: { key: 'goblin_blood_t20', label: 'Goblin Blood T20', emoji: '🩸', rarity: 'apocalyptic', color: '#ff1744', dropNote: 'T20 Apocalyptic Goblin (5% chance)' },
};

export const GOBLIN_BLOOD_BY_KEY: Record<string, GoblinBloodItem> = Object.fromEntries(
  Object.values(GOBLIN_BLOOD_BY_TIER).map(b => [b.key, b])
);

// ── Demon Blood — zone drop from T5+ demons in Demon Realm (5% chance) ────
export const DEMON_BASE_LEVELS: Record<string, number> = {
  // T1 — Common
  'Fire Imp':                  1,
  // T2 — Uncommon
  'Hellhound':                 2,
  'Shadow Fiend':              2,
  // T3 — Scarce
  'Lava Golem':                3,
  'Succubus':                  3,
  // T4 — Rare
  'Chaos Spawn':               4,
  'Infernal Drake':            4,
  // T5 — Elite
  'Flame Warden':              5,
  'Hell Wyvern':               5,
  'Greater Hellhound':         5,
  'Succubus Coven':            5,
  // T6 — Epic
  'Pit Fiend':                 6,
  'Greater Hell Wyvern':       6,
  'Infernal Drake Enraged':    6,
  // T7 — Legendary
  'Demon Lord':                7,
  'Greater Chaos Spawn':       7,
  // T8 — Ancient
  'Hell Archon':               8,
  'Soul Harvester':            8,
  // T9 — Mythic
  'Demon Overlord':            9,
  'Void Demon':                9,
  // T10 — Transcendent
  'Infernal King':            10,
  // T11 — Celestial
  'Chaos Demon':              11,
  'Demon War God':            11,
  // T12 — Divine
  'Shadow Demon Lord':        12,
  'Abyssal Demon':            12,
  // T13 — Ethereal
  'Rift Demon':               13,
  'Ancient Demon Warlord':    13,
  // T14 — Astral
  'Cosmic Demon':             14,
  'Astral Demon Lord':        14,
  // T15 — Void
  'Void Demon Sovereign':     15,
  // T16 — Shadow
  'Shadow Demon Sovereign':   16,
  // T17 — Chaos
  'Chaos Demon Emperor':      17,
  // T18 — Omega
  'Omega Demon':              18,
  // T19 — Cosmic
  'Cosmic Demon God':         19,
  // T20 — Apocalyptic
  'Apocalyptic Demon':        20,
};

export interface DemonBloodItem {
  key: string;
  label: string;
  emoji: string;
  rarity: string;
  color: string;
  dropNote: string;
}

export const DEMON_BLOOD_BY_TIER: Record<number, DemonBloodItem> = {
  5:  { key: 'demon_blood_t5',  label: 'Demon Blood T5',  emoji: '🩸', rarity: 'elite',       color: '#dc2626', dropNote: 'T5 Elite Demon (5% chance)' },
  6:  { key: 'demon_blood_t6',  label: 'Demon Blood T6',  emoji: '🩸', rarity: 'epic',        color: '#9333ea', dropNote: 'T6 Epic Demon (5% chance)' },
  7:  { key: 'demon_blood_t7',  label: 'Demon Blood T7',  emoji: '🩸', rarity: 'legendary',   color: '#4c1d95', dropNote: 'T7 Legendary Demon (5% chance)' },
  8:  { key: 'demon_blood_t8',  label: 'Demon Blood T8',  emoji: '🩸', rarity: 'ancient',     color: '#3b0764', dropNote: 'T8 Ancient Demon (5% chance)' },
  9:  { key: 'demon_blood_t9',  label: 'Demon Blood T9',  emoji: '🩸', rarity: 'mythic',      color: '#1e0533', dropNote: 'T9 Mythic Demon (5% chance)' },
  10: { key: 'demon_blood_t10', label: 'Demon Blood T10', emoji: '🩸', rarity: 'transcendent',color: '#be123c', dropNote: 'T10 Transcendent Demon (5% chance)' },
  11: { key: 'demon_blood_t11', label: 'Demon Blood T11', emoji: '🩸', rarity: 'celestial',   color: '#d4170a', dropNote: 'T11 Celestial Demon (5% chance)' },
  12: { key: 'demon_blood_t12', label: 'Demon Blood T12', emoji: '🩸', rarity: 'divine',      color: '#b91c1c', dropNote: 'T12 Divine Demon (5% chance)' },
  13: { key: 'demon_blood_t13', label: 'Demon Blood T13', emoji: '🩸', rarity: 'ethereal',    color: '#991b1b', dropNote: 'T13 Ethereal Demon (5% chance)' },
  14: { key: 'demon_blood_t14', label: 'Demon Blood T14', emoji: '🩸', rarity: 'astral',      color: '#7f1d1d', dropNote: 'T14 Astral Demon (5% chance)' },
  15: { key: 'demon_blood_t15', label: 'Demon Blood T15', emoji: '🩸', rarity: 'void',        color: '#450a0a', dropNote: 'T15 Void Demon (5% chance)' },
  16: { key: 'demon_blood_t16', label: 'Demon Blood T16', emoji: '🩸', rarity: 'shadow',      color: '#6b21a8', dropNote: 'T16 Shadow Demon (5% chance)' },
  17: { key: 'demon_blood_t17', label: 'Demon Blood T17', emoji: '🩸', rarity: 'chaos',       color: '#c026d3', dropNote: 'T17 Chaos Demon (5% chance)' },
  18: { key: 'demon_blood_t18', label: 'Demon Blood T18', emoji: '🩸', rarity: 'omega',       color: '#9d174d', dropNote: 'T18 Omega Demon (5% chance)' },
  19: { key: 'demon_blood_t19', label: 'Demon Blood T19', emoji: '🩸', rarity: 'cosmic',      color: '#831843', dropNote: 'T19 Cosmic Demon (5% chance)' },
  20: { key: 'demon_blood_t20', label: 'Demon Blood T20', emoji: '🩸', rarity: 'apocalyptic', color: '#500724', dropNote: 'T20 Apocalyptic Demon (5% chance)' },
};

export const DEMON_BLOOD_BY_KEY: Record<string, DemonBloodItem> = Object.fromEntries(
  Object.values(DEMON_BLOOD_BY_TIER).map(b => [b.key, b])
);

// ── Oculus — zone drop from T5+ Eclipse Golems in Shadow Realm (1% chance) ─
export const ECLIPSE_GOLEM_BASE_LEVELS: Record<string, number> = {
  'Eclipse Golem':              5,  // T5 — Elite
  'Dusk Golem':                 6,  // T6 — Epic
  'Void Eclipse Golem':         7,  // T7 — Legendary
  'Shadow Eclipse Golem':       8,  // T8 — Ancient
  'Chaos Eclipse Golem':        9,  // T9 — Mythic
  'Ancient Eclipse Golem':     10,  // T10 — Transcendent
  'Astral Eclipse Golem':      11,  // T11 — Celestial
  'Celestial Eclipse Golem':   12,  // T12 — Divine
  'Divine Eclipse Golem':      13,  // T13 — Ethereal
  'Ethereal Eclipse Golem':    14,  // T14 — Astral
  'Void Eclipse Colossus':     15,  // T15 — Void
  'Shadow Eclipse Titan':      16,  // T16 — Shadow
  'Chaos Eclipse Dragon':      17,  // T17 — Chaos
  'Omega Eclipse Golem':       18,  // T18 — Omega
  'Cosmic Eclipse Golem':      19,  // T19 — Cosmic
  'Apocalyptic Eclipse Golem': 20,  // T20 — Apocalyptic
};

export interface OculusItem {
  key: string;
  label: string;
  emoji: string;
  rarity: string;
  color: string;
  dropNote: string;
}

export const OCULUS_BY_TIER: Record<number, OculusItem> = {
  5:  { key: 'oculus_t5',  label: 'Oculus T5',  emoji: '👁️', rarity: 'elite',       color: '#818cf8', dropNote: 'T5 Eclipse Golem (1% chance)' },
  6:  { key: 'oculus_t6',  label: 'Oculus T6',  emoji: '👁️', rarity: 'epic',        color: '#a78bfa', dropNote: 'T6 Dusk Golem (1% chance)' },
  7:  { key: 'oculus_t7',  label: 'Oculus T7',  emoji: '👁️', rarity: 'legendary',   color: '#c084fc', dropNote: 'T7 Void Eclipse Golem (1% chance)' },
  8:  { key: 'oculus_t8',  label: 'Oculus T8',  emoji: '👁️', rarity: 'ancient',     color: '#e879f9', dropNote: 'T8 Shadow Eclipse Golem (1% chance)' },
  9:  { key: 'oculus_t9',  label: 'Oculus T9',  emoji: '👁️', rarity: 'mythic',      color: '#f0abfc', dropNote: 'T9 Chaos Eclipse Golem (1% chance)' },
  10: { key: 'oculus_t10', label: 'Oculus T10', emoji: '👁️', rarity: 'transcendent',color: '#ffffff', dropNote: 'T10 Ancient Eclipse Golem (1% chance)' },
  11: { key: 'oculus_t11', label: 'Oculus T11', emoji: '👁️', rarity: 'celestial',   color: '#bfdbfe', dropNote: 'T11 Astral Eclipse Golem (1% chance)' },
  12: { key: 'oculus_t12', label: 'Oculus T12', emoji: '👁️', rarity: 'divine',      color: '#93c5fd', dropNote: 'T12 Celestial Eclipse Golem (1% chance)' },
  13: { key: 'oculus_t13', label: 'Oculus T13', emoji: '👁️', rarity: 'ethereal',    color: '#60a5fa', dropNote: 'T13 Divine Eclipse Golem (1% chance)' },
  14: { key: 'oculus_t14', label: 'Oculus T14', emoji: '👁️', rarity: 'astral',      color: '#3b82f6', dropNote: 'T14 Ethereal Eclipse Golem (1% chance)' },
  15: { key: 'oculus_t15', label: 'Oculus T15', emoji: '👁️', rarity: 'void',        color: '#2563eb', dropNote: 'T15 Void Eclipse Colossus (1% chance)' },
  16: { key: 'oculus_t16', label: 'Oculus T16', emoji: '👁️', rarity: 'shadow',      color: '#1d4ed8', dropNote: 'T16 Shadow Eclipse Titan (1% chance)' },
  17: { key: 'oculus_t17', label: 'Oculus T17', emoji: '👁️', rarity: 'chaos',       color: '#1e40af', dropNote: 'T17 Chaos Eclipse Dragon (1% chance)' },
  18: { key: 'oculus_t18', label: 'Oculus T18', emoji: '👁️', rarity: 'omega',       color: '#1e3a8a', dropNote: 'T18 Omega Eclipse Golem (1% chance)' },
  19: { key: 'oculus_t19', label: 'Oculus T19', emoji: '👁️', rarity: 'cosmic',      color: '#172554', dropNote: 'T19 Cosmic Eclipse Golem (1% chance)' },
  20: { key: 'oculus_t20', label: 'Oculus T20', emoji: '👁️', rarity: 'apocalyptic', color: '#0f172a', dropNote: 'T20 Apocalyptic Eclipse Golem (1% chance)' },
};

export const OCULUS_BY_KEY: Record<string, OculusItem> = Object.fromEntries(
  Object.values(OCULUS_BY_TIER).map(o => [o.key, o])
);

// ── Meadow Potion — crafted from zone drops of the same tier ─────────────
export interface MeadowPotionRecipe {
  tier: number;
  label: string;
  durationMs: number;
  durationLabel: string;
  ingredients: { key: string; qty: number; label: string; emoji: string }[];
}

export const MEADOW_POTION_RECIPES: MeadowPotionRecipe[] = [
  {
    tier: 5,
    label: 'Meadow Potion T5',
    durationMs: 30 * 60 * 1000,
    durationLabel: '30 min',
    ingredients: [
      { key: 'goblin_blood_t5', qty: 1, label: 'Goblin Blood T5', emoji: '🩸' },
      { key: 'demon_blood_t5',  qty: 1, label: 'Demon Blood T5',  emoji: '🩸' },
      { key: 'oculus_t5',       qty: 1, label: 'Oculus T5',       emoji: '👁️' },
    ],
  },
  {
    tier: 6,
    label: 'Meadow Potion T6',
    durationMs: 60 * 60 * 1000,
    durationLabel: '1 hour',
    ingredients: [
      { key: 'goblin_blood_t6', qty: 1, label: 'Goblin Blood T6', emoji: '🩸' },
      { key: 'demon_blood_t6',  qty: 1, label: 'Demon Blood T6',  emoji: '🩸' },
      { key: 'oculus_t6',       qty: 1, label: 'Oculus T6',       emoji: '👁️' },
    ],
  },
  {
    tier: 7,
    label: 'Meadow Potion T7',
    durationMs: 2 * 60 * 60 * 1000,
    durationLabel: '2 hours',
    ingredients: [
      { key: 'goblin_blood_t7', qty: 1, label: 'Goblin Blood T7', emoji: '🩸' },
      { key: 'demon_blood_t7',  qty: 1, label: 'Demon Blood T7',  emoji: '🩸' },
      { key: 'oculus_t7',       qty: 1, label: 'Oculus T7',       emoji: '👁️' },
    ],
  },
  {
    tier: 8,
    label: 'Meadow Potion T8',
    durationMs: 4 * 60 * 60 * 1000,
    durationLabel: '4 hours',
    ingredients: [
      { key: 'goblin_blood_t8', qty: 1, label: 'Goblin Blood T8', emoji: '🩸' },
      { key: 'demon_blood_t8',  qty: 1, label: 'Demon Blood T8',  emoji: '🩸' },
      { key: 'oculus_t8',       qty: 1, label: 'Oculus T8',       emoji: '👁️' },
    ],
  },
  {
    tier: 9,
    label: 'Meadow Potion T9',
    durationMs: 8 * 60 * 60 * 1000,
    durationLabel: '8 hours',
    ingredients: [
      { key: 'goblin_blood_t9', qty: 1, label: 'Goblin Blood T9', emoji: '🩸' },
      { key: 'demon_blood_t9',  qty: 1, label: 'Demon Blood T9',  emoji: '🩸' },
      { key: 'oculus_t9',       qty: 1, label: 'Oculus T9',       emoji: '👁️' },
    ],
  },
  {
    tier: 10,
    label: 'Meadow Potion T10',
    durationMs: 24 * 60 * 60 * 1000,
    durationLabel: '24 hours',
    ingredients: [
      { key: 'goblin_blood_t10', qty: 1, label: 'Goblin Blood T10', emoji: '🩸' },
      { key: 'demon_blood_t10',  qty: 1, label: 'Demon Blood T10',  emoji: '🩸' },
      { key: 'oculus_t10',       qty: 1, label: 'Oculus T10',       emoji: '👁️' },
    ],
  },
  {
    tier: 11,
    label: 'Meadow Potion T11',
    durationMs: 2 * 24 * 60 * 60 * 1000,
    durationLabel: '2 days',
    ingredients: [
      { key: 'goblin_blood_t11', qty: 1, label: 'Goblin Blood T11', emoji: '🩸' },
      { key: 'demon_blood_t11',  qty: 1, label: 'Demon Blood T11',  emoji: '🩸' },
      { key: 'oculus_t11',       qty: 1, label: 'Oculus T11',       emoji: '👁️' },
    ],
  },
  {
    tier: 12,
    label: 'Meadow Potion T12',
    durationMs: 3 * 24 * 60 * 60 * 1000,
    durationLabel: '3 days',
    ingredients: [
      { key: 'goblin_blood_t12', qty: 1, label: 'Goblin Blood T12', emoji: '🩸' },
      { key: 'demon_blood_t12',  qty: 1, label: 'Demon Blood T12',  emoji: '🩸' },
      { key: 'oculus_t12',       qty: 1, label: 'Oculus T12',       emoji: '👁️' },
    ],
  },
  {
    tier: 13,
    label: 'Meadow Potion T13',
    durationMs: 5 * 24 * 60 * 60 * 1000,
    durationLabel: '5 days',
    ingredients: [
      { key: 'goblin_blood_t13', qty: 1, label: 'Goblin Blood T13', emoji: '🩸' },
      { key: 'demon_blood_t13',  qty: 1, label: 'Demon Blood T13',  emoji: '🩸' },
      { key: 'oculus_t13',       qty: 1, label: 'Oculus T13',       emoji: '👁️' },
    ],
  },
  {
    tier: 14,
    label: 'Meadow Potion T14',
    durationMs: 7 * 24 * 60 * 60 * 1000,
    durationLabel: '7 days',
    ingredients: [
      { key: 'goblin_blood_t14', qty: 1, label: 'Goblin Blood T14', emoji: '🩸' },
      { key: 'demon_blood_t14',  qty: 1, label: 'Demon Blood T14',  emoji: '🩸' },
      { key: 'oculus_t14',       qty: 1, label: 'Oculus T14',       emoji: '👁️' },
    ],
  },
  {
    tier: 15,
    label: 'Meadow Potion T15',
    durationMs: 10 * 24 * 60 * 60 * 1000,
    durationLabel: '10 days',
    ingredients: [
      { key: 'goblin_blood_t15', qty: 1, label: 'Goblin Blood T15', emoji: '🩸' },
      { key: 'demon_blood_t15',  qty: 1, label: 'Demon Blood T15',  emoji: '🩸' },
      { key: 'oculus_t15',       qty: 1, label: 'Oculus T15',       emoji: '👁️' },
    ],
  },
  {
    tier: 16,
    label: 'Meadow Potion T16',
    durationMs: 14 * 24 * 60 * 60 * 1000,
    durationLabel: '14 days',
    ingredients: [
      { key: 'goblin_blood_t16', qty: 1, label: 'Goblin Blood T16', emoji: '🩸' },
      { key: 'demon_blood_t16',  qty: 1, label: 'Demon Blood T16',  emoji: '🩸' },
      { key: 'oculus_t16',       qty: 1, label: 'Oculus T16',       emoji: '👁️' },
    ],
  },
  {
    tier: 17,
    label: 'Meadow Potion T17',
    durationMs: 20 * 24 * 60 * 60 * 1000,
    durationLabel: '20 days',
    ingredients: [
      { key: 'goblin_blood_t17', qty: 1, label: 'Goblin Blood T17', emoji: '🩸' },
      { key: 'demon_blood_t17',  qty: 1, label: 'Demon Blood T17',  emoji: '🩸' },
      { key: 'oculus_t17',       qty: 1, label: 'Oculus T17',       emoji: '👁️' },
    ],
  },
  {
    tier: 18,
    label: 'Meadow Potion T18',
    durationMs: 30 * 24 * 60 * 60 * 1000,
    durationLabel: '30 days',
    ingredients: [
      { key: 'goblin_blood_t18', qty: 1, label: 'Goblin Blood T18', emoji: '🩸' },
      { key: 'demon_blood_t18',  qty: 1, label: 'Demon Blood T18',  emoji: '🩸' },
      { key: 'oculus_t18',       qty: 1, label: 'Oculus T18',       emoji: '👁️' },
    ],
  },
  {
    tier: 19,
    label: 'Meadow Potion T19',
    durationMs: 45 * 24 * 60 * 60 * 1000,
    durationLabel: '45 days',
    ingredients: [
      { key: 'goblin_blood_t19', qty: 1, label: 'Goblin Blood T19', emoji: '🩸' },
      { key: 'demon_blood_t19',  qty: 1, label: 'Demon Blood T19',  emoji: '🩸' },
      { key: 'oculus_t19',       qty: 1, label: 'Oculus T19',       emoji: '👁️' },
    ],
  },
  {
    tier: 20,
    label: 'Meadow Potion T20',
    durationMs: 60 * 24 * 60 * 60 * 1000,
    durationLabel: '60 days',
    ingredients: [
      { key: 'goblin_blood_t20', qty: 1, label: 'Goblin Blood T20', emoji: '🩸' },
      { key: 'demon_blood_t20',  qty: 1, label: 'Demon Blood T20',  emoji: '🩸' },
      { key: 'oculus_t20',       qty: 1, label: 'Oculus T20',       emoji: '👁️' },
    ],
  },
];

export const MEADOW_POTION_ITEM_BY_KEY: Record<string, {
  key: string; label: string; emoji: string;
  rarity: string; color: string;
  durationLabel: string; durationMs: number;
}> = Object.fromEntries(
  MEADOW_POTION_RECIPES.map(r => [`craft_potion_t${r.tier}`, {
    key: `craft_potion_t${r.tier}`,
    label: r.label,
    emoji: '🧪',
    rarity: 'potion',
    color: '#a78bfa',
    durationLabel: r.durationLabel,
    durationMs: r.durationMs,
  }])
);

// Weighted node spawn table.
// Dominant node cycles Forest→Mountain→Quarry→Fishing every 4 zones at 90% weight.
// 1–2 supporting nodes fill the remaining 10% (weights 7/3 or 10).
// Zone 12 (Meadow) uses equal weights — all 4 types guaranteed via separate logic.
export type ZoneNodeEntry = { type: GatherNodeKey; weight: number };
export const ZONE_NODE_TYPES: Record<number, ZoneNodeEntry[]> = {
  0:  [{ type: 'forest',   weight: 90 }, { type: 'mountain', weight:  7 }, { type: 'quarry',  weight:  3 }], // Dark Woods
  1:  [{ type: 'mountain', weight: 90 }, { type: 'quarry',   weight:  7 }, { type: 'forest',  weight:  3 }], // Dark Cave
  2:  [{ type: 'quarry',   weight: 90 }, { type: 'mountain', weight:  7 }, { type: 'forest',  weight:  3 }], // Graveyard
  3:  [{ type: 'fishing',  weight: 90 }, { type: 'forest',   weight:  7 }, { type: 'quarry',  weight:  3 }], // Haunted Castle
  4:  [{ type: 'forest',   weight: 90 }, { type: 'fishing',  weight:  7 }, { type: 'mountain',weight:  3 }], // Demon Realm
  5:  [{ type: 'mountain', weight: 90 }, { type: 'fishing',  weight:  7 }, { type: 'quarry',  weight:  3 }], // Frozen Tundra
  6:  [{ type: 'quarry',   weight: 90 }, { type: 'mountain', weight:  7 }, { type: 'fishing', weight:  3 }], // Volcanic Crater
  7:  [{ type: 'fishing',  weight: 90 }, { type: 'quarry',   weight:  7 }, { type: 'forest',  weight:  3 }], // Sunken Ruins
  8:  [{ type: 'forest',   weight: 90 }, { type: 'fishing',  weight:  7 }, { type: 'quarry',  weight:  3 }], // Cursed Swamp
  9:  [{ type: 'mountain', weight: 90 }, { type: 'forest',   weight:  7 }, { type: 'quarry',  weight:  3 }], // Shadow Realm
  10: [{ type: 'quarry',   weight: 90 }, { type: 'mountain', weight:  7 }, { type: 'fishing', weight:  3 }], // Crystal Cavern
  11: [{ type: 'fishing',  weight: 90 }, { type: 'forest',   weight:  7 }, { type: 'mountain',weight:  3 }], // Sky Fortress
  12: [{ type: 'forest',   weight: 25 }, { type: 'mountain', weight: 25 }, { type: 'quarry',  weight: 25 }, { type: 'fishing', weight: 25 }], // Meadow — ALL 4 equal
  13: [{ type: 'forest',   weight: 90 }, { type: 'mountain', weight:  7 }, { type: 'quarry',  weight:  3 }], // Dragon's Lair
  14: [{ type: 'mountain', weight: 90 }, { type: 'forest',   weight:  7 }, { type: 'fishing', weight:  3 }], // Abyssal Depths
  15: [{ type: 'quarry',   weight: 90 }, { type: 'forest',   weight:  7 }, { type: 'fishing', weight:  3 }], // Plague Wastes
  16: [{ type: 'fishing',  weight: 90 }, { type: 'quarry',   weight:  7 }, { type: 'mountain',weight:  3 }], // Ancient Temple
  17: [{ type: 'forest',   weight: 90 }, { type: 'mountain', weight:  7 }, { type: 'quarry',  weight:  3 }], // Void Rift
  18: [{ type: 'mountain', weight: 90 }, { type: 'quarry',   weight:  7 }, { type: 'forest',  weight:  3 }], // Celestial Spire
  19: [{ type: 'quarry',   weight: 90 }, { type: 'mountain', weight:  7 }, { type: 'fishing', weight:  3 }], // Chaos Realm
  20: [{ type: 'fishing',  weight: 90 }, { type: 'forest',   weight:  7 }, { type: 'quarry',  weight:  3 }], // Infernal Core
  21: [{ type: 'forest',   weight: 90 }, { type: 'mountain', weight:  7 }, { type: 'quarry',  weight:  3 }], // Astral Wastes
  22: [{ type: 'mountain', weight: 90 }, { type: 'fishing',  weight:  7 }, { type: 'quarry',  weight:  3 }], // Blood Ocean
  23: [{ type: 'quarry',   weight: 90 }, { type: 'mountain', weight:  7 }, { type: 'forest',  weight:  3 }], // Forsaken Nexus
  24: [{ type: 'fishing',  weight: 90 }, { type: 'mountain', weight:  7 }, { type: 'quarry',  weight:  3 }], // Iron Kingdom
  25: [{ type: 'forest',   weight: 90 }, { type: 'mountain', weight:  7 }, { type: 'quarry',  weight:  3 }], // Burning Purgatory
  26: [{ type: 'mountain', weight: 90 }, { type: 'fishing',  weight:  7 }, { type: 'forest',  weight:  3 }], // Eternal Frost
  27: [{ type: 'quarry',   weight: 90 }, { type: 'forest',   weight:  7 }, { type: 'mountain',weight:  3 }], // Ghost Realm
  28: [{ type: 'fishing',  weight: 90 }, { type: 'quarry',   weight:  7 }, { type: 'forest',  weight:  3 }], // Necropolis
  29: [{ type: 'forest',   weight: 90 }, { type: 'mountain', weight:  7 }, { type: 'quarry',  weight:  3 }], // Lava Throne
  30: [{ type: 'mountain', weight: 90 }, { type: 'forest',   weight:  7 }, { type: 'quarry',  weight:  3 }], // Storm Citadel
  31: [{ type: 'quarry',   weight: 90 }, { type: 'forest',   weight:  7 }, { type: 'fishing', weight:  3 }], // Jungle Ruins
  32: [{ type: 'fishing',  weight: 90 }, { type: 'forest',   weight:  7 }, { type: 'mountain',weight:  3 }], // Kingdom of Dread
  33: [{ type: 'forest',   weight: 90 }, { type: 'quarry',   weight:  7 }, { type: 'mountain',weight:  3 }], // Shattered World
  34: [{ type: 'mountain', weight: 90 }, { type: 'quarry',   weight:  7 }, { type: 'fishing', weight:  3 }], // Twilight Abyss
  35: [{ type: 'quarry',   weight: 90 }, { type: 'mountain', weight:  7 }, { type: 'forest',  weight:  3 }], // Underworld Gate
  36: [{ type: 'fishing',  weight: 90 }, { type: 'quarry',   weight:  7 }, { type: 'mountain',weight:  3 }], // Volcanic Empire
  37: [{ type: 'forest',   weight: 90 }, { type: 'mountain', weight:  7 }, { type: 'quarry',  weight:  3 }], // Warp Rift
  38: [{ type: 'mountain', weight: 90 }, { type: 'forest',   weight:  7 }, { type: 'quarry',  weight:  3 }], // Titan's Throne
  39: [{ type: 'quarry',   weight: 90 }, { type: 'mountain', weight:  7 }, { type: 'forest',  weight:  3 }], // God's Domain
  40: [{ type: 'fishing',  weight: 90 }, { type: 'mountain', weight:  7 }, { type: 'quarry',  weight:  3 }], // Omega Wasteland
  41: [{ type: 'forest',   weight: 90 }, { type: 'mountain', weight:  7 }, { type: 'quarry',  weight:  3 }], // Soul Forges
  42: [{ type: 'mountain', weight: 90 }, { type: 'quarry',   weight:  7 }, { type: 'forest',  weight:  3 }], // Demon Emperor's Keep
  43: [{ type: 'quarry',   weight: 90 }, { type: 'mountain', weight:  7 }, { type: 'fishing', weight:  3 }], // Void Emperor's Domain
  44: [{ type: 'fishing',  weight: 90 }, { type: 'forest',   weight:  7 }, { type: 'quarry',  weight:  3 }], // Dimension Break
  45: [{ type: 'forest',   weight: 90 }, { type: 'mountain', weight:  7 }, { type: 'quarry',  weight:  3 }], // Eternity's End
  46: [{ type: 'mountain', weight: 90 }, { type: 'quarry',   weight:  7 }, { type: 'forest',  weight:  3 }], // Absolute Void
  47: [{ type: 'quarry',   weight: 90 }, { type: 'forest',   weight:  7 }, { type: 'mountain',weight:  3 }], // Creation's Edge
  48: [{ type: 'fishing',  weight: 90 }, { type: 'quarry',   weight:  7 }, { type: 'mountain',weight:  3 }], // Final Abyss
  49: [{ type: 'forest',   weight: 90 }, { type: 'mountain', weight:  7 }, { type: 'quarry',  weight:  3 }], // The Singularity
  50: [{ type: 'mountain', weight: 90 }, { type: 'quarry',   weight:  7 }, { type: 'forest',  weight:  3 }], // Origin of All / overflow
};

/* ── Zone Tower upgrades ─────────────────────────────────────── */

export interface ZoneTowerUpgradeCost {
  gold: number;
  souls?: number;
  meadowRes?: { forest?: number; mountain?: number; quarry?: number; fishing?: number };
  mats: Array<{ key: string; emoji: string; label: string; qty: number }>;
}

export interface ZoneTowerUpgrade {
  key: string;
  emoji: string;
  label: string;
  desc: string;
  maxLevel: number;
  effectPerLevel: string;
  accentColor: string;
  type: 'combat' | 'gather';
  group?: string;
  getCost: (level: number) => ZoneTowerUpgradeCost;
}

// Gold: 100K base, +5% per level (100K@0 → 163K@10 → 1.15M@50 → 13M@100 → 480B@200)
function _towerGold(level: number): number {
  return Math.floor(100_000 * Math.pow(1.05, level));
}
// Basic resource: 1 000 at lv 0, +4% per level (used by combat zone towers)
function _matQty(level: number): number {
  return Math.max(1, Math.floor(1_000 * Math.pow(1.04, level)));
}
// Souls for combat zone towers: 0 below lv 100, doubles every 50 levels above that
function _soulsCost(level: number): number {
  if (level < 100) return 0;
  return Math.floor(Math.pow(2, Math.floor((level - 100) / 50)));
}
// Helper: 4 base T1 resource mat entries (Wood/Ore/Stone/Fish) at the given qty
function _BASE4(qty: number): ZoneTowerUpgradeCost['mats'] {
  return [
    { key: 'rough_lumber',  emoji: '🪵', label: 'Wood',  qty },
    { key: 'iron_chunk',    emoji: '🪨', label: 'Ore',   qty },
    { key: 'common_stone',  emoji: '🧱', label: 'Stone', qty },
    { key: 'river_fish',    emoji: '🐟', label: 'Fish',  qty },
  ];
}
// Shared cost factory for COMBAT zone tower upgrades — covers lv 0–999
function _upgCost(
  level: number,
  goldMult: number,
  tiers: Array<{ key: string; emoji: string; label: string }>,
): ZoneTowerUpgradeCost {
  const [t1, t2, t3, t4, t5] = tiers;
  const g = Math.floor(_towerGold(level) * goldMult);
  const q = _matQty(level);
  const souls = _soulsCost(level);
  let mats: ZoneTowerUpgradeCost['mats'] = [];
  if (level < 10) {
    mats = _BASE4(q);
  } else if (level < 25) {
    mats = [..._BASE4(Math.floor(q * 0.5)), { ...t1, qty: 1 }];
  } else if (level < 50)  { mats = [{ ...t1, qty: q }, { ...t2, qty: 1 }]; }
  else if (level < 75)    { mats = [{ ...t1, qty: q }, { ...t2, qty: 3 }]; }
  else if (level < 100)   { mats = [{ ...t1, qty: q }, { ...t2, qty: 5 }, { ...t3, qty: 1 }]; }
  else if (level < 150)   { mats = [{ ...t1, qty: q }, { ...t3, qty: 3 }]; }
  else if (level < 200)   { mats = [{ ...t1, qty: q }, { ...t3, qty: 5 }, { ...t4, qty: 1 }]; }
  else if (level < 300)   { mats = [{ ...t1, qty: q }, { ...t4, qty: 3 }]; }
  else if (level < 500)   { mats = [{ ...t1, qty: q }, { ...t4, qty: 5 }, { ...t5, qty: 1 }]; }
  else if (level < 750)   { mats = [{ ...t1, qty: q }, { ...t5, qty: 3 }]; }
  else                    { mats = [{ ...t1, qty: Math.floor(q * 2) }, { ...t5, qty: 5 }]; }
  const base: ZoneTowerUpgradeCost = { gold: g, mats };
  if (souls > 0) base.souls = souls;
  return base;
}

// ── Gathering Tower cost function (Zone 12 gather upgrades only) ──────────────
// Costs always include all 4 T1 base resources (rough_lumber/iron_chunk/common_stone/river_fish) + escalating field mat tiers.
// Meadow/mat quantities are linearly interpolated between anchor points.
// [level, meadowQty, t1Qty, t2Qty, t3Qty, t4Qty]
// Columns: [level, meadow(qty of each T1 base resource × 4), T2-qty, T3-qty, T4-qty, T5-qty, T6-qty, (reserved/unused)]
// meadow = all 4 T1 base resources (Wood/Ore/Stone/Fish) at that qty each — via _BASE4().
// T2–T6 columns are per-node named materials; index [n] in _interpGatherCost maps to tiers[n] starting at tiers[1]=T2.
const _GATHER_ANCHORS: [number, number, number, number, number, number, number, number][] = [
  [0,    1_000,        0,    0,    0,   0,   0,   0],
  [10,   1_740,        1,    0,    0,   0,   0,   0],
  [24,   2_282,        1,    0,    0,   0,   0,   0],
  [25,   4_282,        1,    0,    0,   0,   0,   0],
  [49,   16_516,       5,    1,    0,   0,   0,   0],
  [50,   20_516,       9,    2,    0,   0,   0,   0],
  [74,   150_516,      15,   10,   0,   0,   0,   0],
  [75,   170_516,      18,   11,   0,   0,   0,   0],
  [99,   450_516,      100,  35,   0,   0,   0,   0],
  [100,  470_516,      101,  36,   0,   0,   0,   0],
  [149,  770_516,      150,  72,   0,   0,   0,   0],
  [150,  800_000,      400,  150,  25,  0,   0,   0],
  [199,  1_500_000,    1000, 500,  100, 0,   0,   0],
  [200,  1_700_000,    1050, 510,  102, 0,   0,   0],
  [299,  3_700_000,    2000, 1000, 500, 0,   0,   0],
  [300,  6_700_000,    2000, 1000, 500, 10,  0,   0],  // T5 Very Rare starts
  [499,  14_700_000,   2000, 1000, 500, 100, 0,   0],
  [500,  15_700_000,   2000, 1000, 500, 100, 0,   0],
  [749,  28_000_000,   2000, 1000, 500, 250, 0,   0],
  [750,  50_000_000,   3000, 2000, 1000, 500, 50,  0],  // T6 Scarce starts
  [999,  95_000_000,   3000, 2000, 1000, 500, 450, 0],
  [1000, 100_000_000,  3000, 2000, 1000, 500, 500, 0],   // T6 peak (col[7] unused — no T7 material)
];

function _interpGatherCost(level: number): { meadow: number; t1: number; t2: number; t3: number; t4: number; t5: number; t6: number } {
  const a = _GATHER_ANCHORS;
  const last = a[a.length - 1];
  if (level >= last[0]) return { meadow: last[1], t1: last[2], t2: last[3], t3: last[4], t4: last[5], t5: last[6], t6: last[7] };
  for (let i = 0; i < a.length - 1; i++) {
    if (level >= a[i][0] && level < a[i + 1][0]) {
      const [lvA, mA, t1A, t2A, t3A, t4A, t5A, t6A] = a[i];
      const [lvB, mB, t1B, t2B, t3B, t4B, t5B, t6B] = a[i + 1];
      const t = lvA === lvB ? 1 : (level - lvA) / (lvB - lvA);
      return {
        meadow: Math.floor(mA + (mB - mA) * t),
        t1:     Math.floor(t1A + (t1B - t1A) * t),
        t2:     Math.floor(t2A + (t2B - t2A) * t),
        t3:     Math.floor(t3A + (t3B - t3A) * t),
        t4:     Math.floor(t4A + (t4B - t4A) * t),
        t5:     Math.floor(t5A + (t5B - t5A) * t),
        t6:     Math.floor(t6A + (t6B - t6A) * t),
      };
    }
  }
  return { meadow: last[1], t1: last[2], t2: last[3], t3: last[4], t4: last[5], t5: last[6], t6: last[7] };
}

// Souls for gathering tower: fixed brackets (not doubling every 50 like combat)
function _gatherSoulsCost(level: number): number {
  if (level < 100) return 0;
  if (level < 149) return 1;
  if (level < 199) return 2;
  if (level < 299) return 5;
  if (level < 750) return 10;
  return 20;
}

function _gatherUpgCost(
  level: number,
  goldMult: number,
  tiers: Array<{ key: string; emoji: string; label: string }>,
): ZoneTowerUpgradeCost {
  // tiers[0] = T1 base (Wood/Ore/Stone/Fish) — already covered by _BASE4(meadow).
  // Start at tiers[1] = T2 so per-node named costs correctly begin at T2.
  const [, nodeT2, nodeT3, nodeT4, nodeT5, nodeT6] = tiers;
  const g = Math.floor(_towerGold(level) * goldMult);
  const souls = _gatherSoulsCost(level);
  const c = _interpGatherCost(level);
  // T1 base resources (all 4 nodes) + escalating per-node T2–T6 named material costs
  const mats: ZoneTowerUpgradeCost['mats'] = [];
  if (c.meadow > 0) mats.push(..._BASE4(c.meadow));
  if (c.t1    > 0) mats.push({ ...nodeT2, qty: c.t1 });  // T2 named mat
  if (c.t2    > 0) mats.push({ ...nodeT3, qty: c.t2 });  // T3 named mat
  if (c.t3    > 0) mats.push({ ...nodeT4, qty: c.t3 });  // T4 named mat
  if (c.t4    > 0) mats.push({ ...nodeT5, qty: c.t4 });  // T5 named mat
  if (c.t5    > 0) mats.push({ ...nodeT6, qty: c.t5 });  // T6 named mat
  // c.t6 (col[7]) is reserved — no T7 material exists
  const base: ZoneTowerUpgradeCost = { gold: g, mats };
  if (souls > 0) base.souls = souls;
  return base;
}

// Per-node material tier tables (T1 base → T6 Scarce)
const _forestT = [
  { key: 'rough_lumber',  emoji: '🪵', label: 'Wood'          },  // T1 base
  { key: 'forest_herb',   emoji: '🌿', label: 'Forest Herb'   },  // T2
  { key: 'dusk_mushroom', emoji: '🍄', label: 'Dusk Mushroom' },  // T3
  { key: 'bloodbloom',    emoji: '🌸', label: 'Bloodbloom'    },  // T4
  { key: 'beast_claw',    emoji: '🐾', label: 'Beast Claw'    },  // T5
  { key: 'ancient_bark',  emoji: '🌳', label: 'Ancient Bark'  },  // T6
];
const _mountT = [
  { key: 'iron_chunk',   emoji: '🪨', label: 'Ore'           },  // T1 base
  { key: 'coal_seam',    emoji: '⚫', label: 'Coal Seam'    },  // T2
  { key: 'steel_scrap',  emoji: '🔩', label: 'Steel Scrap'  },  // T3
  { key: 'frost_vein',   emoji: '❄️', label: 'Frost Vein'   },  // T4
  { key: 'thunder_ore',  emoji: '⚡', label: 'Thunder Ore'  },  // T5
  { key: 'mana_stone',   emoji: '🔮', label: 'Mana Stone'   },  // T6
];
const _quarryT = [
  { key: 'common_stone',    emoji: '🧱', label: 'Stone'           },  // T1 base
  { key: 'flint_shard',     emoji: '🔸', label: 'Flint Shard'     },  // T2
  { key: 'amber_chunk',     emoji: '🟠', label: 'Amber Chunk'     },  // T3
  { key: 'sapphire_dust',   emoji: '💙', label: 'Sapphire Dust'   },  // T4
  { key: 'shattered_prism', emoji: '🌟', label: 'Shattered Prism' },  // T5
  { key: 'void_quartz',     emoji: '💜', label: 'Void Quartz'     },  // T6
];
const _fishT = [
  { key: 'river_fish',      emoji: '🐟', label: 'Fish'            },  // T1 base
  { key: 'marsh_shrimp',    emoji: '🦐', label: 'Marsh Shrimp'    },  // T2
  { key: 'deepwater_fish',  emoji: '🐠', label: 'Deepwater Fish'  },  // T3
  { key: 'dark_squid',      emoji: '🦑', label: 'Dark Squid'      },  // T4
  { key: 'abyssal_crawler', emoji: '🐙', label: 'Abyssal Crawler' },  // T5
  { key: 'tidal_rune',      emoji: '🌊', label: 'Tidal Rune'      },  // T6
];

export const ZONE_TOWER_UPGRADES: ZoneTowerUpgrade[] = [

  // ── Combat upgrades (non-Meadow zones) ──────────────────────────────────
  {
    key: 'fortify', type: 'combat',
    emoji: '🛡', label: 'Fortify',
    desc: 'Weaken zone enemies — they spawn with reduced max HP.',
    maxLevel: 1000, effectPerLevel: 'Enemy HP −0.5% per level', accentColor: '#f87171',
    getCost: (level) => _gatherUpgCost(level, 1, _mountT),
  },
  {
    key: 'plunder', type: 'combat',
    emoji: '💰', label: 'Plunder',
    desc: 'Extract more gold from slain enemies in this zone.',
    maxLevel: 1000, effectPerLevel: 'Gold per kill +1% per level', accentColor: '#fbbf24',
    getCost: (level) => _gatherUpgCost(level, 1, _forestT),
  },
  {
    key: 'insight', type: 'combat',
    emoji: '⭐', label: 'Insight',
    desc: 'Sharpen your understanding of this zone, gaining more XP per kill.',
    maxLevel: 1000, effectPerLevel: 'XP per kill +1% per level', accentColor: '#a78bfa',
    getCost: (level) => _gatherUpgCost(level, 1, _quarryT),
  },

  // ── Non-meadow: field node upgrades ──────────────────────────────────────
  {
    key: 'node_spawn', type: 'combat',
    emoji: '🌿', label: 'Node Attunement',
    desc: 'Attune this zone\'s tower to attract more field gathering nodes. Starts at +0.1%/level — every 100 levels the per-level rate increases by 25%.',
    maxLevel: 1000, effectPerLevel: 'Node spawn chance +0.1%/level (×1.25 per 100 lvls)', accentColor: '#34d399',
    getCost: (level) => _gatherUpgCost(level, 1.2, _forestT),
  },
  {
    key: 'node_size', type: 'combat',
    emoji: '🪨', label: 'Node Fortification',
    desc: 'Reinforce emerging nodes — each spawned node has more gather attempts. Starts at +1 attempt/level — every 100 levels the per-level rate increases by 20%.',
    maxLevel: 1000, effectPerLevel: 'Node attempts +1/level (×1.20 per 100 lvls)', accentColor: '#fb923c',
    getCost: (level) => _gatherUpgCost(level, 1.2, _quarryT),
  },
  {
    key: 'node_rarity', type: 'combat',
    emoji: '✨', label: 'Node Rarity',
    desc: 'Attune the tower to draw forth rarer field nodes. Starts at +0.15%/level — every 100 levels the per-level rate increases by 20%.',
    maxLevel: 1000, effectPerLevel: 'Higher-tier spawn chance +0.15%/level (×1.20 per 100 lvls)', accentColor: '#c084fc',
    getCost: (level) => _gatherUpgCost(level, 1.2, _quarryT),
  },
  {
    key: 'drop_rate', type: 'combat',
    emoji: '🎁', label: 'Drop Rate',
    desc: 'Increases the chance for enemies in this zone to drop materials on death.',
    maxLevel: 1000, effectPerLevel: 'Enemy drop chance +0.13% per level', accentColor: '#f472b6',
    getCost: (level) => ({ gold: Math.floor(10_000 * Math.pow(1.23, level)), mats: [] }),
  },
  {
    key: 'drop_pct', type: 'combat',
    emoji: '📈', label: 'Drop %',
    desc: 'Multiplies the amount of gold, XP, items and resources enemies drop in this zone.',
    maxLevel: 1000, effectPerLevel: '+0.2% to all drop amounts per level', accentColor: '#34d399',
    getCost: (level) => ({ gold: Math.floor(12_000 * Math.pow(1.23, level)), mats: [] }),
  },

  // ── Meadow gathering upgrades — Forest Node ──────────────────────────────
  {
    key: 'forest_base', type: 'gather', group: 'forest',
    emoji: '🌾', label: 'Forest Abundance',
    desc: 'Boosts base Lumber yield per gather tick.',
    maxLevel: 1000, effectPerLevel: 'Base yield +5% per level', accentColor: '#4ade80',
    getCost: (level) => _gatherUpgCost(level, 1, _forestT),
  },
  {
    key: 'forest_twin', type: 'gather', group: 'forest',
    emoji: '⚡', label: 'Forest Twin Harvest',
    desc: 'Chance to harvest Lumber twice in a single gather tick.',
    maxLevel: 1000, effectPerLevel: 'Double-tick chance +0.5% per level', accentColor: '#fbbf24',
    getCost: (level) => _gatherUpgCost(level, 1.5, _forestT),
  },
  {
    key: 'forest_zerk', type: 'gather', group: 'forest',
    emoji: '🔥', label: 'Forest Zerk Rush',
    desc: 'Chance to enter a frenzied Lumber rush — ticks every 3s for 2 min.',
    maxLevel: 1000, effectPerLevel: 'Rush chance +0.3% per level', accentColor: '#f97316',
    getCost: (level) => _gatherUpgCost(level, 2, _forestT),
  },
  {
    key: 'forest_vein', type: 'gather', group: 'forest',
    emoji: '💎', label: 'Forest Rich Vein',
    desc: 'Uncovers richer veins — extra rare drop roll each Forest gather.',
    maxLevel: 1000, effectPerLevel: 'Extra rare drop chance +0.5% per level', accentColor: '#a78bfa',
    getCost: (level) => _gatherUpgCost(level, 1.2, _forestT),
  },

  // ── Meadow gathering upgrades — Mountain Node ─────────────────────────────
  {
    key: 'mountain_base', type: 'gather', group: 'mountain',
    emoji: '🌾', label: 'Mountain Abundance',
    desc: 'Boosts base Ore yield per gather tick.',
    maxLevel: 1000, effectPerLevel: 'Base yield +5% per level', accentColor: '#94a3b8',
    getCost: (level) => _gatherUpgCost(level, 1, _mountT),
  },
  {
    key: 'mountain_twin', type: 'gather', group: 'mountain',
    emoji: '⚡', label: 'Mountain Twin Harvest',
    desc: 'Chance to harvest Ore twice in a single gather tick.',
    maxLevel: 1000, effectPerLevel: 'Double-tick chance +0.5% per level', accentColor: '#fbbf24',
    getCost: (level) => _gatherUpgCost(level, 1.5, _mountT),
  },
  {
    key: 'mountain_zerk', type: 'gather', group: 'mountain',
    emoji: '🔥', label: 'Mountain Zerk Rush',
    desc: 'Chance to enter a frenzied Ore rush — ticks every 3s for 2 min.',
    maxLevel: 1000, effectPerLevel: 'Rush chance +0.3% per level', accentColor: '#f97316',
    getCost: (level) => _gatherUpgCost(level, 2, _mountT),
  },
  {
    key: 'mountain_vein', type: 'gather', group: 'mountain',
    emoji: '💎', label: 'Mountain Rich Vein',
    desc: 'Uncovers richer veins — extra rare drop roll each Mountain gather.',
    maxLevel: 1000, effectPerLevel: 'Extra rare drop chance +0.5% per level', accentColor: '#a78bfa',
    getCost: (level) => _gatherUpgCost(level, 1.2, _mountT),
  },

  // ── Meadow gathering upgrades — Quarry Node ───────────────────────────────
  {
    key: 'quarry_base', type: 'gather', group: 'quarry',
    emoji: '🌾', label: 'Quarry Abundance',
    desc: 'Boosts base Stone yield per gather tick.',
    maxLevel: 1000, effectPerLevel: 'Base yield +5% per level', accentColor: '#fb923c',
    getCost: (level) => _gatherUpgCost(level, 1, _quarryT),
  },
  {
    key: 'quarry_twin', type: 'gather', group: 'quarry',
    emoji: '⚡', label: 'Quarry Twin Harvest',
    desc: 'Chance to harvest Stone twice in a single gather tick.',
    maxLevel: 1000, effectPerLevel: 'Double-tick chance +0.5% per level', accentColor: '#fbbf24',
    getCost: (level) => _gatherUpgCost(level, 1.5, _quarryT),
  },
  {
    key: 'quarry_zerk', type: 'gather', group: 'quarry',
    emoji: '🔥', label: 'Quarry Zerk Rush',
    desc: 'Chance to enter a frenzied Stone rush — ticks every 3s for 2 min.',
    maxLevel: 1000, effectPerLevel: 'Rush chance +0.3% per level', accentColor: '#f97316',
    getCost: (level) => _gatherUpgCost(level, 2, _quarryT),
  },
  {
    key: 'quarry_vein', type: 'gather', group: 'quarry',
    emoji: '💎', label: 'Quarry Rich Vein',
    desc: 'Uncovers richer veins — extra rare drop roll each Quarry gather.',
    maxLevel: 1000, effectPerLevel: 'Extra rare drop chance +0.5% per level', accentColor: '#a78bfa',
    getCost: (level) => _gatherUpgCost(level, 1.2, _quarryT),
  },

  // ── Meadow gathering upgrades — Fishing Node ──────────────────────────────
  {
    key: 'fishing_base', type: 'gather', group: 'fishing',
    emoji: '🌾', label: 'Fishing Abundance',
    desc: 'Boosts base Fish yield per gather tick.',
    maxLevel: 1000, effectPerLevel: 'Base yield +5% per level', accentColor: '#38bdf8',
    getCost: (level) => _gatherUpgCost(level, 1, _fishT),
  },
  {
    key: 'fishing_twin', type: 'gather', group: 'fishing',
    emoji: '⚡', label: 'Fishing Twin Harvest',
    desc: 'Chance to harvest Fish twice in a single gather tick.',
    maxLevel: 1000, effectPerLevel: 'Double-tick chance +0.5% per level', accentColor: '#fbbf24',
    getCost: (level) => _gatherUpgCost(level, 1.5, _fishT),
  },
  {
    key: 'fishing_zerk', type: 'gather', group: 'fishing',
    emoji: '🔥', label: 'Fishing Zerk Rush',
    desc: 'Chance to enter a frenzied Fish rush — ticks every 3s for 2 min.',
    maxLevel: 1000, effectPerLevel: 'Rush chance +0.3% per level', accentColor: '#f97316',
    getCost: (level) => _gatherUpgCost(level, 2, _fishT),
  },
  {
    key: 'fishing_vein', type: 'gather', group: 'fishing',
    emoji: '💎', label: 'Fishing Rich Vein',
    desc: 'Uncovers richer veins — extra rare drop roll each Fishing gather.',
    maxLevel: 1000, effectPerLevel: 'Extra rare drop chance +0.5% per level', accentColor: '#a78bfa',
    getCost: (level) => _gatherUpgCost(level, 1.2, _fishT),
  },
];
