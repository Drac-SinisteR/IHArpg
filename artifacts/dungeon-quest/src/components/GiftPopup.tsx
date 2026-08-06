import { useEffect } from 'react';
import { useGame } from '@/game/useGame';

const GIFT_COLOR = '#c084fc'; // purple-gold gift scheme

function fmtGiftLine(key: string, qty: number): string {
  if (key === '_gold')           return `💰 ${qty.toLocaleString()} Gold`;
  if (key === '_playerLevel')    return `⬆ +${qty} Level${qty > 1 ? 's' : ''}`;
  if (key === '_setPlayerLevel') return `🎯 Level set to ${qty}`;
  const label = key.replace(/_/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
  return `📦 ${label} ×${qty.toLocaleString()}`;
}

const SEEN_KEY = 'dq_gift_toast_seen_ts';

export function GiftPopup() {
  const { state, dispatch } = useGame();
  const toast = state.giftToast ?? null;

  // A toast can be stamped into the server save (offline delivery) and may
  // reappear on later loads if the dismissal wasn't persisted before the tab
  // closed. Track the last-seen ts in localStorage so each toast shows once.
  const alreadySeen = toast ? localStorage.getItem(SEEN_KEY) === String(toast.ts) : false;

  useEffect(() => {
    if (!toast) return;
    if (alreadySeen) {
      dispatch({ type: 'DISMISS_GIFT_TOAST' });
      return;
    }
    try { localStorage.setItem(SEEN_KEY, String(toast.ts)); } catch { /* ignore */ }
    const t = setTimeout(() => dispatch({ type: 'DISMISS_GIFT_TOAST' }), 8000);
    return () => clearTimeout(t);
  }, [toast?.ts]);

  if (!toast || toast.items.length === 0 || alreadySeen) return null;

  return (
    <>
      <style>{`
        @keyframes giftSlideIn {
          from { transform: translate(-50%, -24px); opacity: 0; }
          to   { transform: translate(-50%, 0);    opacity: 1; }
        }
        @keyframes giftGlow {
          0%, 100% { box-shadow: 0 0 24px ${GIFT_COLOR}55, 0 0 48px ${GIFT_COLOR}22; }
          50%       { box-shadow: 0 0 44px ${GIFT_COLOR}99, 0 0 88px ${GIFT_COLOR}44; }
        }
      `}</style>
      <div
        style={{
          position: 'fixed',
          top: '72px',
          left: '50%',
          transform: 'translate(-50%, 0)',
          zIndex: 9999,
          animation: 'giftSlideIn 0.28s ease, giftGlow 2s ease-in-out 0.3s infinite',
          minWidth: '320px',
          maxWidth: '440px',
          pointerEvents: 'auto',
        }}
      >
        <div
          style={{
            background: 'rgba(14, 8, 22, 0.98)',
            border: `2px solid ${GIFT_COLOR}`,
            borderRadius: '14px',
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'flex-start',
            gap: '14px',
            position: 'relative',
          }}
        >
          <div style={{ fontSize: '44px', flexShrink: 0, filter: `drop-shadow(0 0 12px ${GIFT_COLOR})` }}>
            🎁
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: '12px',
              fontWeight: 900,
              letterSpacing: '0.12em',
              textTransform: 'uppercase',
              color: GIFT_COLOR,
              marginBottom: '4px',
              textShadow: `0 0 10px ${GIFT_COLOR}66`,
            }}>
              ✦ Gift from the Dev Team!
            </div>
            <div className="flex flex-col gap-1">
              {toast.items.map((it, i) => (
                <div key={i} style={{ fontSize: '14px', fontWeight: 700, color: '#e8d8f8' }}>
                  {fmtGiftLine(it.key, it.qty)}
                </div>
              ))}
            </div>
            <div style={{ fontSize: '12px', color: '#a89ac0', marginTop: '4px' }}>
              Already added to your character. Enjoy!
            </div>
          </div>

          <button
            onClick={() => dispatch({ type: 'DISMISS_GIFT_TOAST' })}
            style={{
              position: 'absolute',
              top: '8px',
              right: '10px',
              background: 'none',
              border: 'none',
              color: '#a89ac0',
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
