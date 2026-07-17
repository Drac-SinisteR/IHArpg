import React from 'react';
import { useGame } from '@/game/useGame';
import { useClerk } from '@clerk/react';
import { type Tab } from '@/game/tabs';
import { fmtN } from '@/lib/utils';
import { useGlobalStats } from '@/hooks/useGlobalStats';
import { HpBar } from './HpBar';

const NAV_ITEMS: { tab: Tab; label: string; icon: React.ReactNode }[] = [
  { tab: '🏹 Hunter\'s DB', label: "Hunter's DB",  icon: <HunterIcon /> },
  { tab: '🏆 Titles',       label: 'Titles',        icon: <TrophyIcon /> },
  { tab: '💀 Souls',        label: 'Souls',         icon: <SkullIcon /> },
  { tab: '🗺 Atlas',        label: 'Atlas',         icon: <MapIcon /> },
  { tab: '🏪 Shop',         label: 'Shop',          icon: <ShopIcon /> },
  { tab: '📊 Status',       label: 'Status',        icon: <ChartIcon /> },
  { tab: '🏅 Boards',       label: 'Leaderboard',   icon: <BoardIcon /> },
  { tab: '☠ Kill Log',      label: 'Kill Log',      icon: <KillIcon /> },
  { tab: '🌌 The Beyond',   label: 'The Beyond',    icon: <BeyondIcon /> },
  { tab: '📘 Guide',        label: 'Wiki / Guide',  icon: <GuideIcon /> },
];

interface SidebarProps {
  activeTab: Tab | null;
  onTabChange: (t: Tab) => void;
  onClear: () => void;
  chatOpen: boolean;
  onChatToggle: () => void;
  skyFortressUnlocked: boolean;
  maxZoneReached: number;
  heroImage: string | null;
}

