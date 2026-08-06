import React, { useEffect, useRef, useState } from 'react';
import { useGame } from '@/game/useGame';
import { useClerk } from '@clerk/react';
import { type Tab } from '@/game/tabs';
import { fmtN } from '@/lib/utils';
import { useGlobalStats } from '@/hooks/useGlobalStats';
import { TITLES, TIER_COLORS, TITLE_FONTS, TITLE_FONT_SIZES } from '@/game/titles';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

// Iron palette — matches the rest of the game UI
const G = {
  sectionBg:  'rgba(4,5,8,0.99)',
  sectionBdr: 'rgba(55,70,90,0.55)',
  rowBg:      'rgba(9,11,16,0.97)',
  rowBdr:     '1px solid rgba(50,65,85,0.45)',
  accent:     '#4a6278',
  bright:     '#8aaac8',
  bone:       '#b8c8d8',
  boneDim:    '#a8c0d0',
  ash:        '#2a3a4a',
  ashDim:     '#161e28',
};

function lsKey(username: string) { return `dq_whisper_seen_${username}`; }

function useUnreadWhispers(username: string, logsOpen: boolean): boolean {
  const [unread, setUnread] = useState(false);

  useEffect(() => {
    if (!username || username === 'Hero') return;

    async function check() {
      try {
        const r = await fetch(`${BASE}/api/chat/whispers?username=${encodeURIComponent(username)}`);
        if (!r.ok) return;
        const { whispers } = await r.json() as { whispers: { id: number; username: string; created_at: string }[] };
        const incoming = whispers.filter(w => w.username !== username);
        if (incoming.length === 0) { setUnread(false); return; }
        const newestTs = Math.max(...incoming.map(w => new Date(w.created_at).getTime()));
        const seenTs   = parseInt(localStorage.getItem(lsKey(username)) ?? '0', 10);
        setUnread(newestTs > seenTs);
      } catch { /* silent */ }
    }

    check();
    const id = setInterval(check, 10_000);
    return () => clearInterval(id);
  }, [username]);

  useEffect(() => {
    if (logsOpen && username && username !== 'Hero') {
      localStorage.setItem(lsKey(username), String(Date.now()));
      setUnread(false);
    }
  }, [logsOpen, username]);

  return unread;
}

function GemIcon() {
  return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polygon points="12 2 2 9 12 22 22 9"/><line x1="2" y1="9" x2="22" y2="9"/><line x1="12" y1="2" x2="6" y2="9"/><line x1="12" y1="2" x2="18" y2="9"/></svg>;
}

interface SidebarProps {
  activeTab: Tab | null;
  onTabChange: (t: Tab | null) => void;
  onOptions: () => void;
  heroImage: string | null;
  skyFortressUnlocked: boolean;
  maxZoneReached: number;
}

