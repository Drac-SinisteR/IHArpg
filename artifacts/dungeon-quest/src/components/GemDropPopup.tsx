import { useEffect } from 'react';
import { useGame } from '@/game/useGame';

export function GemDropPopup() {
  const { state, dispatch } = useGame();
  const visible = state.gemDropToast ?? false;

  useEffect(() => {
    if (!visible) return;
    const t = setTimeout(() => dispatch({ type: 'DISMISS_GEM_TOAST' }), 6000);
    return () => clearTimeout(t);
  }, [visible]);

  if (!visible) return null;

  return (
    <>
      <style>{`
        @keyframes gemSlideIn {
          from { transform: translate(-50%, -32px) scale(0.88); opacity: 0; }
          to   { transform: translate(-50%, 0)     scale(1);    opacity: 1; }
        }
        @keyframes gemPulse {
          0%, 100% { box-shadow: 0 0 32px #a855f7aa, 0 0 64px #7c3aed66, 0 0 96px #6d28d933; }
          50%       { box-shadow: 0 0 56px #c084fccc, 0 0 96px #a855f799, 0 0 128px #7c3aed55; }
        }
        @keyframes gemSpin {
          0%   { transform: rotateY(0deg)   scale(1);    }
          25%  { transform: rotateY(90deg)  scale(1.15); }
          50%  { transform: rotateY(180deg) scale(1);    }
          75%  { transform: rotateY(270deg) scale(1.15); }
          100% { transform: rotateY(360deg) scale(1);    }
        }
      `}</style>
      <div
        style={{
          position: 'fixed',
          top: '72px',
          left: '50%',
          transform: 'translate(-50%, 0)',
          zIndex: 10000,
          animation: 'gemSlideIn 0.3s cubic-bezier(0.34,1.56,0.64,1), gemPulse 1.8s ease-in-out 0.35s infinite',
          minWidth: '320px',
          maxWidth: '440px',
          pointerEvents: 'auto',
        }}
      >
        <div
          style={{
            background: 'linear-gradient(135deg, rgba(15,5,35,0.99) 0%, rgba(26,8,58,0.99) 100%)',
            border: '2px solid #a855f7',
            borderRadius: '16px',
            padding: '16px 20px',
            display: 'flex',
            alignItems: 'center',
            gap: '16px',
            outline: '1px solid #7c3aed55',
            outlineOffset: '3px',
            position: 'relative',
          }}
        >
          <div style={{ fontSize: '52px', flexShrink: 0, animation: 'gemSpin 1.4s ease-in-out', filter: 'drop-shadow(0 0 16px #c084fc) drop-shadow(0 0 32px #a855f7)' }}>
            🔮
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: '12px',
              fontWeight: 900,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: '#c084fc',
              marginBottom: '3px',
              textShadow: '0 0 12px #a855f7',
            }}>
              ✦ Bound Gem Drop! ✦
            </div>
            <div style={{ fontSize: '17px', fontWeight: 900, color: '#b8c8d8', marginBottom: '4px', letterSpacing: '-0.01em' }}>
              🔮 You found a Bound Gem!
            </div>
            <div style={{ fontSize: '12px', color: '#c084fc', fontWeight: 600 }}>
              Spend it in the <span style={{ color: '#e9d5ff', fontWeight: 800 }}>Premium tab</span> — same upgrades as Premium Gems.
            </div>
          </div>

          <button
            onClick={() => dispatch({ type: 'DISMISS_GEM_TOAST' })}
            style={{
              position: 'absolute',
              top: '8px',
              right: '10px',
              background: 'none',
              border: 'none',
              color: '#7c3aed',
              cursor: 'pointer',
              fontSize: '14px',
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
