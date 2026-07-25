export const TABS = [
  '🏹 Hunter\'s DB',
  '🏆 Titles',
  '💀 Souls',
  '🏪 Shop',
  '📊 Status',
  '⚔ Skills',
  '🏅 Boards',
  '📋 Logs',
  '🗺 Atlas',
  '🌌 The Beyond',
  '📘 Guide',
  '📰 Updates',
  '🏰 Sky Fortress',
  '🎒 Inventorium',
  '⚒ Crafting',
  '✨ Enchant',
  '🏬 Market',
  '🤝 Trading',
  '🏰 Zone Tower',
  '💎 Premium',
] as const;

export type Tab = typeof TABS[number];
