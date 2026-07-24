import { useState, useEffect, useRef, useCallback } from 'react';

const BASE = import.meta.env.BASE_URL.replace(/\/$/, '');

interface ChatMessage {
  id: number;
  username: string;
  message: string;
  recipient: string | null;
  created_at: string;
}

interface ChatPanelProps {
  username: string;
}

function timeAgo(iso: string): string {
  const diff = Math.floor((Date.now() - new Date(iso).getTime()) / 1000);
  if (diff < 60) return `${diff}s ago`;
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  return `${Math.floor(diff / 3600)}h ago`;
}

/** Parse /w Recipient message — returns null if not a whisper */
function parseWhisper(text: string): { recipient: string; body: string } | null {
  const m = text.match(/^\/w\s+(\S+)\s+(.+)$/i);
  if (!m) return null;
  return { recipient: m[1].slice(0, 30), body: m[2].trim().slice(0, 200) };
}

export function ChatPanel({ username }: ChatPanelProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');
  const [, setTick] = useState(0);
  const bottomRef = useRef<HTMLDivElement>(null);
  const lastIdRef = useRef(-1);

  const fetchMessages = useCallback(async () => {
    try {
      const url = username && username !== 'Hero'
        ? `${BASE}/api/chat?username=${encodeURIComponent(username)}`
        : `${BASE}/api/chat`;
      const r = await fetch(url);
      if (!r.ok) return;
      const data = await r.json() as { messages: ChatMessage[] };
      setMessages(data.messages);
      if (data.messages.length > 0) {
        const newLastId = data.messages[data.messages.length - 1].id;
        if (newLastId !== lastIdRef.current) {
          lastIdRef.current = newLastId;
          setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
        }
      }
    } catch { /* silent */ }
  }, [username]);

  useEffect(() => {
    fetchMessages();
    const id = setInterval(fetchMessages, 5000);
    return () => clearInterval(id);
  }, [fetchMessages]);

  useEffect(() => {
    const id = setInterval(() => setTick(n => n + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || !username || username === 'Hero') return;

    const whisper = parseWhisper(text);

    setSending(true);
    setError('');
    try {
      const body: Record<string, string> = { username, message: whisper ? whisper.body : text };
      if (whisper) body.recipient = whisper.recipient;

      const r = await fetch(`${BASE}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });
      if (!r.ok) { setError('Failed to send.'); return; }
      setInput('');
      await fetchMessages();
    } catch {
      setError('Network error.');
    } finally {
      setSending(false);
    }
  }

  const canSend = username && username !== 'Hero';

  // Determine what to show: public messages + whispers involving me
  const visible = messages.filter(msg =>
    msg.recipient === null ||
    msg.username === username ||
    msg.recipient === username,
  );

  return (
    <div
      className="flex flex-col h-full"
      style={{
        background: 'linear-gradient(180deg, rgba(8,10,26,0.97) 0%, rgba(12,14,32,0.98) 100%)',
        borderTop: '1px solid rgba(99,102,241,0.3)',
      }}
    >
      {/* Header */}
      <div
        className="flex-shrink-0 px-4 py-1.5 flex items-center gap-2 border-b"
        style={{ borderColor: 'rgba(99,102,241,0.2)' }}
      >
        <span className="text-[13px] font-black uppercase tracking-widest text-indigo-300" style={{ textShadow: '0 0 8px rgba(129,140,248,0.5)' }}>
          💬 World Chat
        </span>
        <span className="text-[14px] font-semibold" style={{ color: '#5a7080' }}>last 50 · 200 char</span>
        <span className="ml-auto text-[11px]" style={{ color: '#5a7080' }}>tip: <span className="text-purple-300 font-bold">/w Name msg</span> to whisper</span>
      </div>

      {/* Messages */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 py-1.5 flex flex-col gap-0.5" style={{ scrollbarWidth: 'thin' }}>
        {visible.length === 0 ? (
          <div className="flex items-center justify-center h-full text-xs" style={{ color: '#5a7080' }}>No messages yet — say hello!</div>
        ) : (
          visible.map(msg => {
            const isWhisper = msg.recipient !== null;
            const isMine = msg.username === username;
            const isToMe = msg.recipient === username;

            if (isWhisper) {
              return (
                <div key={msg.id} className="flex items-start gap-2 text-xs leading-relaxed rounded-lg px-2 py-1"
                  style={{ background: 'rgba(139,92,246,0.1)', border: '1px solid rgba(139,92,246,0.25)' }}>
                  <span className="text-purple-400 flex-shrink-0 mt-0.5">📩</span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-1 mb-0.5">
                      <span className="font-black" style={{ color: isMine ? '#a5f3fc' : '#c4b5fd' }}>
                        {isMine ? `You → ${msg.recipient}` : `${msg.username} → You`}
                      </span>
                      {!isMine && !isToMe && (
                        <span className="text-[10px] text-slate-300">(cc)</span>
                      )}
                    </div>
                    <span className="text-purple-100 break-words">{msg.message}</span>
                  </div>
                  <span className="text-[11px] flex-shrink-0 mt-0.5" style={{ color: '#5a7080' }}>{timeAgo(msg.created_at)}</span>
                </div>
              );
            }

            return (
              <div key={msg.id} className="flex items-start gap-2 text-xs leading-relaxed">
                <span
                  className="font-black flex-shrink-0"
                  style={{
                    color: msg.username === username ? '#a5f3fc' : '#c4b5fd',
                    textShadow: msg.username === username ? '0 0 6px rgba(165,243,252,0.4)' : '0 0 6px rgba(196,181,253,0.4)',
                  }}
                >
                  {msg.username}
                </span>
                <span className="flex-1 break-words min-w-0" style={{ color: '#8aaac8' }}>{msg.message}</span>
                <span className="text-[13px] flex-shrink-0 mt-0.5" style={{ color: '#5a7080' }}>{timeAgo(msg.created_at)}</span>
              </div>
            );
          })
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <form
        onSubmit={handleSend}
        className="flex-shrink-0 flex items-center gap-2 px-3 py-1.5 border-t"
        style={{ borderColor: 'rgba(99,102,241,0.15)' }}
      >
        {canSend ? (
          <>
            <input
              value={input}
              onChange={e => { setInput(e.target.value.slice(0, 200 + 30 + 4)); setError(''); }}
              placeholder='Message… or /w PlayerName whisper'
              className="flex-1 min-w-0 px-3 py-1.5 rounded-lg text-sm text-slate-200 outline-none border transition-all"
              style={{
                background: 'rgba(255,255,255,0.04)',
                borderColor: error ? 'rgba(239,68,68,0.5)' : parseWhisper(input) ? 'rgba(139,92,246,0.5)' : 'rgba(99,102,241,0.35)',
                caretColor: '#a5b4fc',
              }}
              onFocus={e => (e.target.style.borderColor = parseWhisper(input) ? 'rgba(139,92,246,0.7)' : 'rgba(129,140,248,0.7)')}
              onBlur={e => (e.target.style.borderColor = error ? 'rgba(239,68,68,0.5)' : parseWhisper(input) ? 'rgba(139,92,246,0.5)' : 'rgba(99,102,241,0.35)')}
            />
            {parseWhisper(input) && (
              <span className="text-[11px] text-purple-400 flex-shrink-0 font-bold">📩 whisper</span>
            )}
            <button
              type="submit"
              disabled={!input.trim() || sending}
              className="px-3 py-1.5 rounded-lg text-xs font-black border transition-all disabled:opacity-40 disabled:cursor-not-allowed flex-shrink-0"
              style={{
                background: input.trim() ? 'rgba(99,102,241,0.35)' : 'rgba(30,30,60,0.4)',
                borderColor: input.trim() ? 'rgba(129,140,248,0.6)' : 'rgba(60,60,100,0.4)',
                color: input.trim() ? '#c7d2fe' : '#4b5563',
                boxShadow: input.trim() ? '0 0 8px rgba(99,102,241,0.25)' : 'none',
              }}
            >
              {sending ? '…' : 'Send'}
            </button>
          </>
        ) : (
          <div className="flex-1 text-xs text-center py-1" style={{ color: '#5a7080' }}>Set your hero name to chat</div>
        )}
        {error && <span className="text-[12px] text-red-400">{error}</span>}
      </form>
    </div>
  );
}
