import { useEffect, useRef } from 'react';
import { useGame } from '@/game/useGame';

const RARITY_LABELS: Record<string, string> = {
  uncommon:   'Uncommon',
  rare:       'Rare',
  epic:       'Epic',
  very_rare:  'Very Rare',
  scarce:     'Scarce',
  ultra_rare: 'Ultra Rare',
  mythic:     'Mythic',
  ancient:    'Ancient',
  legendary:  'LEGENDARY',
};

const WORLD_CHAT_RARITIES = new Set(['very_rare', 'scarce', 'ultra_rare', 'mythic', 'ancient', 'legendary']);

const RARITY_EXCLAMATIONS: Record<string, string> = {
  very_rare:  'made a rare find',
  scarce:     'uncovered something scarce',
  ultra_rare: 'found something Ultra Rare',
  mythic:     'discovered a MYTHIC item',
  ancient:    'unearthed an ANCIENT relic',
  legendary:  'found a LEGENDARY item',
};

export function RareDropPopup() {
  const { state, dispatch } = useGame();
  const toast = state.rareDropToast ?? null;
  const broadcastedRef = useRef<string | null>(null);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => dispatch({ type: 'DISMISS_RARE_TOAST' }), 5500);
    return () => clearTimeout(t);
  }, [toast?.key, toast?.qty]);

  // World chat broadcast for T5+ (very_rare and above)
  useEffect(() => {
    if (!toast) return;
    if (!WORLD_CHAT_RARITIES.has(toast.rarity)) return;
    const broadcastKey = `${toast.key}-${toast.qty}-${Date.now()}`;
    if (broadcastedRef.current === broadcastKey) return;
    broadcastedRef.current = broadcastKey;

    const playerName = state.player?.name ?? 'A warrior';
    if (!playerName || playerName === 'Hero') return;

    const label = RARITY_LABELS[toast.rarity] ?? toast.rarity;
    const exclaim = RARITY_EXCLAMATIONS[toast.rarity] ?? 'found a rare item';
    const message = `${toast.emoji} ${playerName} ${exclaim}! [${label}] ${toast.label} ×${toast.qty} — from a field node 🌟`;

    fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username: '🌍 World', message }),
    }).catch(() => {});
  }, [toast?.key, toast?.qty]);

  if (!toast) return null;

  const label = RARITY_LABELS[toast.rarity] ?? toast.rarity;
  const isWorldEvent = WORLD_CHAT_RARITIES.has(toast.rarity);

  return (
    <>
      <style>{`
        @keyframes rdrSlideIn {
          from { transform: translate(-50%, -24px); opacity: 0; }
          to   { transform: translate(-50%, 0);    opacity: 1; }
        }
        @keyframes rdrGlow {
          0%, 100% { box-shadow: 0 0 24px ${toast.color}55, 0 0 48px ${toast.color}22; }
          50%       { box-shadow: 0 0 40px ${toast.color}88, 0 0 80px ${toast.color}44; }
        }
        @keyframes rdrWorldPulse {
          0%, 100% { box-shadow: 0 0 32px ${toast.color}88, 0 0 64px ${toast.color}44, 0 0 96px ${toast.color}22; }
          50%       { box-shadow: 0 0 56px ${toast.color}cc, 0 0 96px ${toast.color}66, 0 0 128px ${toast.color}33; }
        }
      `}</style>
      <div
        style={{
          position: 'fixed',
          top: '72px',
          left: '50%',
          transform: 'translate(-50%, 0)',
          zIndex: 9999,
          animation: `rdrSlideIn 0.28s ease, ${isWorldEvent ? 'rdrWorldPulse' : 'rdrGlow'} 2s ease-in-out 0.3s infinite`,
          minWidth: isWorldEvent ? '340px' : '300px',
          maxWidth: '420px',
          pointerEvents: 'auto',
        }}
      >
        <div
          style={{
            background: isWorldEvent ? 'rgba(6, 6, 16, 0.99)' : 'rgba(8, 10, 18, 0.97)',
            border: isWorldEvent ? `2px solid ${toast.color}` : `2px solid ${toast.color}`,
            borderRadius: '14px',
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            boxShadow: `0 0 24px ${toast.color}55, 0 0 48px ${toast.color}22`,
            outline: isWorldEvent ? `1px solid ${toast.color}44` : 'none',
            outlineOffset: '3px',
          }}
        >
          <div style={{ fontSize: '46px', flexShrink: 0, filter: `drop-shadow(0 0 ${isWorldEvent ? '18px' : '10px'} ${toast.color})` }}>
            {toast.emoji}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            {isWorldEvent && (
              <div style={{
                fontSize: '8px',
                fontWeight: 900,
                letterSpacing: '0.2em',
                textTransform: 'uppercase',
                color: '#94a3b8',
                marginBottom: '2px',
              }}>
                🌍 World Announcement
              </div>
            )}
            <div style={{
              fontSize: '9px',
              fontWeight: 900,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: toast.color,
              marginBottom: '3px',
              textShadow: isWorldEvent ? `0 0 12px ${toast.color}` : 'none',
            }}>
              {isWorldEvent ? `✦ ${label} Find!` : `✦ Rare Find! — ${label}`}
            </div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: '#f1f5f9', marginBottom: '4px' }}>
              {toast.label}
            </div>
            <div style={{ fontSize: '11px', color: '#94a3b8' }}>
              ×{toast.qty} gathered
              <span style={{ color: '#a78bfa', marginLeft: '6px' }}>
                +{toast.xpBonus} Gather XP bonus
              </span>
            </div>
          </div>

          <button
            onClick={() => dispatch({ type: 'DISMISS_RARE_TOAST' })}
            style={{
              position: 'absolute',
              top: '8px',
              right: '10px',
              background: 'none',
              border: 'none',
              color: '#64748b',
              cursor: 'pointer',
              fontSize: '13px',
              lineHeight: 1,
              padding: '2px 4px',
            }}
            aria-label="Dismiss"
          >
            ✕
          </button>
        </div>
      </div>
    </>
  );
}
