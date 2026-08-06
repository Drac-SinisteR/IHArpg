import { useState } from 'react';
import { useGame } from '@/game/useGame';
import { useGlobalStats } from '@/hooks/useGlobalStats';
import { ZONES, getZoneName } from '@/game/data';
import { fmtN } from '@/lib/utils';
import { G, BoardCard, GATHER_LABEL, fmtGather } from './tabUtils';
import type { BoardSort } from './tabUtils';

export function BoardsTab() {
  const { state } = useGame();
  const stats = useGlobalStats();
  const { topPlayer, totalDeaths, onlinePlayers, todayPlayers } = stats;
  const [sortBy, setSortBy]   = useState<BoardSort>('kills');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const onlineSet = new Set(onlinePlayers.map(p => p.username));
  const DEV_ACCOUNTS = new Set(['1ManMonsteR', 'DracSinisteR', 'SilverDragoN', 'testIHAsolo']);

  function handleSort(col: BoardSort) {
    if (col === sortBy) setSortDir(d => d === 'desc' ? 'asc' : 'desc');
    else { setSortBy(col); setSortDir('desc'); }
  }

  const sortFn = (a: (typeof todayPlayers)[0], b: (typeof todayPlayers)[0]) => {
    let diff = 0;
    if (sortBy === 'kills')  diff = b.total_kills - a.total_kills;
    else if (sortBy === 'level')  diff = b.player_level - a.player_level;
    else if (sortBy === 'zone')   diff = (b.current_zone_id ?? 0) - (a.current_zone_id ?? 0);
    else if (sortBy === 'gather') diff = b.top_gather_level - a.top_gather_level;
    return sortDir === 'desc' ? diff : -diff;
  };

  const rankedPlayers = todayPlayers.filter(p => !DEV_ACCOUNTS.has(p.username)).sort(sortFn);
  const devPlayers    = todayPlayers.filter(p =>  DEV_ACCOUNTS.has(p.username));

  const bossCountMap = state.zoneBossKillCount ?? {};
  const clearedZoneIds = Object.keys(bossCountMap).map(Number).filter(id => bossCountMap[id] > 0);
  const furthestClearedId = clearedZoneIds.length > 0 ? Math.max(...clearedZoneIds) : -1;
  const furthestClearedZone = furthestClearedId >= 0 ? (ZONES[furthestClearedId] ?? null) : null;
  const furthestClearedCount = furthestClearedId >= 0 ? (bossCountMap[furthestClearedId] ?? 0) : 0;

  function SortBtn({ col, label, align, span }: { col: BoardSort; label: string; align: string; color?: string; span: string }) {
    const active = sortBy === col;
    const arrow = active ? (sortDir === 'desc' ? ' ▼' : ' ▲') : '';
    return (
      <button
        onClick={() => handleSort(col)}
        className={`${span} ${align} cursor-pointer transition-colors`}
        style={{ color: active ? G.bright : G.boneDim, textDecoration: active ? 'underline' : 'none', textUnderlineOffset: '2px' }}
      >{label}{arrow}</button>
    );
  }

  return (
    <div className="flex flex-col gap-4">

      {/* ── Personal bests ── */}
      <div>
        <div className="text-xs uppercase tracking-widest font-bold mb-1.5" style={{ color: G.bone }}>⭐ Personal Bests</div>
        <BoardCard
          icon="🏰" label="Furthest Zone Cleared" value={furthestClearedZone ? furthestClearedZone.name : '—'}
          sub={furthestClearedZone ? `Cleared ${furthestClearedCount} time${furthestClearedCount !== 1 ? 's' : ''}` : 'No zone cleared yet'}
          color="" glow=""
        />
      </div>

      {/* ── Summary cards ── */}
      <div className="grid grid-cols-3 gap-2">
        <BoardCard icon="👑" label="#1 Player" value={topPlayer?.username ?? '—'}
          sub={topPlayer ? `☠ ${fmtN(topPlayer.total_kills)} · ${getZoneName(topPlayer.furthest_zone_id)}` : 'No champion yet'}
          color="" glow="" />
        <BoardCard icon="💀" label="Global Deaths" value={totalDeaths.toLocaleString()}
          sub="all players, all time" color="" glow="" />
        <BoardCard icon="🟢" label="Players Online" value={String(onlinePlayers.length)}
          sub="active last 2 min" color="" glow="" />
      </div>

      {/* ── Active today ── */}
      <div>
        <div className="text-xs uppercase tracking-widest font-bold mb-1.5 flex items-center gap-1.5" style={{ color: G.bone }}>
          <span>📅 Active Today</span>
          <span className="normal-case tracking-normal font-semibold" style={{ color: G.boneDim }}>({todayPlayers.length} player{todayPlayers.length !== 1 ? 's' : ''})</span>
        </div>
        <div className="rounded-xl overflow-hidden" style={{ border: G.sectionBdr }}>
          {/* Header row — col layout: 3 name | 1 lv | 2 kills | 3 gather | 3 zone */}
          <div className="grid grid-cols-12 gap-1 px-3 py-1.5 text-xs uppercase tracking-widest font-bold select-none" style={{ background: G.ash }}>
            <span className="col-span-3" style={{ color: G.bone }}>Player</span>
            <SortBtn col="level"  label="Lv."    align="text-center" span="col-span-1" />
            <SortBtn col="kills"  label="Kills"  align="text-right"  span="col-span-2" />
            <SortBtn col="gather" label="Gather" align="text-right"  span="col-span-3" />
            <SortBtn col="zone"   label="Zone"   align="text-right"  span="col-span-3" />
          </div>
          <div className="max-h-72 overflow-y-auto">
            {todayPlayers.length === 0 ? (
              <div className="px-3 py-6 text-center text-sm" style={{ color: G.boneDim }}>No one has played today yet — be the first!</div>
            ) : (
              <>
                {rankedPlayers.map((p, i) => {
                  const isOnline = onlineSet.has(p.username);
                  return (
                    <div
                      key={p.username}
                      className="grid grid-cols-12 gap-1 items-center px-3 py-1.5 text-sm hover:bg-white/[0.02] transition-colors"
                      style={{ background: i % 2 === 0 ? 'rgba(9,11,16,0.5)' : 'transparent' }}
                    >
                      <span className="col-span-3 flex items-center gap-1 min-w-0">
                        {i === 0 && <span className="flex-shrink-0 text-sm">🥇</span>}
                        {i === 1 && <span className="flex-shrink-0 text-sm">🥈</span>}
                        {i === 2 && <span className="flex-shrink-0 text-sm">🥉</span>}
                        {i > 2   && <span className="flex-shrink-0 w-4" />}
                        <span className="inline-block w-1.5 h-1.5 rounded-full flex-shrink-0" style={isOnline ? { background: '#34d399', boxShadow: '0 0 6px rgba(52,211,153,0.9)' } : { background: '#2a3a4a' }} />
                        <span className="font-semibold truncate" style={{ color: G.bone }}>{p.username}</span>
                      </span>
                      <span className="col-span-1 text-center font-bold tabular-nums" style={{ color: G.bright }}>{p.player_level}</span>
                      <span className="col-span-2 text-right font-mono font-semibold tabular-nums" style={{ color: G.bright }}>{fmtN(p.total_kills)}</span>
                      <span className="col-span-3 text-right truncate text-xs" style={{ color: G.pos }}>{fmtGather(p.top_gather_skill ?? 'forest', p.top_gather_level ?? 1)}</span>
                      <span className="col-span-3 text-right truncate text-xs" style={{ color: G.bright }}>{getZoneName(p.current_zone_id ?? 0)}</span>
                    </div>
                  );
                })}

                {/* ── Dev section ── */}
                {devPlayers.length > 0 && (
                  <>
                    <div className="px-3 py-1 text-xs uppercase tracking-widest font-bold border-t" style={{ color: G.boneDim, background: 'rgba(9,11,16,0.4)', borderColor: 'rgba(50,65,85,0.3)' }}>
                      🛠 Dev Accounts
                    </div>
                    {devPlayers.map((p) => {
                      const isOnline = onlineSet.has(p.username);
                      return (
                        <div
                          key={p.username}
                          className="grid grid-cols-12 gap-1 items-center px-3 py-1.5 text-sm hover:bg-white/[0.02] transition-colors"
                          style={{ background: 'rgba(9,11,16,0.1)' }}
                        >
                          <span className="col-span-3 flex items-center gap-1.5 min-w-0">
                            <span className="inline-block w-1.5 h-1.5 rounded-full flex-shrink-0" style={isOnline ? { background: '#34d399', boxShadow: '0 0 6px rgba(52,211,153,0.9)' } : { background: '#2a3a4a' }} />
                            <span className="font-semibold truncate" style={{ color: G.boneDim }}>{p.username}</span>
                            {isOnline && <span className="text-[12px] font-bold flex-shrink-0" style={{ color: '#34d399' }}>ONLINE</span>}
                          </span>
                          <span className="col-span-1 text-center font-bold tabular-nums" style={{ color: G.bright, opacity: 0.7 }}>{p.player_level}</span>
                          <span className="col-span-2" />
                          <span className="col-span-3 text-right truncate text-xs" style={{ color: G.pos, opacity: 0.7 }}>{fmtGather(p.top_gather_skill ?? 'forest', p.top_gather_level ?? 1)}</span>
                          <span className="col-span-3" />
                        </div>
                      );
                    })}
                  </>
                )}
              </>
            )}
          </div>
        </div>
      </div>

    </div>
  );
}
