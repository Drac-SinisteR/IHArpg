export const TABS = [
  '🏹 Hunter\'s DB',
  '🏆 Titles',
  '💀 Souls',
  '🏪 Shop',
  '📊 Status',
  '⚔ Skills',
  '🏅 Boards',
  '☠ Kill Log',
  '📜 Log',
  '🗺 Atlas',
  '🌌 The Beyond',
  '📘 Guide',
  '🏰 Sky Fortress',
  '🎒 Inventorium',
  '⚒ Crafting',
  '🏬 Market',
  '🏰 Zone Tower',
  '💎 Premium',
] as const;

export type Tab = typeof TABS[number];
