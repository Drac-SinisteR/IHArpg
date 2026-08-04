import { useState, useEffect, useRef } from 'react';
import { useGame } from '@/game/useGame';
import { G, BASE } from './tabUtils';
import { CombatLog } from '../CombatLog';

type GemPurchase = { gems_granted: number; created_at: string; player_name?: string; [key: string]: unknown };

export function DevLogTab({ playerName }: { playerName: string }) {
  const [subTab, setSubTab] = useState<'log' | 'purchases'>('log');
  const [purchases, setPurchases]   = useState<GemPurchase[]>([]);
  const [loading, setLoading]       = useState(false);
  const [lastFetch, setLastFetch]   = useState<Date | null>(null);

  function fetchPurchases() {
    setLoading(true);
    fetch(`${BASE}api/whop/purchase-log?playerName=${encodeURIComponent(playerName)}`, { credentials: 'include' })
      .then(r => r.json())
      .then(data => { if (data.purchases) { setPurchases(data.purchases); setLastFetch(new Date()); } })
      .catch(() => {})
      .finally(() => setLoading(false));
  }

  useEffect(() => {
    if (subTab !== 'purchases') return;
    fetchPurchases();
    const id = setInterval(fetchPurchases, 30_000);
    return () => clearInterval(id);
  }, [subTab]);

  return (
    <div className="flex flex-col h-full">
      {/* Sub-tab bar */}
      <div className="flex gap-1 px-2 pt-2 pb-1 flex-shrink-0" style={{ borderBottom: G.rowBdr }}>
        <button
          onClick={() => setSubTab('log')}
          className="px-3 py-1 rounded text-xs font-semibold transition-all"
          style={subTab === 'log' ? { background: G.ash, color: G.bright, border: G.rowBdrHot } : { color: G.boneDim }}
        >
          📜 Combat Log
        </button>
        <button
          onClick={() => setSubTab('purchases')}
          className="px-3 py-1 rounded text-xs font-semibold transition-all"
          style={subTab === 'purchases' ? { background: G.ash, color: G.bright, border: G.rowBdrHot } : { color: G.boneDim }}
        >
          💎 Gem Purchases
        </button>
      </div>

      {subTab === 'log' && <CombatLog />}

      {subTab === 'purchases' && (
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          <div className="flex items-center justify-between mb-1">
            <span className="text-xs font-bold uppercase tracking-widest" style={{ color: G.accent }}>All Gem Purchases</span>
            <button
              onClick={fetchPurchases}
              disabled={loading}
              className="text-xs disabled:opacity-40 transition-colors"
              style={{ color: G.bright }}
            >
              {loading ? '…' : '↻ Refresh'}
            </button>
          </div>
          {lastFetch && (
            <div className="text-[12px] mb-2" style={{ color: G.boneDim }}>Last updated: {lastFetch.toLocaleTimeString()} · auto-refreshes every 30s</div>
          )}
          {purchases.length === 0 && !loading && (
            <div className="text-xs text-center py-6" style={{ color: G.boneDim }}>No purchases yet.</div>
          )}
          {purchases.map((p, i) => {
            const planLabel = p.gems_granted === 120 ? '120 Gems — $10' : p.gems_granted === 10 ? '10 Gems — $1' : `${p.gems_granted} Gems`;
            const dt = new Date(p.created_at);
            return (
              <div key={i} className="flex items-center gap-3 rounded-lg px-3 py-2" style={{ background: G.rowBg, border: G.rowBdr }}>
                <span className="text-xl">💎</span>
                <div className="flex-1 min-w-0">
                  <div className="text-xs font-semibold truncate" style={{ color: G.bone }}>{p.player_name ?? '(unknown)'}</div>
                  <div className="text-[12px]" style={{ color: G.accent }}>{planLabel}</div>
                </div>
                <div className="text-[12px] text-right flex-shrink-0" style={{ color: G.boneDim }}>
                  {dt.toLocaleDateString()}<br/>{dt.toLocaleTimeString()}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

/* ════════════════════════════════════════════════════════════════════
   💎 PREMIUM TAB
════════════════════════════════════════════════════════════════════ */