export const Sidebar = React.memo(function Sidebar({
  activeTab, onTabChange, onOptions, heroImage, skyFortressUnlocked, maxZoneReached,
}: SidebarProps) {
  const { state } = useGame();
  const { signOut } = useClerk();
  const { onlinePlayers } = useGlobalStats();
  const { player } = state;

  const logsOpen = activeTab === '📋 Logs';
  const hasUnreadWhisper = useUnreadWhispers(player.name, logsOpen);

  function nav(tab: Tab | null) {
    onTabChange(activeTab === tab ? null : tab);
  }

  return (
    <aside
      className="hidden md:flex flex-col flex-shrink-0 border-r"
      style={{ width: '160px', background: G.sectionBg, borderColor: G.sectionBdr }}
    >
      {/* Player card — height synced with .topbar-shell (142px) so the
          horizontal divider aligns across the sidebar and center column */}
      <div
        className="relative flex flex-col items-center justify-center gap-1.5 px-3 border-b overflow-hidden flex-shrink-0"
        style={{ height: '142px', borderColor: G.sectionBdr }}
      >
        {/* Emblem — faded into background */}
        <img
          src={`${import.meta.env.BASE_URL}game-emblem.webp`}
          alt=""
          aria-hidden="true"
          className="absolute inset-0 w-full h-full object-contain pointer-events-none select-none"
          style={{ opacity: 0.3, transform: 'scale(1.5)', transformOrigin: 'center center' }}
        />
        {/* Hero avatar */}
        {heroImage && (
          <div
            className="relative w-10 h-10 rounded-full overflow-hidden flex-shrink-0 border"
            style={{ borderColor: G.sectionBdr }}
          >
            <img src={heroImage} alt="Hero" className="w-full h-full object-cover" />
          </div>
        )}
        {/* Name / level / tier / title stack */}
        <div className="relative flex flex-col items-center gap-0.5 w-full min-w-0">
          <span className="text-[14px] font-semibold truncate w-full text-center" style={{ color: G.bone }}>
            {player.name}
          </span>
          <span
            className="text-[12px] font-semibold px-2 py-0.5 rounded"
            style={{ background: G.ash, color: G.bright, border: G.rowBdr }}
          >
            Lv. {fmtN(player.level)}
          </span>
          <span className="text-[12px]" style={{ color: G.boneDim }}>{getTier(player.level)}</span>
          {(() => {
            const dtId = state.displayTitleId;
            if (!dtId) return null;
            const t = TITLES.find(x => x.id === dtId);
            if (!t) return null;
            const col = TIER_COLORS[t.tier];
            const font = TITLE_FONTS[dtId];
            const sz = font ? (TITLE_FONT_SIZES[font] ?? '0.75rem') : '0.75rem';
            return (
              <span
                title={`${t.tier.charAt(0).toUpperCase() + t.tier.slice(1)} title`}
                style={{
                  fontFamily: font ? `'${font}', serif` : undefined,
                  fontSize: sz,
                  color: col.text.replace('text-','').includes('-') ? undefined : col.glow,
                  lineHeight: 1.2,
                  textAlign: 'center',
                  maxWidth: '100%',
                  overflow: 'hidden',
                  textOverflow: 'ellipsis',
                  whiteSpace: 'nowrap',
                  filter: `drop-shadow(0 0 4px ${col.glow})`,
                }}
                className={col.text}
              >
                {t.name}
              </span>
            );
          })()}
        </div>
      </div>

      {/* Nav — scrollable column of buttons */}
      <nav className="flex-1 overflow-y-auto" style={{ scrollbarWidth: 'none' }}>
        <div className="py-1">

        <NavBtn icon={<HomeIcon />}      label="Overview"    active={activeTab === null}               onClick={() => nav(null)} />

        <Divider label="Combat" />
        <NavBtn icon={<HunterIcon />}    label="Hunter's DB"  active={activeTab === "🏹 Hunter's DB"}   onClick={() => nav("🏹 Hunter's DB")} />
        <NavBtn icon={<TrophyIcon />}    label="Titles"       active={activeTab === '🏆 Titles'}        onClick={() => nav('🏆 Titles')} />
        {maxZoneReached >= 2 && (
          <NavBtn icon={<SkullIcon />}   label="Souls"        active={activeTab === '💀 Souls'}         onClick={() => nav('💀 Souls')} />
        )}
        <NavBtn icon={<LogIcon />}       label="Logs"         active={activeTab === '📋 Logs'}          onClick={() => nav('📋 Logs')} pulse={hasUnreadWhisper} />

        <Divider label="World" />
        <NavBtn icon={<EventsIcon />}    label="Events"       active={activeTab === '📅 Events'}        onClick={() => nav('📅 Events')} />
        <NavBtn icon={<MapIcon />}       label="Atlas"        active={activeTab === '🗺 Atlas'}         onClick={() => nav('🗺 Atlas')} />
        <NavBtn icon={<BeyondIcon />}    label="The Beyond"   active={activeTab === '🌌 The Beyond'}    onClick={() => nav('🌌 The Beyond')} />
        {skyFortressUnlocked && (
          <NavBtn icon={<FortIcon />}    label="Sky Fortress" active={activeTab === '🏰 Sky Fortress'}  onClick={() => nav('🏰 Sky Fortress')} />
        )}
        <NavBtn icon={<ZoneTowerIcon />}       label="Zone Tower"       active={activeTab === '🏰 Zone Tower'}       onClick={() => nav('🏰 Zone Tower')} />
        <NavBtn icon={<GatheringTowerIcon />} label="Gathering Tower"  active={activeTab === '🌿 Gathering Tower'}  onClick={() => nav('🌿 Gathering Tower')} />

        <Divider label="Gathering" />
        <NavBtn icon={<BagIcon />}       label="Inventorium"  active={activeTab === '🎒 Inventorium'}  onClick={() => nav('🎒 Inventorium')} />
        <NavBtn icon={<CraftIcon />}     label="Crafting"     active={activeTab === '⚒ Crafting'}      onClick={() => nav('⚒ Crafting')} />
        <NavBtn icon={<EnchantIcon />}  label="Enchant"      active={activeTab === '✨ Enchant'}        onClick={() => nav('✨ Enchant')} />
        <NavBtn icon={<MarketIcon />}    label="Market"       active={activeTab === '🏬 Market'}        onClick={() => nav('🏬 Market')} />
        <NavBtn icon={<TradeIcon />}     label="Trading"      active={activeTab === '🤝 Trading'}       onClick={() => nav('🤝 Trading')} />

        <Divider label="Character" />
        <NavBtn icon={<StatusIcon />}    label="Status"       active={activeTab === '📊 Status'}        onClick={() => nav('📊 Status')} />
        <NavBtn icon={<SkillsIcon />}    label="Skills"       active={activeTab === '⚔ Skills'}         onClick={() => nav('⚔ Skills')} />
        <NavBtn icon={<ShopIcon />}      label="Shop"         active={activeTab === '🏪 Shop'}          onClick={() => nav('🏪 Shop')} />
        <NavBtn icon={<BoardIcon />}     label="Leaderboard"  active={activeTab === '🏅 Boards'}        onClick={() => nav('🏅 Boards')} />
        <NavBtn icon={<GuideIcon />}     label="Wiki / Guide" active={activeTab === '📘 Guide'}         onClick={() => nav('📘 Guide')} />
        <NavBtn icon={<UpdatesIcon />}   label="Updates"      active={activeTab === '📰 Updates'}       onClick={() => nav('📰 Updates')} />

        <Divider label="Store" />
        <NavBtn icon={<GemIcon />}       label="Premium"      active={activeTab === '💎 Premium'}       onClick={() => nav('💎 Premium')} />

        {['1ManMonsteR', 'DracSinisteR', 'SilverDragoN'].includes(player.name) && (<>
          <Divider label="Dev" />
          <NavBtn icon={<DevIcon />}     label="Dev Admin"    active={activeTab === '🛠 Dev Admin'}     onClick={() => nav('🛠 Dev Admin')} />
        </>)}

        <Divider label="" />
        <NavBtn icon={<GearIcon />}      label="Settings"     active={false}                            onClick={onOptions} />
        </div>{/* end py-1 nav buttons wrapper */}
      </nav>

      {/* Footer */}
      <div className="border-t pb-1" style={{ borderColor: G.sectionBdr }}>
        <a
          href="https://discord.gg/AkPuXJRT8"
          target="_blank"
          rel="noopener noreferrer"
          className="w-full flex items-center gap-2 px-3 py-[7px] text-[14px] font-medium transition-all"
          style={{ color: G.bright }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = G.bone; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = G.bright; }}
        >
          <span className="w-4 flex-shrink-0 flex items-center justify-center">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
              <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z"/>
            </svg>
          </span>
          Discord
        </a>
        <button
          onClick={() => signOut({ redirectUrl: `${import.meta.env.BASE_URL}` })}
          className="w-full flex items-center gap-2 px-3 py-2 text-[14px] transition-all"
          style={{ color: G.boneDim }}
          onMouseEnter={e => { (e.currentTarget as HTMLElement).style.color = '#b87a7a'; }}
          onMouseLeave={e => { (e.currentTarget as HTMLElement).style.color = G.boneDim; }}
        >
          <span className="w-4 flex-shrink-0 flex items-center justify-center">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>
            </svg>
          </span>
          Log out
        </button>
        <div className="flex items-center gap-1.5 px-3 py-1" style={{ color: '#34d399', fontSize: '12px' }}>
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

function Divider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 px-3 pt-2 pb-0.5">
      {label && (
        <span
          className="text-xs font-black uppercase tracking-widest flex-shrink-0"
          style={{ color: G.accent }}
        >
          {label}
        </span>
      )}
      <div className="flex-1 h-px" style={{ background: 'rgba(55,70,90,0.5)' }} />
    </div>
  );
}

