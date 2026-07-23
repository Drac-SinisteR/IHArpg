import { useState, useEffect, useCallback } from 'react';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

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
      <div className="flex items-center justify-center py-12">
        <p className="text-sm text-slate-300 italic">Set your hero name to use private whispers.</p>
      </div>
    );
  }

  if (loading) {
    return <p className="text-xs text-slate-300 italic py-4">Loading whispers…</p>;
  }

  if (whispers.length === 0) {
    return (
      <div className="flex flex-col items-center gap-3 py-10">
        <span className="text-4xl">📩</span>
        <p className="text-sm text-slate-300 italic">No whispers yet.</p>
        <p className="text-xs text-slate-300 text-center">
          In World Chat, type <span className="text-purple-300 font-bold">/w PlayerName message</span> to send a private whisper.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between mb-1">
        <p className="text-xs uppercase tracking-widest text-purple-300 font-bold">📩 Private Whispers</p>
        <p className="text-xs text-slate-300">{whispers.length} message{whispers.length !== 1 ? 's' : ''}</p>
      </div>
      {whispers.map(w => {
        const isMine = w.username === username;
        return (
          <div
            key={w.id}
            className="flex items-start gap-2.5 px-3 py-2 rounded-lg border"
            style={{
              background: isMine ? 'rgba(99,102,241,0.08)' : 'rgba(139,92,246,0.1)',
              borderColor: isMine ? 'rgba(99,102,241,0.3)' : 'rgba(139,92,246,0.3)',
            }}
          >
            <span className="text-lg flex-shrink-0 mt-0.5">📩</span>
            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-1.5 flex-wrap mb-0.5">
                <span className="text-xs font-black" style={{ color: isMine ? '#a5f3fc' : '#c4b5fd' }}>
                  {isMine ? `You → ${w.recipient}` : `${w.username} → You`}
                </span>
              </div>
              <p className="text-xs text-slate-200 break-words leading-relaxed">{w.message}</p>
            </div>
            <span className="text-[11px] text-slate-300 flex-shrink-0 mt-0.5 tabular-nums">{timeAgo(w.created_at)}</span>
          </div>
        );
      })}
    </div>
  );
}
