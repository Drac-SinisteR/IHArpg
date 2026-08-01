import { useEffect, useRef } from 'react';
import { useGame } from '@/game/useGame';
import { GATHER_NODE_INFO } from '@/game/data';

export function GatherLevelUpPopup() {
  const { state, dispatch } = useGame();

  const toast = state.gatherLevelUpToast;
  if (!toast) return null;

  const info = GATHER_NODE_INFO[toast.nodeType];
  const isMilestone = toast.newLevel % 5 === 0;

  function dismiss() { dispatch({ type: 'DISMISS_GATHER_LEVEL_UP' }); }

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!toast) return;
    timerRef.current = setTimeout(dismiss, 20_000);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [toast]);

  return (
    <>
      <style>{`
        @keyframes gatherSlideIn {
          from { transform: translate(-50%, -24px) scale(0.93); opacity: 0; }
          to   { transform: translate(-50%, 0)     scale(1);    opacity: 1; }
        }
        @keyframes gatherPulse {
          0%, 100% { box-shadow: 0 0 22px ${info.glow}, 0 0 44px ${info.glow.replace('0.6', '0.15')}; }
          50%       { box-shadow: 0 0 38px ${info.glow}, 0 0 76px ${info.glow.replace('0.6', '0.3')}; }
        }
        @keyframes gatherNumber {
          0%   { transform: scale(0.7);  opacity: 0; }
          60%  { transform: scale(1.15); opacity: 1; }
          100% { transform: scale(1);   opacity: 1; }
        }
      `}</style>

      <div
        style={{
          position: 'fixed',
          top: '68px',
          left: '50%',
          transform: 'translate(-50%, 0)',
          zIndex: 9997,
          animation: 'gatherSlideIn 0.30s cubic-bezier(.22,1,.36,1), gatherPulse 2s ease-in-out 0.32s infinite',
          minWidth: '280px',
          maxWidth: '360px',
        }}
      >
        <div style={{
          background: 'rgba(8,10,6,0.97)',
          border: `2px solid ${info.color}`,
          borderRadius: '14px',
          padding: '14px 16px 12px',
          position: 'relative',
        }}>

          {/* Dismiss button */}
          <div
            onClick={dismiss}
            style={{
              position: 'absolute', top: '8px', right: '10px',
              color: '#a8c0d0', fontSize: '14px', lineHeight: 1,
              cursor: 'pointer', padding: '2px 4px',
            }}
          >✕</div>

          {/* Header */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '10px' }}>
            {/* Level circle */}
            <div style={{
              flexShrink: 0,
              width: '50px', height: '50px',
              borderRadius: '50%',
              background: `radial-gradient(circle, ${info.color} 0%, ${info.color}99 55%, ${info.color}44 100%)`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: `0 0 16px ${info.glow}`,
              animation: 'gatherNumber 0.42s cubic-bezier(.22,1,.36,1)',
            }}>
              <span style={{ fontSize: '18px', fontWeight: 900, color: '#0a0c08', lineHeight: 1 }}>
                {toast.newLevel}
              </span>
            </div>

            {/* Title */}
            <div style={{ flex: 1, minWidth: 0 }}>
              {isMilestone && (
                <div style={{
                  fontSize: '12px', fontWeight: 900,
                  letterSpacing: '0.12em', textTransform: 'uppercase',
                  color: info.color, marginBottom: '2px',
                  textShadow: `0 0 8px ${info.color}`,
                }}>
                  ⭐ Milestone Level!
                </div>
              )}
              <div style={{
                fontSize: '12px', fontWeight: 900,
                letterSpacing: '0.12em', textTransform: 'uppercase',
                color: info.color, marginBottom: '3px',
              }}>
                ✦ Gathering Level Up!
              </div>
              <div style={{ fontSize: '15px', fontWeight: 800, color: '#b8c8d8', lineHeight: 1.2 }}>
                {info.emoji} {info.label} node Lv {toast.newLevel}
              </div>
            </div>
          </div>

          {/* Divider */}
          <div style={{
            height: '1px',
            background: `linear-gradient(to right, transparent, ${info.color}44, transparent)`,
            marginBottom: '8px',
          }} />

          {/* Bonus line */}
          <div style={{
            fontSize: '13px', color: '#a8c0d0', textAlign: 'center',
          }}>
            Higher level nodes unlock better {info.resource.toLowerCase()} yield
          </div>

          {/* Dismiss hint */}
          <div style={{
            textAlign: 'center', marginTop: '8px',
            fontSize: '12px', color: '#a8c0d0', letterSpacing: '0.04em',
          }}>
            click × to dismiss
          </div>

        </div>
      </div>
    </>
  );
}
