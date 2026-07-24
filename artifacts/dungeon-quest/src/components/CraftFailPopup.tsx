import { useEffect } from 'react';
import { useGame } from '@/game/useGame';

export function CraftFailPopup() {
  const { state, dispatch } = useGame();
  const toast = state.craftFailToast ?? null;

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => dispatch({ type: 'DISMISS_CRAFT_FAIL_TOAST' }), 4500);
    return () => clearTimeout(t);
  }, [toast?.itemName, toast?.xpGained]);

  if (!toast) return null;

  return (
    <>
      <style>{`
        @keyframes cfSlideIn {
          from { transform: translate(-50%, -20px); opacity: 0; }
          to   { transform: translate(-50%, 0);    opacity: 1; }
        }
        @keyframes cfShake {
          0%, 100% { transform: translate(-50%, 0) rotate(0deg); }
          15%       { transform: translate(-50%, 0) rotate(-1.5deg); }
          30%       { transform: translate(-50%, 0) rotate(1.5deg); }
          45%       { transform: translate(-50%, 0) rotate(-1deg); }
          60%       { transform: translate(-50%, 0) rotate(1deg); }
          75%       { transform: translate(-50%, 0) rotate(-0.5deg); }
        }
        @keyframes cfGlow {
          0%, 100% { box-shadow: 0 0 18px rgba(239,68,68,0.4), 0 0 36px rgba(239,68,68,0.15); }
          50%       { box-shadow: 0 0 28px rgba(239,68,68,0.65), 0 0 56px rgba(239,68,68,0.25); }
        }
      `}</style>
      <div
        style={{
          position: 'fixed',
          top: '72px',
          left: '50%',
          transform: 'translate(-50%, 0)',
          zIndex: 9998,
          minWidth: '300px',
          maxWidth: '400px',
          pointerEvents: 'auto',
          animation: 'cfSlideIn 0.22s ease, cfShake 0.5s ease 0.22s, cfGlow 2s ease-in-out 0.75s infinite',
        }}
      >
        <div
          style={{
            background: 'rgba(10, 6, 6, 0.97)',
            border: '2px solid rgba(239,68,68,0.8)',
            borderRadius: '14px',
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            position: 'relative',
          }}
        >
          {/* Emoji */}
          <div style={{
            fontSize: '44px',
            flexShrink: 0,
            filter: 'grayscale(60%) drop-shadow(0 0 8px rgba(239,68,68,0.7))',
            position: 'relative',
          }}>
            {toast.itemEmoji}
            <span style={{
              position: 'absolute',
              bottom: '-4px',
              right: '-6px',
              fontSize: '20px',
              lineHeight: 1,
            }}>💥</span>
          </div>

          {/* Text */}
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: '9px',
              fontWeight: 900,
              letterSpacing: '0.2em',
              textTransform: 'uppercase',
              color: '#ef4444',
              marginBottom: '3px',
            }}>
              ✦ Craft Failed!
            </div>
            <div style={{ fontSize: '15px', fontWeight: 700, color: '#f1f5f9', marginBottom: '5px' }}>
              {toast.itemName}
            </div>
            <div style={{ fontSize: '11px', color: '#94a3b8', lineHeight: 1.45 }}>
              Materials consumed — nothing gained.
            </div>
            <div style={{ fontSize: '11px', marginTop: '3px' }}>
              <span style={{ color: '#a78bfa' }}>
                +{toast.xpGained} {toast.skillName} XP
              </span>
              <span style={{ color: '#475569', marginLeft: '5px' }}>
                (25% consolation)
              </span>
            </div>
          </div>

          {/* Dismiss */}
          <button
            onClick={() => dispatch({ type: 'DISMISS_CRAFT_FAIL_TOAST' })}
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