function NavBtn({
  icon, label, active, onClick, pulse,
}: {
  icon: React.ReactNode;
  label: string;
  active: boolean;
  onClick: () => void;
  pulse?: boolean;
}) {
  const btnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const el = btnRef.current;
    if (!el) return;
    if (pulse && !active) {
      el.style.animation = 'whisper-blink 1.1s ease-in-out infinite';
    } else {
      el.style.animation = '';
      el.style.boxShadow = '';
    }
  }, [pulse, active]);

  return (
    <button
      ref={btnRef}
      onClick={onClick}
      className="w-full flex items-center gap-2 px-3 py-[7px] text-[14px] font-medium transition-colors text-left relative"
      style={{
        background: active ? 'rgba(74,98,120,0.18)' : 'transparent',
        color: pulse && !active ? '#b87a7a' : active ? G.bone : G.boneDim,
        borderLeft: active
          ? `2px solid ${G.accent}`
          : pulse
            ? '2px solid #b87a7a'
            : '2px solid transparent',
      }}
      onMouseEnter={e => {
        if (!active) (e.currentTarget as HTMLElement).style.color = pulse ? '#d4a0a0' : G.bone;
      }}
      onMouseLeave={e => {
        if (!active) (e.currentTarget as HTMLElement).style.color = pulse ? '#b87a7a' : G.boneDim;
      }}
    >
      <span className="w-4 flex-shrink-0 flex items-center justify-center">{icon}</span>
      <span className="truncate">{label}</span>
      {pulse && !active && (
        <span
          className="ml-auto w-2 h-2 rounded-full flex-shrink-0 animate-pulse"
          style={{ background: '#b87a7a', boxShadow: '0 0 6px #b87a7a' }}
        />
      )}
    </button>
  );
}

