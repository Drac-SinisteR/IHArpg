import React from 'react';
import { useGame } from '@/game/useGame';
import { useClerk } from '@clerk/react';
import { type Tab } from '@/game/tabs';
import { fmtN } from '@/lib/utils';
import { useGlobalStats } from '@/hooks/useGlobalStats';
import { ZONES } from '@/game/data';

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
  const zoneData = ZONES[state.zone.zoneId];
  const killsToAdvance = zoneData?.killsToAdvance ?? Infinity;
  const killsInZone = state.zone.killsInZone;

  const xpPct = player.xpToNext > 0 ? Math.min(1, player.xp / player.xpToNext) : 0;

  function nav(tab: Tab | null) {
    onTabChange(activeTab === tab ? null : tab);
  }

  return (
    <aside
      className="flex flex-col flex-shrink-0 border-r"
      style={{ width: '160px', background: '#0d1117', borderColor: 'rgba(255,255,255,0.08)' }}
    >
      {/* Player card */}
      <div className="flex flex-col items-center gap-2 px-3 pt-4 pb-3 border-b" style={{ borderColor: 'rgba(255,255,255,0.08)' }}>
        <div className="w-12 h-12 rounded-full overflow-hidden flex items-center justify-center border-2 flex-shrink-0"
          style={{ borderColor: 'rgba(255,255,255,0.15)', background: '#1a1f2e' }}>
          {heroImage
            ? <img src={heroImage} alt="Hero" className="w-full h-full object-cover" />
            : <span style={{ fontSize: '22px' }}>⚔</span>}
        </div>
        <div className="flex flex-col items-center gap-1 w-full">
          <span className="text-[13px] font-semibold truncate w-full text-center" style={{ color: '#e2e8f0' }}>{player.name}</span>
          <span className="text-[11px] font-semibold px-2 py-0.5 rounded" style={{ background: 'rgba(99,102,241,0.15)', color: '#818cf8' }}>
            Lv. {fmtN(player.level)}
          </span>
          {killsToAdvance < Infinity ? (
            <span className="text-[10px] tabular-nums" style={{ color: '#475569' }}>
              ☠ {fmtN(killsInZone)} / {fmtN(killsToAdvance)}
            </span>
          ) : (
            <span className="text-[10px]" style={{ color: '#475569' }}>☠ {fmtN(killsInZone)} kills</span>
          )}
        </div>
        <div className="flex items-center justify-between w-full text-[11px]">
          <span style={{ color: '#64748b' }}>⚙ Gold</span>
          <span className="font-bold tabular-nums" style={{ color: '#f59e0b' }}>{fmtN(player.gold)}</span>
        </div>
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

        {/* Main game view */}
        <NavBtn icon={<HomeIcon />}    label="Overview"    active={activeTab === null}                  onClick={() => nav(null)} />

        {/* Combat & Progress */}
        <Divider label="Combat" />
        <NavBtn icon={<HunterIcon />}  label="Hunter's DB"  active={activeTab === "🏹 Hunter's DB"}     onClick={() => nav("🏹 Hunter's DB")} />
        <NavBtn icon={<TrophyIcon />}  label="Titles"       active={activeTab === '🏆 Titles'}          onClick={() => nav('🏆 Titles')} />
        {maxZoneReached >= 2 && (
          <NavBtn icon={<SkullIcon />} label="Souls"        active={activeTab === '💀 Souls'}           onClick={() => nav('💀 Souls')} />
        )}
        <NavBtn icon={<KillIcon />}    label="Kill Log"     active={activeTab === '☠ Kill Log'}         onClick={() => nav('☠ Kill Log')} />
        <NavBtn icon={<LogIcon />}     label="Log"          active={activeTab === '📜 Log'}             onClick={() => nav('📜 Log')} />

        {/* World */}
        <Divider label="World" />
        <NavBtn icon={<MapIcon />}     label="Atlas"        active={activeTab === '🗺 Atlas'}           onClick={() => nav('🗺 Atlas')} />
        <NavBtn icon={<BeyondIcon />}  label="The Beyond"   active={activeTab === '🌌 The Beyond'}      onClick={() => nav('🌌 The Beyond')} />
        {skyFortressUnlocked && (
          <NavBtn icon={<FortIcon />}  label="Sky Fortress" active={activeTab === '🏰 Sky Fortress'}    onClick={() => nav('🏰 Sky Fortress')} />
        )}

        {/* Progression */}
        <Divider label="Character" />
        <NavBtn icon={<StatusIcon />}  label="Status"       active={activeTab === '📊 Status'}          onClick={() => nav('📊 Status')} />
        <NavBtn icon={<ShopIcon />}    label="Shop"         active={activeTab === '🏪 Shop'}            onClick={() => nav('🏪 Shop')} />
        <NavBtn icon={<BoardIcon />}   label="Leaderboard"  active={activeTab === '🏅 Boards'}          onClick={() => nav('🏅 Boards')} />
        <NavBtn icon={<GuideIcon />}   label="Wiki / Guide" active={activeTab === '📘 Guide'}           onClick={() => nav('📘 Guide')} />

        {/* Settings */}
        <Divider label="" />
        <NavBtn icon={<GearIcon />}    label="Settings"     active={false}                              onClick={onOptions} />
      </nav>

      {/* Footer */}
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


function Divider({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2 px-3 pt-2 pb-0.5">
      {label && <span className="text-[9px] font-semibold uppercase tracking-widest flex-shrink-0" style={{ color: '#334155' }}>{label}</span>}
      <div className="flex-1 h-px" style={{ background: 'rgba(255,255,255,0.05)' }} />
    </div>
  );
}

function NavBtn({ icon, label, active, onClick }: { icon: React.ReactNode; label: string; active: boolean; onClick: () => void }) {
  return (
    <button onClick={onClick}
      className="w-full flex items-center gap-2 px-3 py-[7px] text-[12px] font-medium transition-all text-left"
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

function HomeIcon()   { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 9l9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><polyline points="9 22 9 12 15 12 15 22"/></svg>; }
function HunterIcon() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14.5 10c-.83 0-1.5-.67-1.5-1.5v-5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5v5c0 .83-.67 1.5-1.5 1.5z"/><path d="M20.5 10H19V8.5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5-.67 1.5-1.5 1.5z"/><path d="M9.5 14.5v5c0 .83-.67 1.5-1.5 1.5s-1.5-.67-1.5-1.5v-5c0-.83.67-1.5 1.5-1.5s1.5.67 1.5 1.5z"/><path d="M3.5 14H5v1.5c0 .83-.67 1.5-1.5 1.5S2 16.33 2 15.5 2.67 14 3.5 14z"/><path d="M14 14.5c0-.83.67-1.5 1.5-1.5h5c.83 0 1.5.67 1.5 1.5s-.67 1.5-1.5 1.5h-5c-.83 0-1.5-.67-1.5-1.5z"/><path d="M15.5 19H14v1.5c0 .83.67 1.5 1.5 1.5s1.5-.67 1.5-1.5-.67-1.5-1.5-1.5z"/><path d="M10 9.5C10 8.67 9.33 8 8.5 8h-5C2.67 8 2 8.67 2 9.5S2.67 11 3.5 11h5c.83 0 1.5-.67 1.5-1.5z"/><path d="M8.5 5H10V3.5C10 2.67 9.33 2 8.5 2S7 2.67 7 3.5 7.67 5 8.5 5z"/></svg>; }
function TrophyIcon() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polyline points="8 21 16 21"/><line x1="12" y1="21" x2="12" y2="17"/><path d="M7 4H4a1 1 0 0 0-1 1v3a4 4 0 0 0 4 4h.5M17 4h3a1 1 0 0 1 1 1v3a4 4 0 0 1-4 4h-.5"/><path d="M7 4h10v8a5 5 0 0 1-10 0z"/></svg>; }
function SkullIcon()  { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M9 21H7a2 2 0 0 1-2-2v-1a5 5 0 0 1 5-5h4a5 5 0 0 1 5 5v1a2 2 0 0 1-2 2h-2"/><circle cx="12" cy="9" r="6"/><line x1="9" y1="17" x2="9" y2="21"/><line x1="15" y1="17" x2="15" y2="21"/></svg>; }
function KillIcon()   { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><line x1="4.93" y1="4.93" x2="19.07" y2="19.07"/></svg>; }
function LogIcon()    { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></svg>; }
function MapIcon()    { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><polygon points="3 6 9 3 15 6 21 3 21 18 15 21 9 18 3 21"/><line x1="9" y1="3" x2="9" y2="18"/><line x1="15" y1="6" x2="15" y2="21"/></svg>; }
function BeyondIcon() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="10"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/><line x1="2" y1="12" x2="22" y2="12"/></svg>; }
function FortIcon()   { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M3 21V9l9-7 9 7v12"/><path d="M9 21V12h6v9"/></svg>; }
function StatusIcon() { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>; }
function ShopIcon()   { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="9" cy="21" r="1"/><circle cx="20" cy="21" r="1"/><path d="M1 1h4l2.68 13.39a2 2 0 0 0 2 1.61h9.72a2 2 0 0 0 2-1.61L23 6H6"/></svg>; }
function BoardIcon()  { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>; }
function GuideIcon()  { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20"/><path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z"/></svg>; }
function GearIcon()   { return <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="12" cy="12" r="3"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>; }
