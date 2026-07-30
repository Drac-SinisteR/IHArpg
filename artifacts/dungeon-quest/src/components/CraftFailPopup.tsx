import { useEffect, useRef } from 'react';
import { useGame } from '@/game/useGame';

export function CraftFailPopup() {
  const { state, dispatch } = useGame();
  const toast = state.craftFailToast ?? null;

  // Use ts as the unique key so repeated identical-name fails still retrigger
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (timerRef.current) clearTimeout(timerRef.current);
    if (!toast) return;
    timerRef.current = setTimeout(() => dispatch({ type: 'DISMISS_CRAFT_FAIL_TOAST' }), 5000);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [toast?.ts]);

  if (!toast) return null;

  return (
    <>
      <style>{`
        @keyframes cfDrop {
          0%   { transform: translate(-50%, -40px) scale(0.88); opacity: 0; }
          55%  { transform: translate(-50%, 6px)   scale(1.03); opacity: 1; }
          75%  { transform: translate(-50%, -3px)  scale(0.99); }
          100% { transform: translate(-50%, 0)     scale(1);    opacity: 1; }
        }
        @keyframes cfShake {
          0%, 100% { transform: translate(-50%, 0) rotate(0deg); }
          18%      { transform: translate(-50%, 0) rotate(-2deg); }
          36%      { transform: translate(-50%, 0) rotate(2deg); }
          54%      { transform: translate(-50%, 0) rotate(-1.2deg); }
          72%      { transform: translate(-50%, 0) rotate(1.2deg); }
        }
        @keyframes cfPulse {
          0%, 100% { box-shadow: 0 0 24px 4px rgba(239,68,68,0.45), 0 8px 32px rgba(0,0,0,0.6); }
          50%      { box-shadow: 0 0 40px 8px rgba(239,68,68,0.7), 0 8px 40px rgba(0,0,0,0.7); }
        }
        @keyframes cfDismissBar {
          from { width: 100%; }
          to   { width: 0%; }
        }
      `}</style>

      {/* Dark overlay tint to grab attention */}
      <div
        onClick={() => dispatch({ type: 'DISMISS_CRAFT_FAIL_TOAST' })}
        style={{
          position: 'fixed',
          inset: 0,
          zIndex: 9990,
          background: 'rgba(60,0,0,0.22)',
          pointerEvents: 'auto',
        }}
      />

      {/* Popup card — positioned below the 130px TopBar */}
      <div
        style={{
          position: 'fixed',
          top: '148px',
          left: '50%',
          transform: 'translate(-50%, 0)',
          zIndex: 9999,
          width: '360px',
          maxWidth: 'calc(100vw - 24px)',
          pointerEvents: 'auto',
          animation: 'cfDrop 0.38s cubic-bezier(0.22,1,0.36,1), cfShake 0.45s ease 0.38s, cfPulse 2s ease-in-out 0.85s infinite',
        }}
      >
        <div style={{
          background: 'linear-gradient(160deg, #1a0505 0%, #0d0202 100%)',
          border: '2px solid rgba(239,68,68,0.85)',
          borderRadius: '16px',
          overflow: 'hidden',
          position: 'relative',
        }}>
          {/* Top accent bar */}
          <div style={{
            height: '3px',
            background: 'linear-gradient(90deg, #dc2626, #ef4444, #f87171, #ef4444, #dc2626)',
          }} />

          <div style={{ padding: '16px 18px 14px', display: 'flex', alignItems: 'center', gap: '14px' }}>
            {/* Emoji + X badge */}
            <div style={{ position: 'relative', flexShrink: 0 }}>
              <span style={{
                fontSize: '48px',
                display: 'block',
                lineHeight: 1,
                filter: 'grayscale(55%) drop-shadow(0 0 10px rgba(239,68,68,0.8))',
              }}>
                {toast.itemEmoji}
              </span>
              <span style={{
                position: 'absolute',
                bottom: '-4px',
                right: '-8px',
                fontSize: '22px',
                lineHeight: 1,
                filter: 'drop-shadow(0 0 6px rgba(239,68,68,0.9))',
              }}>💥</span>
            </div>

            {/* Text block */}
            <div style={{ flex: 1, minWidth: 0 }}>
              {/* Header */}
              <div style={{
                fontSize: '13px', fontWeight: 900, letterSpacing: '0.12em',
                textTransform: 'uppercase', color: '#ef4444', marginBottom: '4px',
              }}>
                ✦ Craft Failed!
              </div>
              {/* Item name */}
              <div style={{
                fontSize: '16px', fontWeight: 800, color: '#fca5a5',
                lineHeight: 1.2, marginBottom: '5px',
              }}>
                {toast.itemName}
              </div>
              {/* Info lines */}
              <div style={{ fontSize: '13px', color: '#a8c0d0', lineHeight: 1.5 }}>
                Materials consumed — <span style={{ color: '#f87171', fontWeight: 700 }}>nothing gained.</span>
              </div>
              <div style={{ fontSize: '13px', marginTop: '3px', display: 'flex', alignItems: 'center', gap: '6px' }}>
                <span style={{ color: '#a78bfa', fontWeight: 700 }}>+{Math.floor(toast.xpGained)} {toast.skillName} XP</span>
                <span style={{ color: 'rgba(50,65,85,0.8)' }}>·</span>
                <span style={{ color: '#a8c0d0' }}>25% consolation</span>
              </div>
            </div>

            {/* Dismiss × */}
            <button
              onClick={() => dispatch({ type: 'DISMISS_CRAFT_FAIL_TOAST' })}
              style={{
                position: 'absolute', top: '10px', right: '12px',
                background: 'rgba(239,68,68,0.12)', border: '1px solid rgba(239,68,68,0.3)',
                borderRadius: '6px', color: '#ef4444', cursor: 'pointer',
                fontSize: '13px', fontWeight: 900, lineHeight: 1,
                padding: '3px 6px',
              }}
              aria-label="Dismiss"
            >
              ✕
            </button>
          </div>

          {/* Auto-dismiss progress bar */}
          <div style={{ height: '3px', background: 'rgba(239,68,68,0.12)' }}>
            <div style={{
              height: '100%',
              background: 'rgba(239,68,68,0.6)',
              animation: 'cfDismissBar 5s linear forwards',
            }} />
          </div>
        </div>
      </div>
    </>
  );
}
