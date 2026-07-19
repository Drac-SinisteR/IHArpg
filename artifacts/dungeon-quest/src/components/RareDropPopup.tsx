import { useEffect } from 'react';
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

export function RareDropPopup() {
  const { state, dispatch } = useGame();
  const toast = state.rareDropToast ?? null;

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => dispatch({ type: 'DISMISS_RARE_TOAST' }), 5500);
    return () => clearTimeout(t);
  }, [toast?.key, toast?.qty]);

  if (!toast) return null;

  const label = RARITY_LABELS[toast.rarity] ?? toast.rarity;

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
      `}</style>
      <div
        style={{
          position: 'fixed',
          top: '72px',
          left: '50%',
          transform: 'translate(-50%, 0)',
          zIndex: 9999,
          animation: 'rdrSlideIn 0.28s ease, rdrGlow 2s ease-in-out 0.3s infinite',
          minWidth: '300px',
          maxWidth: '400px',
          pointerEvents: 'auto',
        }}
      >
        <div
          style={{
            background: 'rgba(8, 10, 18, 0.97)',
            border: `2px solid ${toast.color}`,
            borderRadius: '14px',
            padding: '14px 18px',
            display: 'flex',
            alignItems: 'center',
            gap: '14px',
            boxShadow: `0 0 24px ${toast.color}55, 0 0 48px ${toast.color}22`,
          }}
        >
          <div style={{ fontSize: '46px', flexShrink: 0, filter: `drop-shadow(0 0 10px ${toast.color})` }}>
            {toast.emoji}
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{
              fontSize: '9px',
              fontWeight: 900,
              letterSpacing: '0.18em',
              textTransform: 'uppercase',
              color: toast.color,
              marginBottom: '3px',
            }}>
              ✦ Rare Find! — {label}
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
