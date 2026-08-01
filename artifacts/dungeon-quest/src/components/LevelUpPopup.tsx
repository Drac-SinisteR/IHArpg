import { useEffect, useRef } from 'react';
import { useGame } from '@/game/useGame';

/** Recompute the stat gains that applyLevelUp() applies at a given level.
 *  Must stay in sync with engine.ts applyLevelUp. */
function computeGains(level: number) {
  const hpGain  = Math.round((10 + Math.floor(level / 3) * 2) * 0.60);
  const atkGain = Math.max(1, Math.round((1 + Math.floor(level / 30)) * 0.60));
  const defGain = Math.floor(level / 150);
  const agiGain = level % 14 === 0 ? 1 : 0;
  return { hpGain, atkGain, defGain, agiGain };
}

export function LevelUpPopup() {
  const { state, dispatch } = useGame();

  const show  = state.levelUpPopupOpen ?? false;
  const level = state.newLevel ?? 1;

  function dismiss() { dispatch({ type: 'DISMISS_LEVEL_UP' }); }

  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (!show) return;
    timerRef.current = setTimeout(dismiss, 20_000);
    return () => { if (timerRef.current) clearTimeout(timerRef.current); };
  }, [show]);

  if (!show) return null;

  const { hpGain, atkGain, defGain, agiGain } = computeGains(level);

  const statRows: { icon: string; label: string; value: string; color: string }[] = [
    { icon: '❤️',  label: 'Max HP',       value: `+${hpGain}`,      color: '#f87171' },
    { icon: '⚔️',  label: 'Attack',       value: `+${atkGain}`,     color: '#fb923c' },
    ...(defGain > 0
      ? [{ icon: '🛡️', label: 'Defense', value: `+${defGain}`, color: '#60a5fa' }]
      : []),
    ...(agiGain > 0
      ? [{ icon: '💨', label: 'Agility', value: `+${agiGain}`, color: '#34d399' }]
      : []),
    { icon: '🎯',  label: 'Crit Chance',  value: '+0.015%',          color: '#f472b6' },
    { icon: '💥',  label: 'Crit Damage',  value: '+0.375%',          color: '#e879f9' },
    { icon: '🌀',  label: 'Dodge',        value: '+0.075%',          color: '#a78bfa' },
  ];

  // Milestone flavour
  const isMilestone = level % 10 === 0;
  const milestone   = isMilestone ? `⭐ Milestone Level!` : null;

  return (
    <>
      <style>{`
        @keyframes lvlSlideIn {
          from { transform: translate(-50%, -32px) scale(0.94); opacity: 0; }
          to   { transform: translate(-50%, 0)     scale(1);    opacity: 1; }
        }
        @keyframes lvlPulse {
          0%, 100% { box-shadow: 0 0 28px #f59e0b66, 0 0 56px #f59e0b22; }
          50%       { box-shadow: 0 0 48px #f59e0baa, 0 0 96px #f59e0b44; }
        }
        @keyframes lvlMilestonePulse {
          0%, 100% { box-shadow: 0 0 40px #fde04788, 0 0 80px #f59e0b55, 0 0 120px #f59e0b22; }
          50%       { box-shadow: 0 0 64px #fde047cc, 0 0 120px #f59e0b99, 0 0 160px #f59e0b44; }
        }
        @keyframes lvlNumber {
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
          zIndex: 9998,
          animation: `lvlSlideIn 0.32s cubic-bezier(.22,1,.36,1), ${isMilestone ? 'lvlMilestonePulse' : 'lvlPulse'} 2s ease-in-out 0.35s infinite`,
          minWidth: '300px',
          maxWidth: '400px',
        }}
      >
        <div style={{
          background: isMilestone ? 'rgba(10,8,2,0.98)' : 'rgba(10,9,3,0.97)',
          border: `2px solid ${isMilestone ? '#fde047' : '#f59e0b'}`,
          borderRadius: '16px',
          padding: '16px 18px 14px',
          position: 'relative',
          outline: isMilestone ? '1px solid #fde04744' : 'none',
          outlineOffset: '3px',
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

          {/* Header row */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '14px', marginBottom: '12px' }}>
            {/* Big level number */}
            <div style={{
              flexShrink: 0,
              width: '56px', height: '56px',
              borderRadius: '50%',
              background: isMilestone
                ? 'radial-gradient(circle, #fde047 0%, #f59e0b 60%, #92400e 100%)'
                : 'radial-gradient(circle, #fcd34d 0%, #d97706 60%, #78350f 100%)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              boxShadow: `0 0 20px ${isMilestone ? '#fde04799' : '#f59e0b66'}`,
              animation: 'lvlNumber 0.45s cubic-bezier(.22,1,.36,1)',
            }}>
              <span style={{ fontSize: '20px', fontWeight: 900, color: '#1c1917', lineHeight: 1 }}>
                {level}
              </span>
            </div>

            {/* Title */}
            <div style={{ flex: 1, minWidth: 0 }}>
              {milestone && (
                <div style={{
                  fontSize: '12px', fontWeight: 900,
                  letterSpacing: '0.12em', textTransform: 'uppercase',
                  color: '#fde047', marginBottom: '2px',
                  textShadow: '0 0 10px #fde047',
                }}>
                  {milestone}
                </div>
              )}
              <div style={{
                fontSize: '12px', fontWeight: 900,
                letterSpacing: '0.12em', textTransform: 'uppercase',
                color: isMilestone ? '#fde047' : '#f59e0b',
                marginBottom: '3px',
              }}>
                ✦ Level Up!
              </div>
              <div style={{ fontSize: '17px', fontWeight: 800, color: '#fef3c7', lineHeight: 1.2 }}>
                You reached Level {level}
              </div>
            </div>
          </div>

          {/* Divider */}
          <div style={{
            height: '1px',
            background: `linear-gradient(to right, transparent, ${isMilestone ? '#fde04744' : '#f59e0b33'}, transparent)`,
            marginBottom: '10px',
          }} />

          {/* Stat gains grid */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: '1fr 1fr',
            gap: '5px 10px',
          }}>
            {statRows.map(row => (
              <div key={row.label} style={{
                display: 'flex', alignItems: 'center', gap: '6px',
                background: 'rgba(22,30,40,0.7)',
                borderRadius: '7px', padding: '4px 8px',
                border: '1px solid rgba(50,65,85,0.35)',
              }}>
                <span style={{ fontSize: '13px', flexShrink: 0 }}>{row.icon}</span>
                <span style={{ fontSize: '13px', color: '#a8c0d0', flex: 1 }}>{row.label}</span>
                <span style={{ fontSize: '12px', fontWeight: 700, color: row.color, fontVariantNumeric: 'tabular-nums' }}>
                  {row.value}
                </span>
              </div>
            ))}
          </div>

          {/* Dismiss hint */}
          <div style={{
            textAlign: 'center', marginTop: '10px',
            fontSize: '12px', color: '#a8c0d0', letterSpacing: '0.04em',
          }}>
            click × to dismiss
          </div>
        </div>
      </div>
    </>
  );
}
