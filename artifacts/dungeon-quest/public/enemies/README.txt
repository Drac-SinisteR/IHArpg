HOW TO ADD ENEMY IMAGES
=======================

1. Drop your image file into this folder (public/enemies/)
   Supported formats: .png  .jpg  .webp  .gif

2. Open this file in your editor:
   src/game/data.ts

3. Find the ENEMY_IMAGES section near the top and add an entry:

   export const ENEMY_IMAGES: Record<string, string> = {
     'Goblin':       '/enemies/goblin.png',
     'Forest Wolf':  '/enemies/forest-wolf.png',
   };

   The key must exactly match the enemy name as shown in the game.
   The value is the path starting with /enemies/

4. Save the file — the game hot-reloads and the image appears immediately.

TIPS
----
- Transparent backgrounds (PNG) look best over the zone backgrounds.
- Recommended size: 400×400 px or similar square.
- If no image is set for an enemy, it falls back to the default emoji sprite.
- Enemy names are case-sensitive: 'Goblin' not 'goblin'.

FULL ENEMY NAME LIST (copy-paste ready)
----------------------------------------
Zone 0  - Enchanted Forest:
  'Goblin', 'Forest Wolf', 'Giant Spider', 'Treant', 'Fairy', 'Forest Troll'

Zone 1  - Crystal Cavern:
  'Cave Bat', 'Stone Golem', 'Crystal Scorpion', 'Cave Troll', 'Gem Drake'

Zone 2  - Haunted Castle:
  'Ghost', 'Vampire', 'Werewolf', 'Wight', 'Castle Guard', 'Dark Knight'

Zone 3  - Demon Realm:
  'Imp', 'Fire Demon', 'Shadow Demon', 'Horned Demon', 'Demon Lord'

Zone 4  - Frozen Tundra:
  'Snow Wolf', 'Ice Elemental', 'Frost Giant', 'Blizzard Wraith', 'Frost Wolf', 'Ice Dragon'

Zone 5  - Volcanic Peaks:
  'Magma Slime', 'Lava Golem', 'Fire Drake', 'Volcanic Drake', 'Magma Titan'

Zone 6  - Sunken Ruins:
  'Sea Serpent', 'Drowned Knight', 'Coral Golem', 'Deep Horror', 'Abyssal Kraken'

Zone 7  - Cursed Swamp:
  'Swamp Witch', 'Bog Troll', 'Plague Rat', 'Venom Wyrm', 'Swamp Dragon'

Zone 8  - Shadow Realm:
  'Shadow Stalker', 'Void Wraith', 'Dark Phantom', 'Shadow Colossus', 'Umbra Dragon'

Zone 9  - Crystal Sanctum:
  'Crystal Golem', 'Prism Wraith', 'Quartz Drake', 'Crystal Titan', 'Quartz Dragon'

Zone 10 - Sky Fortress:
  'Wind Elemental', 'Sky Knight', 'Storm Drake', 'Cloud Titan', 'Sky Dragon'

Zone 11 - Ancient Crypt:
  'Skeleton Archer', 'Lich', 'Revenant', 'Crypt Horror', 'Bone Dragon'

Zone 12 - Dragon's Lair:
  'Dragonkin', 'Dragonkin Warrior', 'Dragon Cultist', 'Dragon Champion', 'Elder Dragon'

Zone 13 - Abyssal Depths:
  'Abyssal Leviathan', 'Void Colossus', 'Rift Horror', 'Abyssal Dragon'

Zone 14 - Plague Wastes:
  'Plague Zombie', 'Toxic Golem', 'Plague Wraith', 'Pestilence Dragon'

Zone 15 - Ancient Temple:
  'Temple Guardian', 'Cursed Pharaoh', 'Sand Colossus', 'Temple Dragon'

Zone 16 - Void Abyss:
  'Void Imp', 'Null Beast', 'Entropy Wraith', 'Rift Dragon'

Zone 17 - Celestial Realm:
  'Fallen Angel', 'Celestial Beast', 'Astral Colossus', 'Celestial Dragon'

Zone 18 - Chaos Nexus:
  'Chaos Spawn', 'Entropy Golem', 'Primordial Horror', 'Chaos God'

Zone 19 - Infernal Core:
  'Core Imp', 'Hellfire Golem', 'Infernal Stalker', 'Brimstone Serpent',
  'Soul Furnace', 'Eternal Fiend', 'Inferno Drake', 'Core Titan',
  'Hell Sovereign', 'Infernal God', 'Absolute Evil'