export const Sidebar = React.memo(function Sidebar({
  activeTab, onTabChange, onClear, chatOpen, onChatToggle,
  skyFortressUnlocked, maxZoneReached, heroImage,
}: SidebarProps) {
  const { state } = useGame();
  const { signOut } = useClerk();
  const { player } = state;
  const { onlinePlayers } = useGlobalStats();

  const visibleItems = NAV_ITEMS.filter(item => {
    if (item.tab === '💀 Souls' && maxZoneReached < 2) return false;
    return true;
  });

  function handleNav(tab: Tab) {
    if (activeTab === tab) onClear();
    else onTabChange(tab);
  }

  const xpPct = player.xpToNext > 0 ? Math.min(1, player.xp / player.xpToNext) : 0;

  return (
    <aside
      className="flex flex-col flex-shrink-0 border-r overflow-hidden"
      style={{
        width: '160px',
        background: '#0d1117',
        borderColor: 'rgba(255,255,255,0.08)',
      }}
    >
      {/* Player card */}
      <div
        className="flex flex-col items-center gap-2 px-3 pt-4 pb-3 border-b"
        style={{ borderColor: 'rgba(255,255,255,0.08)' }}
      >
        {/* Avatar */}
        <div
          className="w-[52px] h-[52px] rounded-full overflow-hidden flex items-center justify-center flex-shrink-0 border-2"
          style={{ borderColor: 'rgba(255,255,255,0.15)', background: '#1a1f2e' }}
        >
          {heroImage ? (
            <img src={heroImage} alt="Hero" className="w-full h-full object-cover" />
          ) : (
            <span style={{ fontSize: '24px', lineHeight: 1 }}>⚔</span>
          )}
        </div>

        {/* Name + level */}
        <div className="flex flex-col items-center gap-1 w-full">
          <span className="text-[13px] font-semibold truncate w-full text-center" style={{ color: '#e2e8f0' }}>
            {player.name}
          </span>
          <span
            className="text-[11px] font-semibold px-2 py-0.5 rounded"
            style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8' }}
          >
            Lv. {fmtN(player.level)}
          </span>
          <span className="text-[10px]" style={{ color: '#475569' }}>
            {getTier(player.level)}
          </span>
        </div>

        {/* Gold */}
        <div className="flex items-center gap-1.5 w-full justify-center">
          <span style={{ color: '#f59e0b', fontSize: '11px' }}>⚙</span>
          <span className="text-xs font-semibold tabular-nums" style={{ color: '#f59e0b' }}>
            Gold
          </span>
          <span className="text-xs font-bold tabular-nums ml-auto" style={{ color: '#f1f5f9' }}>
            {fmtN(player.gold)}
          </span>
        </div>

        {/* XP bar */}
        <div className="w-full">
          <div className="flex justify-between text-[10px] mb-1" style={{ color: '#475569' }}>
            <span>XP</span>
            <span className="tabular-nums">{fmtN(player.xp)} / {fmtN(player.xpToNext)}</span>
          </div>
          <div className="w-full h-1.5 rounded-full overflow-hidden" style={{ background: 'rgba(255,255,255,0.06)' }}>
            <div
              className="h-full rounded-full transition-all duration-500"
              style={{ width: `${xpPct * 100}%`, background: '#6366f1' }}
            />
          </div>
        </div>
      </div>

      {/* Nav */}
      <nav className="flex-1 overflow-y-auto py-1" style={{ scrollbarWidth: 'none' }}>
        {skyFortressUnlocked && (
          <NavBtn
            icon={<FortressIcon />}
            label="Sky Fortress"
            active={activeTab === '🏰 Sky Fortress'}
            onClick={() => handleNav('🏰 Sky Fortress')}
          />
        )}
        {visibleItems.map(item => (
          <NavBtn
            key={item.tab}
            icon={item.icon}
            label={item.label}
            active={activeTab === item.tab}
            onClick={() => handleNav(item.tab)}
          />
        ))}
      </nav>

      {/* Bottom */}
      <div className="flex flex-col border-t pb-1" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
        <NavBtn icon={<ChatIcon />} label="Chat" active={chatOpen} onClick={onChatToggle} />
        <a
          href="https://discord.gg/AkPuXJRT8"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center gap-2.5 px-4 py-2 text-[12px] transition-all"
          style={{ color: '#475569' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#7c83c4'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#475569'; }}
        >
          <span className="w-4 flex-shrink-0">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028c.462-.63.874-1.295 1.226-1.994a.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03z"/>
            </svg>
          </span>
          Discord
        </a>
        <button
          onClick={() => signOut({ redirectUrl: `${import.meta.env.BASE_URL}` })}
          className="w-full flex items-center gap-2.5 px-4 py-2 text-[12px] transition-all"
          style={{ color: '#475569' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#ef4444'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#475569'; }}
        >
          <span className="w-4 flex-shrink-0">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>
            </svg>
          </span>
          Log out
        </button>

        {/* Online count */}
        <div className="flex items-center gap-1.5 px-4 py-1.5 mt-0.5" style={{ color: '#34d399', fontSize: '11px' }}>
          <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse inline-block flex-shrink-0" />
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
    <button
      onClick={onClick}
      className="w-full flex items-center gap-2.5 px-4 py-2 text-[12px] font-medium transition-all duration-100 text-left"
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

function HunterIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>; }
function TrophyIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="8 21 16 21"/><line x1="12" y1="21" x2="12" y2="17"/><path d="M7 4H4a1 1 0 0 0-1 1v3a4 4 0 0 0 4 4h.5M17 4h3a1 1 0 0 1 1 1v3a4 4 0 0 1-4 4h-.5"/><path d="M7 4h10v8a5 5 0 0 1-10 0z"/></svg>; }
function SkullIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 21H7a2 2 0 0 1-2-2v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1a2 2 0 0 1-2 2h-2M12 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14z"/><line x1="9" y1="17" x2="9" y2="21"/><line x1="15" y1="17" x2="15" y2="21"/></svg>; }
function MapIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>; }
function ShopIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>; }
function ChartIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>; }
function BoardIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>; }
function KillIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14.5 10c-.83 0-1.5-.67-1.5-1.5v-5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5v5c0 .83-.67 1.5-1.5 1.5z"/><path d="M20.5 10H19V8.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/><path d="M9.5 14.5v5c0 .83-.67 1.5-1.5 1.5s-1.5-.67-1.5-1.5v-5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5z"/><path d="M3.5 14H5v1.5c0 .83-.67 1.5-1.5 1.5S2 16.33 2 15.5 2.67 14 3.5 14z"/><path d="M14 14.5c0-.83.67-1.5 1.5-1.5h5c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5h-5c-.83 0-1.5-.67-1.5-1.5z"/><path d="M15.5 19H14v1.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5-.67-1.5-1.5-1.5z"/><path d="M10 9.5C10 8.67 9.33 8 8.5 8h-5C2.67 8 2 8.67 2 9.5S2.67 11 3.5 11h5c.83 0 1.5-.67 1.5-1.5z"/><path d="M8.5 5H10V3.5C10 2.67 9.33 2 8.5 2S7 2.67 7 3.5 7.67 5 8.5 5z"/></svg>; }
function BeyondIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/><line x1="2" y1="12" x2="22" y2="12"/></svg>; }
function GuideIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>; }
function FortressIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 21V9l9-7 9 7v12"/><path d="M9 21V12h6v9"/><path d="M3 9l9-7 9 7"/></svg>; }
function ChatIcon() { return <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>; }
