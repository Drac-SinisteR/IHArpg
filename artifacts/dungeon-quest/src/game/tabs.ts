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
  '🏰 Sky Fortress',
  '🎒 Inventorium',
  '⚒ Crafting',
  '🏬 Market',
  '🤝 Trading',
  '🏰 Zone Tower',
  '💎 Premium',
] as const;

export type Tab = typeof TABS[number];
