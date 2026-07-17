import { useState, useEffect, useRef, useCallback } from 'react';

interface ChatMessage {
  id: number;
  username: string;
  message: string;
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
      const r = await fetch('/api/chat');
      if (!r.ok) return;
      const data = await r.json() as { messages: ChatMessage[] };
      setMessages(data.messages);
      // Auto-scroll only when new messages arrive
      if (data.messages.length > 0) {
        const newLastId = data.messages[data.messages.length - 1].id;
        if (newLastId !== lastIdRef.current) {
          lastIdRef.current = newLastId;
          setTimeout(() => bottomRef.current?.scrollIntoView({ behavior: 'smooth' }), 50);
        }
      }
    } catch { /* silent */ }
  }, []);

  // Poll every 5s while panel is mounted
  useEffect(() => {
    fetchMessages();
    const id = setInterval(fetchMessages, 5000);
    return () => clearInterval(id);
  }, [fetchMessages]);

  // Tick every 30s to refresh timestamps
  useEffect(() => {
    const id = setInterval(() => setTick(n => n + 1), 30_000);
    return () => clearInterval(id);
  }, []);

  async function handleSend(e: React.FormEvent) {
    e.preventDefault();
    const text = input.trim();
    if (!text || !username || username === 'Hero') return;
    setSending(true);
    setError('');
    try {
      const r = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, message: text }),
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
        <span className="text-[11px] font-black uppercase tracking-widest text-indigo-300" style={{ textShadow: '0 0 8px rgba(129,140,248,0.5)' }}>
          💬 World Chat
        </span>
        <span className="text-[12px] text-slate-400 font-semibold">last 50 · 200 char</span>
      </div>

      {/* Messages */}
      <div className="flex-1 min-h-0 overflow-y-auto px-3 py-1.5 flex flex-col gap-0.5" style={{ scrollbarWidth: 'thin' }}>
        {messages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-xs text-slate-400">No messages yet — say hello!</div>
        ) : (
          messages.map(msg => (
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
              <span className="text-slate-300 flex-1 break-words min-w-0">{msg.message}</span>
              <span className="text-[11px] text-slate-400 flex-shrink-0 mt-0.5">{timeAgo(msg.created_at)}</span>
            </div>
          ))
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
              onChange={e => { setInput(e.target.value.slice(0, 200)); setError(''); }}
              placeholder="Type a message…"
              maxLength={200}
              className="flex-1 min-w-0 px-3 py-1.5 rounded-lg text-sm text-slate-200 outline-none border transition-all"
              style={{
                background: 'rgba(255,255,255,0.04)',
                borderColor: error ? 'rgba(239,68,68,0.5)' : 'rgba(99,102,241,0.35)',
                caretColor: '#a5b4fc',
              }}
              onFocus={e => (e.target.style.borderColor = 'rgba(129,140,248,0.7)')}
              onBlur={e => (e.target.style.borderColor = error ? 'rgba(239,68,68,0.5)' : 'rgba(99,102,241,0.35)')}
            />
            <span className="text-[11px] text-slate-400 tabular-nums flex-shrink-0">{input.length}/200</span>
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
          <div className="flex-1 text-xs text-slate-400 text-center py-1">Set your hero name to chat</div>
        )}
        {error && <span className="text-[10px] text-red-400">{error}</span>}
      </form>
    </div>
  );
}
