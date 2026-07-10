export const TABS = [
  '🏹 Hunter\'s DB',
  '🏆 Titles',
  '💀 Souls',
  '🏪 Shop',
  '📊 Status',
  '🏅 Boards',
  '☠ Kill Log',
  '📜 Log',
  '🗺 Atlas',
  '🌌 The Beyond',
  '📘 Guide',
] as const;

export type Tab = typeof TABS[number];
