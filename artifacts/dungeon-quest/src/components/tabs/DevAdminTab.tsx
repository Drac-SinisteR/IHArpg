import { useState, useCallback } from 'react';
import { G } from './tabUtils';

/* ── Types ───────────────────────────────────────────────────────────────── */
type PlayerInfo  = { username: string; player_level: number; updated_at: string };
type Snapshot    = { id: number; username: string; player_level: number; zone_id: number; created_at: string };
type PendingGift = { id: number; item_key: string; qty: number; created_at: string };

/* ── Helpers ─────────────────────────────────────────────────────────────── */
function fmt(iso: string) {
  return new Date(iso).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
}
function minutesAgo(iso: string) {
  return Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
}
function onlineStatus(lastSaveIso: string): { label: string; color: string } {
  const mins = minutesAgo(lastSaveIso);
  if (mins < 3)  return { label: '🟢 Online now',         color: '#6ddb7a' };
  if (mins < 10) return { label: `🟡 Last seen ${mins}m ago`, color: '#e8c87a' };
  return { label: `⚫ Offline (${mins < 60 ? mins + 'm' : Math.floor(mins/60) + 'h'} ago)`, color: '#888' };
}
function fmtKey(key: string) {
  if (key === '_gold')           return '💰 Gold';
  if (key === '_playerLevel')    return '⬆ Level Grant';
  if (key === '_setPlayerLevel') return '🎯 Set Level';
  return key;
}
function fmtQty(key: string, qty: number) {
  if (key === '_gold') return qty.toLocaleString() + ' gold';
  return String(qty);
}

function Row({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex gap-2 items-baseline text-[13px]">
      <span style={{ color: G.boneDim, minWidth: 90 }}>{label}</span>
      <span style={{ color: G.bone, fontWeight: 600 }}>{value}</span>
    </div>
  );
}

function Btn({
  label, onClick, variant = 'default', disabled = false,
}: { label: string; onClick: () => void; variant?: 'default' | 'danger' | 'accent' | 'warn'; disabled?: boolean }) {
  const colors = {
    default: { bg: G.ash,                    color: G.bone,    border: G.rowBdr },
    accent:  { bg: 'rgba(74,98,128,0.35)',   color: G.bright,  border: G.rowBdrHot },
    danger:  { bg: 'rgba(90,30,30,0.5)',     color: '#e87a7a', border: '1px solid rgba(140,60,60,0.55)' },
    warn:    { bg: 'rgba(120,80,10,0.45)',   color: '#e8c87a', border: '1px solid rgba(160,110,20,0.6)' },
  }[variant];

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="px-3 py-1 rounded text-xs font-semibold border transition-all active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
      style={{ background: colors.bg, color: colors.color, border: colors.border }}
    >
      {label}
    </button>
  );
}