function HomeIcon()     { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>; }
function EventsIcon()   { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/><path d="M8 14h.01M12 14h.01M16 14h.01M8 18h.01M12 18h.01"/></svg>; }
function HunterIcon()   { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14.5 10c-.83 0-1.5-.67-1.5-1.5v-5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5v5c0 .83-.67 1.5-1.5 1.5z"/><path d="M20.5 10H19V8.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/><path d="M9.5 14.5v5c0 .83-.67 1.5-1.5 1.5s-1.5-.67-1.5-1.5v-5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5z"/><path d="M3.5 14H5v1.5c0 .83-.67 1.5-1.5 1.5S2 16.33 2 15.5 2.67 14 3.5 14z"/><path d="M14 14.5c0-.83.67-1.5 1.5-1.5h5c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5h-5c-.83 0-1.5-.67-1.5-1.5z"/><path d="M15.5 19H14v1.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5-.67-1.5-1.5-1.5z"/><path d="M10 9.5C10 8.67 9.33 8 8.5 8h-5C2.67 8 2 8.67 2 9.5S2.67 11 3.5 11h5c.83 0 1.5-.67 1.5-1.5z"/><path d="M8.5 5H10V3.5C10 2.67 9.33 2 8.5 2S7 2.67 7 3.5 7.67 5 8.5 5z"/></svg>; }
function TrophyIcon()   { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="8 21 16 21"/><line x1="12" y1="21" x2="12" y2="17"/><path d="M7 4H4a1 1 0 0 0-1 1v3a4 4 0 0 0 4 4h.5M17 4h3a1 1 0 0 1 1 1v3a4 4 0 0 1-4 4h-.5"/><path d="M7 4h10v8a5 5 0 0 1-10 0z"/></svg>; }
function SkullIcon()    { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 21H7a2 2 0 0 1-2-2v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1a2 2 0 0 1-2 2h-2"/><circle cx="12" cy="9" r="6"/><line x1="9" y1="17" x2="9" y2="21"/><line x1="15" y1="17" x2="15" y2="21"/></svg>; }
function LogIcon()      { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>; }
function MapIcon()      { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>; }
function BeyondIcon()   { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/><line x1="2" y1="12" x2="22" y2="12"/></svg>; }
function FortIcon()     { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 21V9l9-7 9 7v12"/><path d="M9 21V12h6v9"/></svg>; }
function ZoneTowerIcon(){ return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><rect x="5" y="2" width="14" height="3" rx="1"/><rect x="7" y="5" width="10" height="17" rx="1"/><line x1="10" y1="9" x2="14" y2="9"/><line x1="10" y1="13" x2="14" y2="13"/><line x1="10" y1="17" x2="14" y2="17"/></svg>; }
function GatheringTowerIcon(){ return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 22V12"/><path d="M12 12C12 12 7 9 7 5a5 5 0 0 1 10 0c0 4-5 7-5 7z"/><path d="M12 12c0 0-3 2-3 5"/><path d="M12 12c0 0 3 2 3 5"/></svg>; }
function StatusIcon()   { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>; }
function SkillsIcon()   { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14.5 10c-.83 0-1.5-.67-1.5-1.5v-5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5v5c0 .83-.67 1.5-1.5 1.5z"/><path d="M20.5 10H19V8.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/><path d="M9.5 14c.83 0 1.5.67 1.5 1.5v5c0 .83-.67 1.5-1.5 1.5S8 21.33 8 20.5v-5c0-.83.67-1.5 1.5-1.5z"/><path d="M3.5 14H5v1.5c0 .83-.67 1.5-1.5 1.5S2 16.33 2 15.5 2.67 14 3.5 14z"/><path d="M14 14.5c0-.83.67-1.5 1.5-1.5h5c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5h-5c-.83 0-1.5-.67-1.5-1.5z"/><path d="M15.5 9H14V7.5"/><path d="M10 9.5C10 8.67 9.33 8 8.5 8H3.5C2.67 8 2 8.67 2 9.5S2.67 11 3.5 11h5c.83 0 1.5-.67 1.5-1.5z"/><path d="M10 14.5V16"/></svg>; }
function ShopIcon()     { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>; }
function BoardIcon()    { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>; }
function GuideIcon()    { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>; }
function UpdatesIcon()  { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8"/><path d="M15 18h-5"/><path d="M10 6h8v4h-8z"/></svg>; }
function GearIcon()     { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>; }
function BagIcon()      { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"/><line x1="3" y1="6" x2="21" y2="6"/><path d="M16 10a4 4 0 0 1-8 0"/></svg>; }
function CraftIcon()    { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/></svg>; }
function EnchantIcon()  { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 2l2.4 7.4H22l-6.2 4.5 2.4 7.4L12 17l-6.2 4.3 2.4-7.4L2 9.4h7.6z"/></svg>; }
function MarketIcon()   { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4zm-8 2a2 2 0 1 1-4 0 2 2 0 0 1 4 0z"/></svg>; }
function TradeIcon()    { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M17 1l4 4-4 4"/><path d="M3 11V9a4 4 0 0 1 4-4h14"/><path d="M7 23l-4-4 4-4"/><path d="M21 13v2a4 4 0 0 1-4 4H3"/></svg>; }
function DevIcon()      { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>; }
