import { useState, useEffect, useCallback } from 'react';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

// Iron palette
const G = {
  sectionBg:  'rgba(4,5,8,0.98)',
  sectionBdr: '1px solid rgba(55,70,90,0.65)',
  rowBg:      'rgba(9,11,16,0.97)',
  rowBdr:     '1px solid rgba(50,65,85,0.45)',
  bone:       '#b8c8d8',
  boneDim:    '#a8c0d0',
  bright:     '#8aaac8',
  accent:     '#4a6278',
  ash:        '#2a3a4a',
};

interface Whisper {
  id: number;
  username: string;
  message: string;
  recipient: string;
  created_at: string;
}

function timeAgo(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  return `${Math.floor(diff / 86400)}d ago`;
}

export function ChatLogTab({ username }: { username: string }) {
  const [whispers, setWhispers] = useState<Whisper[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchWhispers = useCallback(async () => {
    if (!username || username === 'Hero') { setLoading(false); return; }
    try {
      const r = await fetch(`${BASE}/api/chat/whispers?username=${encodeURIComponent(username)}`);
      if (!r.ok) return;
      const data = await r.json() as { whispers: Whisper[] };
      setWhispers(data.whispers);
    } catch { /* silent */ }
    finally { setLoading(false); }
  }, [username]);

  useEffect(() => {
    fetchWhispers();
    const id = setInterval(fetchWhispers, 10_000);
    return () => clearInterval(id);
  }, [fetchWhispers]);

  if (!username || username === 'Hero') {
    return (
      <div className="flex items-center justify-center py-10 rounded p-2" style={{ background: G.sectionBg, border: G.sectionBdr }}>
        <p className="text-sm italic" style={{ color: G.boneDim }}>Set your hero name to use private whispers.</p>
      </div>
    );
  }

  if (loading) {
    return <p className="text-sm italic py-4" style={{ color: G.boneDim }}>Loading whispers…</p>;
  }

  if (whispers.length === 0) {
    return (
      <div className="flex flex-col items-center gap-2 py-8 rounded p-2" style={{ background: G.sectionBg, border: G.sectionBdr }}>
        <span className="text-3xl">📩</span>
        <p className="text-sm italic" style={{ color: G.boneDim }}>No whispers yet.</p>
        <p className="text-xs text-center" style={{ color: G.boneDim }}>
          In World Chat, type <span className="font-black" style={{ color: G.bright }}>/w PlayerName message</span> to send a private whisper.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex items-center justify-between mb-1">
        <span className="text-sm font-black uppercase tracking-wider" style={{ color: G.accent }}>📩 Private Whispers</span>
        <span className="text-xs font-bold px-1.5 py-0.5 rounded" style={{ background: G.ash, color: G.bright, border: G.rowBdr }}>
          {whispers.length} msg{whispers.length !== 1 ? 's' : ''}
        </span>
      </div>
      {whispers.map(w => {
        const isMine = w.username === username;
        return (
          <div key={w.id}
            className="flex items-start gap-2 px-2 py-1.5 rounded"
            style={{
              background: isMine ? 'rgba(74,100,128,0.15)' : G.rowBg,
              border: isMine ? '1px solid rgba(74,98,120,0.7)' : G.rowBdr,
            } as React.CSSProperties}>
            <span className="text-base flex-shrink-0 mt-0.5">📩</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 mb-0.5">
                <span className="text-sm font-black" style={{ color: isMine ? G.bright : G.bone }}>
                  {isMine ? `You → ${w.recipient}` : `${w.username} → You`}
                </span>
              </div>
              <p className="text-sm break-words leading-snug" style={{ color: G.bone }}>{w.message}</p>
            </div>
            <span className="text-xs flex-shrink-0 mt-0.5 tabular-nums" style={{ color: G.boneDim }}>{timeAgo(w.created_at)}</span>
          </div>
        );
      })}
    </div>
  );
}