/* ── Main component ──────────────────────────────────────────────────────── */
export function DevAdminTab() {
  /* lookup */
  const [query, setQuery]         = useState('');
  const [player, setPlayer]       = useState<PlayerInfo | null>(null);
  const [snapshots, setSnapshots] = useState<Snapshot[]>([]);
  const [pendingGifts, setPendingGifts] = useState<PendingGift[]>([]);
  const [lookupErr, setLookupErr] = useState('');
  const [loading, setLoading]     = useState(false);

  /* action busy flags — prevent double-clicks */
  const [levelBusy,  setLevelBusy]  = useState(false);
  const [itemBusy,   setItemBusy]   = useState(false);
  const [cancelBusy, setCancelBusy] = useState(false);

  /* give level */
  const [levelInput, setLevelInput] = useState('');
  const [levelMsg, setLevelMsg]     = useState('');

  /* give item */
  const [itemKey, setItemKey]   = useState('');
  const [itemQty, setItemQty]   = useState('1');
  const [itemMsg, setItemMsg]   = useState('');

  /* restore */
  const [restoreMsg, setRestoreMsg] = useState('');

  /* ── fetch pending gifts ── */
  const fetchPending = useCallback(async (name: string) => {
    try {
      const r = await fetch(`/api/save/admin/pending-gifts?username=${encodeURIComponent(name)}`, {
        credentials: 'include', cache: 'no-store',
      });
      if (r.ok) {
        const d = await r.json();
        setPendingGifts(d.pendingGifts ?? []);
      }
    } catch {}
  }, []);

  /* ── Lookup ── */
  const lookup = useCallback(async () => {
    const name = query.trim();
    if (!name) return;
    setLoading(true);
    setLookupErr('');
    setPlayer(null);
    setSnapshots([]);
    setPendingGifts([]);
    setLevelMsg('');
    setItemMsg('');
    setRestoreMsg('');

    try {
      const [pRes, sRes] = await Promise.all([
        fetch(`/api/save/admin/player?username=${encodeURIComponent(name)}`, { credentials: 'include', cache: 'no-store' }),
        fetch(`/api/save/admin/snapshots?username=${encodeURIComponent(name)}`, { credentials: 'include', cache: 'no-store' }),
      ]);
      const [pData, sData] = await Promise.all([pRes.json(), sRes.json()]);

      if (!pRes.ok) { setLookupErr(pData.error ?? 'Player not found'); }
      else          { setPlayer(pData.player); await fetchPending(name); }

      if (sRes.ok && sData.snapshots) { setSnapshots(sData.snapshots); }
    } catch {
      setLookupErr('Network error');
    } finally {
      setLoading(false);
    }
  }, [query, fetchPending]);

  /* ── Restore ── */
  const restore = useCallback(async (snap: Snapshot) => {
    if (!player) return;
    if (!confirm(`Restore ${player.username} to Lv.${snap.player_level} snapshot from ${fmt(snap.created_at)}?`)) return;
    setRestoreMsg('Restoring…');
    try {
      const res = await fetch(`/api/save/admin/restore`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ snapshotId: snap.id, username: snap.username }),
      });
      const data = await res.json();
      if (res.ok) setRestoreMsg(`✅ Restored to Lv.${data.playerLevel} (${fmt(data.restoredTo)})`);
      else        setRestoreMsg(`❌ ${data.error ?? 'Restore failed'}`);
    } catch {
      setRestoreMsg('❌ Network error');
    }
  }, [player]);

  /* ── Give Level ── */
  const giveLevel = useCallback(async () => {
    if (!player || levelBusy) return;
    const lvl = parseInt(levelInput, 10);
    if (!lvl || lvl < 1) { setLevelMsg('❌ Enter a valid level'); return; }
    setLevelBusy(true);
    setLevelMsg('Queuing…');
    try {
      const res = await fetch(`/api/save/admin/set-level`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username: player.username, targetLevel: lvl }),
      });
      const data = await res.json();
      if (res.ok) {
        const offline = minutesAgo(player.updated_at) >= 3;
        setLevelMsg(`✅ Lv.${data.fromLevel} → Lv.${data.toLevel} queued — ${offline ? '⚫ player is offline, will apply on next login' : '🟢 will apply within 60 s'}`);
        setPlayer(p => p ? { ...p, player_level: data.toLevel } : p);
        await fetchPending(player.username);
      } else {
        setLevelMsg(`❌ ${data.error ?? 'Failed'}`);
      }
    } catch {
      setLevelMsg('❌ Network error');
    } finally {
      setLevelBusy(false);
    }
  }, [player, levelInput, levelBusy, fetchPending]);

  /* ── Give Item ── */
  const giveItem = useCallback(async () => {
    if (!player || itemBusy) return;
    const qty = parseInt(itemQty, 10);
    if (!itemKey.trim() || !qty || qty < 1) { setItemMsg('❌ Enter item key and qty'); return; }
    setItemBusy(true);
    setItemMsg('Queuing…');
    try {
      const res = await fetch(`/api/save/admin/give-item`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username: player.username, itemKey: itemKey.trim(), qty }),
      });
      const data = await res.json();
      if (res.ok) {
        const offline = minutesAgo(player.updated_at) >= 3;
        setItemMsg(`✅ ×${qty} ${itemKey.trim()} queued — ${offline ? '⚫ player is offline, will apply on next login' : '🟢 will apply within 60 s'}`);
        await fetchPending(player.username);
      } else {
        setItemMsg(`❌ ${data.error ?? 'Failed'}`);
      }
    } catch {
      setItemMsg('❌ Network error');
    } finally {
      setItemBusy(false);
    }
  }, [player, itemKey, itemQty, itemBusy, fetchPending]);

  /* ── Apply gifts now (offline players only) ── */
  const [applyBusy, setApplyBusy] = useState(false);
  const [applyMsg, setApplyMsg]   = useState('');
  const applyNow = useCallback(async () => {
    if (!player || applyBusy) return;
    setApplyBusy(true);
    setApplyMsg('Applying…');
    try {
      const res = await fetch(`/api/save/admin/apply-gifts-now`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username: player.username }),
      });
      const data = await res.json();
      if (res.ok) {
        setApplyMsg(`✅ ${data.note ?? 'Applied'}`);
        await fetchPending(player.username);
      } else {
        setApplyMsg(`❌ ${data.message ?? data.error ?? 'Failed'}`);
      }
    } catch {
      setApplyMsg('❌ Network error');
    } finally {
      setApplyBusy(false);
    }
  }, [player, applyBusy, fetchPending]);

  /* ── Cancel one gift ── */
  const cancelGift = useCallback(async (giftId: number) => {
    if (!player || cancelBusy) return;
    setCancelBusy(true);
    try {
      const res = await fetch(`/api/save/admin/pending-gifts`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username: player.username, giftId }),
      });
      if (res.ok) await fetchPending(player.username);
    } catch {} finally { setCancelBusy(false); }
  }, [player, cancelBusy, fetchPending]);

  /* ── Cancel ALL pending gifts ── */
  const cancelAllGifts = useCallback(async () => {
    if (!player || cancelBusy) return;
    if (!confirm(`Cancel ALL ${pendingGifts.length} pending gift(s) for ${player.username}? This cannot be undone.`)) return;
    setCancelBusy(true);
    try {
      const res = await fetch(`/api/save/admin/pending-gifts`, {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ username: player.username }),
      });
      if (res.ok) { await fetchPending(player.username); }
    } catch {} finally { setCancelBusy(false); }
  }, [player, pendingGifts.length, cancelBusy, fetchPending]);

  /* ── Shared input style ── */
  const inputStyle: React.CSSProperties = {
    background: G.ashDim, color: G.bone, border: G.rowBdr,
    borderRadius: 4, padding: '4px 8px', fontSize: 13,
    outline: 'none', width: '100%',
  };

  return (
    <div
      className="flex flex-col gap-4 p-4 h-full overflow-y-auto"
      style={{ scrollbarWidth: 'thin', scrollbarColor: 'rgba(255,255,255,0.08) transparent' }}
    >
      {/* Header */}
      <div style={{ borderBottom: G.rowBdr, paddingBottom: 8 }}>
        <span style={{ color: G.bright, fontSize: 15, fontWeight: 700, letterSpacing: '0.05em' }}>
          🛠 Dev Admin Panel
        </span>
        <p style={{ color: G.boneDim, fontSize: 12, marginTop: 2 }}>
          Gifts are <strong style={{ color: G.bone }}>queued</strong> and apply on the player's next auto-save (within 60 s when online).
          Check <em>Pending Gifts</em> below before giving again.
        </p>
      </div>

      {/* Player Lookup */}
      <section>
        <div style={{ color: G.boneDim, fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 6 }}>
          Player Lookup
        </div>
        <div className="flex gap-2">
          <input
            style={{ ...inputStyle, flex: 1 }}
            placeholder="Username…"
            value={query}
            onChange={e => setQuery(e.target.value)}
            onKeyDown={e => e.key === 'Enter' && lookup()}
          />
          <Btn label={loading ? '…' : 'Search'} onClick={lookup} variant="accent" disabled={loading} />
        </div>
        {lookupErr && <p style={{ color: G.neg, fontSize: 12, marginTop: 4 }}>{lookupErr}</p>}
      </section>

      {/* Player Info */}
      {player && (
        <section style={{ background: G.sectionBg, border: G.sectionBdr, borderRadius: 6, padding: '10px 14px' }}>
          <div style={{ color: G.bright, fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', marginBottom: 8 }}>
            PLAYER INFO
          </div>
          <div className="flex flex-col gap-1.5">
            <Row label="Username"  value={player.username} />
            <Row label="Level"     value={player.player_level} />
            <Row label="Last Save" value={fmt(player.updated_at)} />
          </div>
          {(() => {
            const s = onlineStatus(player.updated_at);
            const offline = minutesAgo(player.updated_at) >= 3;
            return (
              <div className="mt-2 px-2 py-1.5 rounded text-[12px] font-semibold" style={{
                background: offline ? 'rgba(50,50,50,0.5)' : 'rgba(30,80,30,0.35)',
                border: offline ? '1px solid rgba(80,80,80,0.4)' : '1px solid rgba(60,140,60,0.4)',
                color: s.color,
              }}>
                {s.label}
                {offline && (
                  <span style={{ color: '#aaa', fontWeight: 400, marginLeft: 6 }}>
                    — gifts apply on next login
                  </span>
                )}
              </div>
            );
          })()}

          {/* Pending Gifts */}
          <div style={{ marginTop: 14, borderTop: G.rowBdr, paddingTop: 12 }}>
            <div className="flex items-center justify-between" style={{ marginBottom: 6 }}>
              <div style={{ color: pendingGifts.length > 0 ? '#e8c87a' : G.boneDim, fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase' }}>
                ⏳ Pending Gifts ({pendingGifts.length})
              </div>
              {pendingGifts.length > 0 && (
                <div className="flex items-center gap-2">
                  {minutesAgo(player.updated_at) >= 5 && (
                    <Btn
                      label={applyBusy ? 'Applying…' : '⚡ Apply Now'}
                      onClick={applyNow}
                      disabled={applyBusy || cancelBusy}
                    />
                  )}
                  <Btn
                    label={cancelBusy ? '…' : `Cancel All (${pendingGifts.length})`}
                    onClick={cancelAllGifts}
                    variant="danger"
                    disabled={cancelBusy || applyBusy}
                  />
                </div>
              )}
            </div>
            {applyMsg && (
              <p style={{ color: applyMsg.startsWith('✅') ? '#7ae87a' : '#e8c87a', fontSize: 12, marginBottom: 6 }}>{applyMsg}</p>
            )}
            {pendingGifts.length === 0 ? (
              <p style={{ color: G.boneDim, fontSize: 12 }}>No pending gifts.</p>
            ) : (
              <div className="flex flex-col gap-1">
                {pendingGifts.map(g => (
                  <div
                    key={g.id}
                    className="flex items-center justify-between gap-2 px-2 py-1 rounded text-[12px]"
                    style={{ background: 'rgba(120,80,10,0.18)', border: '1px solid rgba(160,110,20,0.35)' }}
                  >
                    <div className="flex flex-col">
                      <span style={{ color: '#e8c87a', fontWeight: 600 }}>
                        {fmtKey(g.item_key)}: {fmtQty(g.item_key, g.qty)}
                      </span>
                      <span style={{ color: G.boneDim, fontSize: 11 }}>{fmt(g.created_at)}</span>
                    </div>
                    <button
                      onClick={() => cancelGift(g.id)}
                      disabled={cancelBusy}
                      style={{ color: '#e87a7a', fontSize: 11, cursor: 'pointer', background: 'none', border: 'none', padding: '2px 6px', opacity: cancelBusy ? 0.4 : 1 }}
                    >✕</button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Give Level */}
          <div style={{ marginTop: 14, borderTop: G.rowBdr, paddingTop: 12 }}>
            <div style={{ color: G.boneDim, fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 6 }}>
              Set Level
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                min={1}
                style={{ ...inputStyle, width: 90 }}
                placeholder="Level"
                value={levelInput}
                onChange={e => setLevelInput(e.target.value)}
                onKeyDown={e => e.key === 'Enter' && !levelBusy && giveLevel()}
              />
              <Btn label={levelBusy ? '…' : 'Apply'} onClick={giveLevel} variant="accent" disabled={levelBusy} />
            </div>
            {levelMsg && <p style={{ color: levelMsg.startsWith('✅') ? G.pos : G.neg, fontSize: 12, marginTop: 4 }}>{levelMsg}</p>}
          </div>

          {/* Give Item */}
          <div style={{ marginTop: 14, borderTop: G.rowBdr, paddingTop: 12 }}>
            <div style={{ color: G.boneDim, fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 6 }}>
              Give Item / Resource
            </div>
            <p style={{ color: G.boneDim, fontSize: 11, marginBottom: 6 }}>
              Use <code style={{ color: G.bright }}>_gold</code> for gold,{' '}
              <code style={{ color: G.bright }}>_setPlayerLevel</code> to force-set level, or any material key (e.g. <code style={{ color: G.bright }}>iron_chunk</code>).
            </p>
            <div className="flex gap-2">
              <input
                style={{ ...inputStyle, flex: 1 }}
                placeholder="Item key"
                value={itemKey}
                onChange={e => setItemKey(e.target.value)}
              />
              <input
                type="number"
                min={1}
                style={{ ...inputStyle, width: 70 }}
                placeholder="Qty"
                value={itemQty}
                onChange={e => setItemQty(e.target.value)}
              />
              <Btn label={itemBusy ? '…' : 'Give'} onClick={giveItem} variant="accent" disabled={itemBusy} />
            </div>
            {itemMsg && <p style={{ color: itemMsg.startsWith('✅') ? G.pos : G.neg, fontSize: 12, marginTop: 4 }}>{itemMsg}</p>}
          </div>
        </section>
      )}

      {/* Snapshots */}
      {player && (
        <section>
          <div style={{ color: G.boneDim, fontSize: 11, fontWeight: 700, letterSpacing: '0.1em', textTransform: 'uppercase', marginBottom: 6 }}>
            Snapshots ({snapshots.length})
          </div>

          {restoreMsg && (
            <p style={{ color: restoreMsg.startsWith('✅') ? G.pos : G.neg, fontSize: 12, marginBottom: 6 }}>
              {restoreMsg}
            </p>
          )}

          {snapshots.length === 0 ? (
            <p style={{ color: G.boneDim, fontSize: 13 }}>No snapshots found.</p>
          ) : (
            <div className="flex flex-col gap-1.5">
              {snapshots.map(snap => (
                <div
                  key={snap.id}
                  className="flex items-center justify-between gap-3 px-3 py-2 rounded"
                  style={{ background: G.rowBg, border: G.rowBdr }}
                >
                  <div className="flex flex-col gap-0.5">
                    <span style={{ color: G.bone, fontSize: 13, fontWeight: 600 }}>
                      Lv.{snap.player_level}
                      {snap.zone_id > 0 && (
                        <span style={{ color: G.boneDim, fontWeight: 400, fontSize: 12 }}> · Zone {snap.zone_id}</span>
                      )}
                    </span>
                    <span style={{ color: G.boneDim, fontSize: 11 }}>{fmt(snap.created_at)}</span>
                  </div>
                  <Btn label="Restore" onClick={() => restore(snap)} variant="danger" />
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
