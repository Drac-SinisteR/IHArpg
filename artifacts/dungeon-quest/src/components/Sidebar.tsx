import React from 'react';
import { useGame } from '@/game/useGame';
import { useClerk } from '@clerk/react';
import { TABS, type Tab } from '@/game/tabs';
import { fmtN } from '@/lib/utils';
import { useGlobalStats } from '@/hooks/useGlobalStats';

const NAV_ITEMS: { tab: Tab; icon: string; label: string }[] = [
  { tab: '🏹 Hunter\'s DB', icon: '🏹', label: "Hunter's DB" },
  { tab: '🏆 Titles',       icon: '🏆', label: 'Titles' },
  { tab: '💀 Souls',        icon: '💀', label: 'Souls' },
  { tab: '🗺 Atlas',        icon: '🗺', label: 'Atlas' },
  { tab: '🏪 Shop',         icon: '🏪', label: 'Shop' },
  { tab: '📊 Status',       icon: '📊', label: 'Status' },
  { tab: '🏅 Boards',       icon: '🏅', label: 'Boards' },
  { tab: '☠ Kill Log',      icon: '☠', label: 'Kill Log' },
  { tab: '📜 Log',          icon: '📜', label: 'Log' },
  { tab: '🌌 The Beyond',   icon: '🌌', label: 'The Beyond' },
  { tab: '📘 Guide',        icon: '📘', label: 'Guide' },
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

  const isDev = ['testIHAsolo','1ManMonsteR','DracSinisteR','SilverDragoN'].includes(player.name) || player.name.toLowerCase() === 'tester';

  const visibleItems = NAV_ITEMS.filter(item => {
    if (item.tab === '💀 Souls' && maxZoneReached < 2) return false;
    return true;
  });

  function handleNav(tab: Tab) {
    if (activeTab === tab) onClear();
    else onTabChange(tab);
  }

  return (
    <aside
      className="sidebar flex flex-col flex-shrink-0 border-r overflow-hidden"
      style={{
        width: '148px',
        background: 'linear-gradient(180deg, rgba(6,8,20,0.99) 0%, rgba(8,10,24,0.98) 100%)',
        borderColor: 'rgba(255,255,255,0.07)',
      }}
    >
      {/* Player avatar + name */}
      <div className="flex flex-col items-center gap-2 px-3 pt-4 pb-3 border-b" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
        <div
          className="w-14 h-14 rounded-full border-2 overflow-hidden flex items-center justify-center flex-shrink-0"
          style={{ borderColor: 'rgba(201,162,39,0.6)', background: 'rgba(0,0,0,0.5)', boxShadow: '0 0 16px rgba(201,162,39,0.25)' }}
        >
          {heroImage ? (
            <img src={heroImage} alt="Hero" className="w-full h-full object-cover" />
          ) : (
            <span style={{ fontSize: '28px', lineHeight: 1 }}>⚔</span>
          )}
        </div>
        <div className="flex flex-col items-center gap-0.5 min-w-0 w-full">
          <span className="text-sm font-black text-white truncate w-full text-center" style={{ textShadow: '0 0 8px rgba(255,255,255,0.3)' }}>
            {player.name}
          </span>
          <span
            className="text-[10px] font-black px-2 py-0.5 rounded-full border"
            style={{ background: 'rgba(99,102,241,0.25)', borderColor: 'rgba(129,140,248,0.5)', color: '#a5b4fc' }}
          >
            Lv. {fmtN(player.level)}
          </span>
        </div>
        {/* Gold */}
        <div className="flex items-center gap-1 text-xs">
          <span className="text-amber-600/70">💰</span>
          <span className="font-mono font-black text-amber-300 tabular-nums text-xs">{fmtN(player.gold)}</span>
        </div>

        {/* Online pill */}
        {!isDev && (
          <div className="flex items-center gap-1 text-[10px] text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse inline-block" />
            {onlinePlayers.length} online
          </div>
        )}
      </div>

      {/* Nav items */}
      <nav className="flex-1 overflow-y-auto py-1" style={{ scrollbarWidth: 'none' }}>
        {/* Sky Fortress */}
        {skyFortressUnlocked && (
          <NavBtn
            icon="🏰" label="Sky Fortress"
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

      {/* Bottom actions */}
      <div className="flex flex-col gap-1 px-2 py-2 border-t" style={{ borderColor: 'rgba(255,255,255,0.07)' }}>
        {/* Chat */}
        <button
          onClick={onChatToggle}
          className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-semibold transition-all"
          style={{
            background: chatOpen ? 'rgba(99,102,241,0.25)' : 'transparent',
            color: chatOpen ? '#c7d2fe' : '#6b7280',
            border: chatOpen ? '1px solid rgba(129,140,248,0.4)' : '1px solid transparent',
          }}
        >
          <span className="w-4 text-center">💬</span>
          <span>Chat</span>
        </button>

        {/* Discord */}
        <a
          href="https://discord.gg/AkPuXJRT8"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs font-semibold transition-all"
          style={{ color: '#6b7280', border: '1px solid transparent' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#a5b4fc'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#6b7280'; }}
        >
          <span className="w-4 text-center">
            <svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
            </svg>
          </span>
          <span>Discord</span>
        </a>

        {/* Log out */}
        <button
          onClick={() => signOut({ redirectUrl: `${import.meta.env.BASE_URL}` })}
          className="w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-xs transition-all"
          style={{ color: '#6b7280', border: '1px solid transparent' }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#f87171'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = '#6b7280'; }}
        >
          <span className="w-4 text-center">🚪</span>
          <span>Log out</span>
        </button>
      </div>
    </aside>
  );
});

function NavBtn({ icon, label, active, onClick }: { icon: string; label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className="w-full flex items-center gap-2 px-3 py-2 text-xs font-semibold transition-all duration-100 text-left"
      style={{
        background: active ? 'rgba(34,211,238,0.12)' : 'transparent',
        color: active ? '#cffafe' : '#94a3b8',
        borderLeft: active ? '2px solid rgba(34,211,238,0.7)' : '2px solid transparent',
        borderRight: 'none',
        borderTop: 'none',
        borderBottom: 'none',
        textShadow: active ? '0 0 8px rgba(34,211,238,0.4)' : 'none',
      }}
    >
      <span className="w-4 text-center flex-shrink-0">{icon}</span>
      <span className="truncate">{label}</span>
    </button>
  );
}
