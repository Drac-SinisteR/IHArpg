import React from 'react';
import { useGame } from '@/game/useGame';
import { useClerk } from '@clerk/react';
import { type Tab } from '@/game/tabs';
import { fmtN } from '@/lib/utils';
import { useGlobalStats } from '@/hooks/useGlobalStats';

interface SidebarItem {
  label: string;
  icon: React.ReactNode;
  tab: Tab | null;
  onSettings?: () => void;
}

const NAV_ITEMS: SidebarItem[] = [
  { label: 'Overview',     icon: <HomeIcon />,      tab: null },
  { label: 'Character',    icon: <PersonIcon />,    tab: '📊 Status' },
  { label: 'Inventory',    icon: <BagIcon />,       tab: '🏹 Hunter\'s DB' },
  { label: 'Crafting',     icon: <HammerIcon />,    tab: null },
  { label: 'Skills',       icon: <LightningIcon />, tab: null },
  { label: 'Quests',       icon: <ScrollIcon />,    tab: null },
  { label: 'Shop',         icon: <ShopIcon />,      tab: '🏪 Shop' },
  { label: 'Leaderboard',  icon: <TrophyIcon />,    tab: '🏅 Boards' },
  { label: 'Wiki / Guide', icon: <BookIcon />,      tab: '📘 Guide' },
  { label: 'Settings',     icon: <GearIcon />,      tab: null },
];

interface SidebarProps {
  activeTab: Tab | null;
  onTabChange: (t: Tab | null) => void;
  onOptions: () => void;
  heroImage: string | null;
}

export const Sidebar = React.memo(function Sidebar({ activeTab, onTabChange, onOptions, heroImage }: SidebarProps) {
  const { state } = useGame();
  const { signOut } = useClerk();
  const { onlinePlayers } = useGlobalStats();
  const { player } = state;

  const xpPct = player.xpToNext > 0 ? Math.min(1, player.xp / player.xpToNext) : 0;

  function handleNavClick(item: SidebarItem) {
    if (item.label === 'Settings') { onOptions(); return; }
    if (item.tab) onTabChange(item.tab === activeTab ? null : item.tab);
    else onTabChange(null);
  }

  function isActive(item: SidebarItem) {
    if (item.label === 'Overview') return activeTab === null;
    return item.tab !== null && activeTab === item.tab;
  }

  return (
    <aside
      className="flex flex-col flex-shrink-0 border-r"
      style={{ width: '148px', background: '#0d1117', borderColor: 'rgba(255,255,255,0.08)' }}
    >
      {/* Player card */}
      <div className="flex flex-col items-center gap-2 px-3 pt-4 pb-3 border-b" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
        {/* Avatar */}
        <div className="w-12 h-12 rounded-full overflow-hidden flex items-center justify-center border-2 flex-shrink-0"
          style={{ borderColor: 'rgba(255,255,255,0.15)', background: '#1a1f2e' }}>
          {heroImage
            ? <img src={heroImage} alt="Hero" className="w-full h-full object-cover" />
            : <span style={{ fontSize: '22px' }}>⚔</span>}
        </div>

        <div className="flex flex-col items-center gap-1 w-full">
          <span className="text-[13px] font-semibold truncate w-full text-center" style={{ color: '#e2e8f0' }}>
            {player.name}
          </span>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded" style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8' }}>
            Lv. {fmtN(player.level)}
          </span>
          <span className="text-[10px]" style={{ color: '#475569' }}>{getTier(player.level)}</span>
        </div>

        {/* Gold */}
        <div className="flex items-center justify-between w-full text-[11px]">
          <span style={{ color: '#64748b' }}>⚙ Gold</span>
          <span className="font-bold tabular-nums" style={{ color: '#f59e0b' }}>{fmtN(player.gold)}</span>
        </div>

        {/* XP bar */}
        <div className="w-full">
          <div className="flex justify-between text-[10px] mb-1" style={{ color: '#334155' }}>
            <span>XP</span>
            <span className="tabular-nums">{fmtN(player.xp)} / {fmtN(player.xpToNext)}</span>
          </div>
          <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
            <div className="h-full rounded-full transition-all duration-500" style={{ width: `${xpPct * 100}%`, background: '#6366f1' }} />
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-1" style={{ scrollbarWidth: 'none' }}>
        {NAV_ITEMS.map(item => (
          <NavBtn key={item.label} icon={item.icon} label={item.label} active={isActive(item)} onClick={() => handleNavClick(item)} />
        ))}
      </nav>

      {/* Bottom */}
      <div className="border-t pb-1" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
        <button
          onClick={() => signOut({ redirectUrl: `${import.meta.env.BASE_URL}` })}
          className="w-full flex items-center gap-2 px-3 py-2 text-[12px] transition-all"
          style={{ color: '#475569' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#ef4444'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#475569'; }}
        >
          <span className="w-4 flex-shrink-0 flex items-center justify-center">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>
            </svg>
          </span>
          Log out
        </button>
        <div className="flex items-center gap-1.5 px-3 py-1" style={{ color: '#34d399', fontSize: '11px' }}>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse inline-block" />
          Online: {onlinePlayers.length}
        </div>
      </div>
    </aside>
  );
});

function getTier(level: number): string {
  if (level < 10) return 'Novice';
  if (level < 25) return 'Apprentice';
  if (level < 50) return 'Journeyman';
  if (level < 100) return 'Veteran';
  if (level < 200) return 'Elite';
  if (level < 500) return 'Champion';
  if (level < 1000) return 'Legend';
  return 'Mythic';
}

function NavBtn({ icon, label, active, onClick }: { icon: React.ReactNode; label: string; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="w-full flex items-center gap-2 px-3 py-2 text-[12px] font-medium transition-all text-left"
      style={{
        background: active ? 'rgba(255,255,255,0.06)' : 'transparent',
        color: active ? '#e2e8f0' : '#64748b',
        borderLeft: active ? '2px solid #6366f1' : '2px solid transparent',
      }}
      onMouseEnter={e => { if (!active) (e.currentTarget as HTMLElement).style.color = '#94a3b8'; }}
      onMouseLeave={e => { if (!active) (e.currentTarget as HTMLElement).style.color = '#64748b'; }}
    >
      <span className="w-4 flex-shrink-0 flex items-center justify-center">{icon}</span>
      <span className="truncate">{label}</span>
    </button>
  );
}

function HomeIcon() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>; }
function PersonIcon() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>; }
function BagIcon() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>; }
function HammerIcon() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M15 12l-8.5 8.5a2.12 2.12 0 0 1-3-3L12 9"/><path d="M17.64 15L22 10.64"/><path d="M20.91 11.7l-1.25-1.25c-.6-.6-.93-1.4-.93-2.25v-.86L16.01 4.6a5.56 5.56 0 0 0-3.94-1.64H9l.92.82A6.18 6.18 0 0 1 12 8.4v1.56l2 2h2.47l2.26 1.91"/></svg>; }
function LightningIcon() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>; }
function ScrollIcon() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/><polyline points="10 9 9 9 8 9"/></svg>; }
function ShopIcon() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>; }
function TrophyIcon() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="8 21 16 21"/><line x1="12" y1="21" x2="12" y2="17"/><path d="M7 4H4a1 1 0 0 0-1 1v3a4 4 0 0 0 4 4h.5M17 4h3a1 1 0 0 1 1 1v3a4 4 0 0 1-4 4h-.5"/><path d="M7 4h10v8a5 5 0 0 1-10 0z"/></svg>; }
function BookIcon() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>; }
function GearIcon() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>; }
